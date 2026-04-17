import { useState, useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useKnowledgeScore } from './useKnowledgeScore';
import { useKnowledgeInsights, formatInsightText } from './useKnowledgeInsights';

interface AddKnowledgeResult {
  success: boolean;
  message: string;
  docId?: string;
}

export function useAddKnowledge(agentId: string | undefined) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { incrementScore } = useKnowledgeScore(agentId);
  const { addInsight } = useKnowledgeInsights(agentId);
  const [isProcessing, setIsProcessing] = useState(false);

  // Upload document
  const uploadDocumentMutation = useMutation({
    mutationFn: async (file: File): Promise<AddKnowledgeResult> => {
      if (!agentId) throw new Error('No agent ID');
      setIsProcessing(true);

      try {
        // Upload file to storage
        const fileName = `${agentId}/${Date.now()}_${file.name}`;
        const { error: uploadError } = await supabase.storage
          .from('client-intake-docs')
          .upload(fileName, file);

        if (uploadError) throw uploadError;

        // Get public URL
        const { data: { publicUrl } } = supabase.storage
          .from('client-intake-docs')
          .getPublicUrl(fileName);

        // Create knowledge doc
        const { data: doc, error: docError } = await supabase
          .from('knowledge_docs')
          .insert({
            agent_id: agentId,
            title: file.name,
            source_type: 'file',
            file_url: publicUrl,
            file_type: file.type,
            is_active: true,
          })
          .select()
          .single();

        if (docError) throw docError;

        // Update score and add insight
        incrementScore({ sourceType: 'document' });
        addInsight({
          agent_id: agentId,
          insight_text: formatInsightText('document', file.name),
          source_type: 'document',
          source_id: doc.id,
        });

        return { success: true, message: `Uploaded "${file.name}"`, docId: doc.id };
      } finally {
        setIsProcessing(false);
      }
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['knowledge_docs', agentId] });
      toast({
        title: '📄 Document Added!',
        description: result.message,
      });
    },
    onError: (error) => {
      toast({
        title: 'Upload Failed',
        description: error instanceof Error ? error.message : 'Failed to upload document',
        variant: 'destructive',
      });
    },
  });

  // Add URL
  const addUrlMutation = useMutation({
    mutationFn: async (url: string): Promise<AddKnowledgeResult> => {
      if (!agentId) throw new Error('No agent ID');
      setIsProcessing(true);

      try {
        // Create knowledge doc for URL
        const { data: doc, error } = await supabase
          .from('knowledge_docs')
          .insert({
            agent_id: agentId,
            title: url,
            source_url: url,
            source_type: 'url',
            is_active: true,
          })
          .select()
          .single();

        if (error) throw error;

        // Trigger scraping via edge function (if available)
        try {
          await supabase.functions.invoke('scrape-url', {
            body: { url, docId: doc.id },
          });
        } catch (scrapeError) {
          console.warn('Scraping not available, URL saved for manual processing');
        }

        // Update score and add insight
        incrementScore({ sourceType: 'url' });
        addInsight({
          agent_id: agentId,
          insight_text: formatInsightText('url', new URL(url).hostname),
          source_type: 'url',
          source_id: doc.id,
        });

        return { success: true, message: `Added URL: ${url}`, docId: doc.id };
      } finally {
        setIsProcessing(false);
      }
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['knowledge_docs', agentId] });
      toast({
        title: '🔗 URL Added!',
        description: result.message,
      });
    },
    onError: (error) => {
      toast({
        title: 'Failed to Add URL',
        description: error instanceof Error ? error.message : 'Failed to add URL',
        variant: 'destructive',
      });
    },
  });

  // Add manual entry
  const addManualEntryMutation = useMutation({
    mutationFn: async ({ title, content }: { title: string; content: string }): Promise<AddKnowledgeResult> => {
      if (!agentId) throw new Error('No agent ID');
      setIsProcessing(true);

      try {
        const { data: doc, error } = await supabase
          .from('knowledge_docs')
          .insert({
            agent_id: agentId,
            title,
            content,
            source_type: 'manual',
            is_active: true,
          })
          .select()
          .single();

        if (error) throw error;

        // Update score and add insight
        incrementScore({ sourceType: 'manual' });
        addInsight({
          agent_id: agentId,
          insight_text: formatInsightText('manual', title),
          source_type: 'manual',
          source_id: doc.id,
        });

        return { success: true, message: `Added: "${title}"`, docId: doc.id };
      } finally {
        setIsProcessing(false);
      }
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['knowledge_docs', agentId] });
      toast({
        title: '✏️ Knowledge Added!',
        description: result.message,
      });
    },
    onError: (error) => {
      toast({
        title: 'Failed to Add Entry',
        description: error instanceof Error ? error.message : 'Failed to add entry',
        variant: 'destructive',
      });
    },
  });

  // Add voice note (placeholder - would integrate with audio recording)
  const addVoiceNoteMutation = useMutation({
    mutationFn: async ({ transcript, audioUrl }: { transcript: string; audioUrl?: string }): Promise<AddKnowledgeResult> => {
      if (!agentId) throw new Error('No agent ID');
      setIsProcessing(true);

      try {
        const { data: doc, error } = await supabase
          .from('knowledge_docs')
          .insert({
            agent_id: agentId,
            title: transcript.slice(0, 100) + (transcript.length > 100 ? '...' : ''),
            content: transcript,
            source_type: 'manual',
            file_url: audioUrl,
            is_active: true,
          })
          .select()
          .single();

        if (error) throw error;

        // Update score and add insight
        incrementScore({ sourceType: 'voice_note' });
        addInsight({
          agent_id: agentId,
          insight_text: formatInsightText('voice_note', transcript.slice(0, 50)),
          source_type: 'voice_note',
          source_id: doc.id,
        });

        return { success: true, message: 'Voice note transcribed and added', docId: doc.id };
      } finally {
        setIsProcessing(false);
      }
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['knowledge_docs', agentId] });
      toast({
        title: '🎤 Voice Note Added!',
        description: result.message,
      });
    },
    onError: (error) => {
      toast({
        title: 'Failed to Add Voice Note',
        description: error instanceof Error ? error.message : 'Failed to add voice note',
        variant: 'destructive',
      });
    },
  });

  return {
    uploadDocument: uploadDocumentMutation.mutate,
    addUrl: addUrlMutation.mutate,
    addManualEntry: addManualEntryMutation.mutate,
    addVoiceNote: addVoiceNoteMutation.mutate,
    isProcessing,
    isUploadingDocument: uploadDocumentMutation.isPending,
    isAddingUrl: addUrlMutation.isPending,
    isAddingManualEntry: addManualEntryMutation.isPending,
    isAddingVoiceNote: addVoiceNoteMutation.isPending,
  };
}
