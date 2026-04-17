import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { User } from '@supabase/supabase-js';

interface ClientProfile {
  id: string;
  business_name: string | null;
  industry: string | null;
  website_url: string | null;
  contact_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  brand_voice: string | null;
  services_offered: string[] | null;
  typical_customer_questions: string[] | null;
  agent_id: string | null;
}

interface EnrichmentResult {
  services: string[];
  brandVoice: string;
  faqs: string[];
  description: string;
}

interface UseOnboardingEnrichmentReturn {
  clientProfile: ClientProfile | null;
  enrichmentResult: EnrichmentResult | null;
  isEnriching: boolean;
  enrichmentComplete: boolean;
  isLoadingProfile: boolean;
  startEnrichment: () => void;
}

export function useOnboardingEnrichment(user: User | null): UseOnboardingEnrichmentReturn {
  const [clientProfile, setClientProfile] = useState<ClientProfile | null>(null);
  const [enrichmentResult, setEnrichmentResult] = useState<EnrichmentResult | null>(null);
  const [isEnriching, setIsEnriching] = useState(false);
  const [enrichmentComplete, setEnrichmentComplete] = useState(false);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);

  // Match user email to existing client_profiles
  useEffect(() => {
    if (!user?.email) return;

    const matchProfile = async () => {
      setIsLoadingProfile(true);
      try {
        const { data, error } = await supabase
          .from('client_profiles')
          .select('id, business_name, industry, website_url, contact_name, contact_email, contact_phone, brand_voice, services_offered, typical_customer_questions, agent_id')
          .eq('contact_email', user.email!)
          .limit(1)
          .maybeSingle();

        if (!error && data) {
          // Ensure user_id is linked (may be null if profile was pre-created by admin)
          if (user.id) {
            await supabase
              .from('client_profiles')
              .update({ user_id: user.id })
              .eq('id', data.id)
              .is('user_id', null);
          }
          setClientProfile(data);
        } else {
          // No existing profile — create a NEW agent + profile for this user.
          // CRITICAL: Every user gets their own agent row. Never reuse existing agents.
          const fullName = user.user_metadata?.full_name || user.user_metadata?.name || '';
          const avatarUrl = user.user_metadata?.avatar_url || '';

          // 1. Create a fresh agent for this user
          const { data: newAgent } = await supabase
            .from('agents')
            .insert({
              name: 'My Agent',
              role: 'AI Assistant',
              description: `Personal AI assistant for ${fullName || 'new user'}`,
              system_prompt: `You are a helpful AI assistant. Be friendly, professional, and helpful.`,
              is_active: true,
              is_public: false,
            })
            .select('id')
            .single();

          // 2. Create profile linked to the new agent
          const { data: newProfile } = await supabase
            .from('client_profiles')
            .insert({
              contact_email: user.email!,
              contact_name: fullName,
              user_id: user.id,
              agent_id: newAgent?.id || null,
              intake_token: crypto.randomUUID(),
              onboarding_phase: 'configuring',
              onboarding_started_at: new Date().toISOString(),
            })
            .select('id, business_name, industry, website_url, contact_name, contact_email, contact_phone, brand_voice, services_offered, typical_customer_questions, agent_id')
            .single();

          if (newProfile) setClientProfile(newProfile);
        }
      } catch (err) {
        console.error('Profile matching error:', err);
      } finally {
        setIsLoadingProfile(false);
      }
    };

    matchProfile();
  }, [user?.email]);

  // Kick off Firecrawl enrichment
  const startEnrichment = useCallback(async () => {
    const websiteUrl = clientProfile?.website_url;
    if (!websiteUrl || isEnriching || enrichmentComplete) return;

    setIsEnriching(true);
    try {
      const { data, error } = await supabase.functions.invoke('firecrawl-scrape', {
        body: { url: websiteUrl, options: { formats: ['markdown'] } },
      });

      if (!error && data?.success) {
        const markdown = data.data?.markdown || data.markdown || '';
        
        // Extract useful info from the scraped content
        const result: EnrichmentResult = {
          services: extractServices(markdown),
          brandVoice: extractBrandVoice(markdown),
          faqs: extractFAQs(markdown),
          description: extractDescription(markdown),
        };
        
        setEnrichmentResult(result);

        // Update the client profile with scraped data
        if (clientProfile?.id) {
          await supabase
            .from('client_profiles')
            .update({
              services_offered: result.services.length > 0 ? result.services : undefined,
              brand_voice: result.brandVoice || undefined,
              typical_customer_questions: result.faqs.length > 0 ? result.faqs : undefined,
            })
            .eq('id', clientProfile.id);
        }
      }
    } catch (err) {
      console.error('Enrichment error:', err);
    } finally {
      setIsEnriching(false);
      setEnrichmentComplete(true);
    }
  }, [clientProfile, isEnriching, enrichmentComplete]);

  // Auto-start enrichment when profile has a website
  useEffect(() => {
    if (clientProfile?.website_url && !isEnriching && !enrichmentComplete) {
      startEnrichment();
    }
  }, [clientProfile?.website_url]);

  return {
    clientProfile,
    enrichmentResult,
    isEnriching,
    enrichmentComplete,
    isLoadingProfile,
    startEnrichment,
  };
}

// Simple extraction helpers — parse markdown for common patterns
function extractServices(markdown: string): string[] {
  const lines = markdown.split('\n').filter(l => l.trim().startsWith('- ') || l.trim().startsWith('• '));
  const services = lines
    .map(l => l.replace(/^[\s\-•]+/, '').trim())
    .filter(l => l.length > 3 && l.length < 100)
    .slice(0, 10);
  return services;
}

function extractBrandVoice(markdown: string): string {
  // Take first meaningful paragraph as brand description
  const paragraphs = markdown.split('\n\n')
    .map(p => p.trim())
    .filter(p => p.length > 50 && p.length < 500 && !p.startsWith('#') && !p.startsWith('-'));
  return paragraphs[0] || '';
}

function extractFAQs(markdown: string): string[] {
  const lines = markdown.split('\n');
  const questions = lines
    .filter(l => l.trim().endsWith('?'))
    .map(l => l.replace(/^[#\s\-•*]+/, '').trim())
    .filter(l => l.length > 10 && l.length < 200)
    .slice(0, 8);
  return questions;
}

function extractDescription(markdown: string): string {
  const paragraphs = markdown.split('\n\n')
    .map(p => p.trim())
    .filter(p => p.length > 30 && p.length < 300 && !p.startsWith('#'));
  return paragraphs.slice(0, 2).join(' ');
}
