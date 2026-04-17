import { useState } from 'react';
import { Brain, TrendingUp, MessageSquare, Sparkles, ChevronUp, Image, FileText, Tag } from 'lucide-react';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { UnifiedCard } from '@/components/ui/UnifiedCard';
import { Badge } from '@/components/ui/badge';
import {
  CARDS_UNIFIED_ICONS,
  CARDS_UNIFIED_TYPOGRAPHY,
  CARDS_UNIFIED_BACKGROUNDS,
  CARDS_UNIFIED_SHADOWS,
  CARDS_UNIFIED_LAYOUT,
} from '@/config/cardsUnified';

interface MemoryEntry {
  id: string;
  content: string;
  category: string | null;
  modality: string | null;
  source: string | null;
  tags: string[] | null;
  confidence: number | null;
  created_at: string;
}

interface IntelligenceCardProps {
  agentColor?: string;
  agentName?: string;
  onClose?: () => void;
}

type IntelTab = 'overview' | 'topics' | 'learnings';

export function IntelligenceCard({ agentColor = 'hsl(var(--primary))', agentName = 'Your agent', onClose }: IntelligenceCardProps) {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<IntelTab>('overview');

  // Fetch real memory entries from client_memory_entries
  const { data: entries = [], isLoading } = useQuery({
    queryKey: ['intelligence-memory-entries', user?.id],
    queryFn: async () => {
      const { data: profile } = await supabase
        .from('client_profiles')
        .select('id')
        .eq('user_id', user!.id)
        .maybeSingle();

      if (!profile) return [];

      const { data, error } = await supabase
        .from('client_memory_entries')
        .select('id, content, category, modality, source, tags, confidence, created_at')
        .eq('client_profile_id', profile.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) { console.error('[IntelligenceCard] fetch error:', error); return []; }
      return (data || []) as MemoryEntry[];
    },
    enabled: !!user?.id,
    refetchInterval: 30000,
  });

  // Derive stats
  const totalEntries = entries.length;
  const categories = [...new Set(entries.map(e => e.category).filter(Boolean))];
  const allTags = [...new Set(entries.flatMap(e => e.tags || []))];
  const imageEntries = entries.filter(e => e.modality === 'image');
  const textEntries = entries.filter(e => e.modality === 'text' || !e.modality);

  const tabs: { key: IntelTab; label: string }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'topics', label: 'Topics' },
    { key: 'learnings', label: 'Knowledge' },
  ];

  const EmptyState = ({ icon: Icon, title, subtitle }: { icon: typeof Brain; title: string; subtitle: string }) => (
    <div className="flex flex-col items-center justify-center py-10 text-center">
      <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-3" style={{ backgroundColor: `${agentColor}15` }}>
        <Icon className="w-6 h-6" style={{ color: agentColor }} />
      </div>
      <p className="text-sm font-semibold text-foreground mb-1">{title}</p>
      <p className="text-xs text-muted-foreground max-w-[240px]">{subtitle}</p>
    </div>
  );

  const timeAgo = (iso: string) => {
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  return (
    <UnifiedCard animated animationDelay={0.2} hoverable={false} topBorderColor={agentColor} className="flex flex-col overflow-hidden p-0">
      {/* Header */}
      <div className={`${CARDS_UNIFIED_LAYOUT.headerHeight} px-3 ${CARDS_UNIFIED_BACKGROUNDS.headerFooter} ${CARDS_UNIFIED_SHADOWS.header} flex items-center justify-between`}>
        <div className="flex items-center gap-2">
          <div className={CARDS_UNIFIED_ICONS.header.containerClass} style={{ backgroundColor: agentColor }}>
            <Brain className={CARDS_UNIFIED_ICONS.header.iconClass} strokeWidth={CARDS_UNIFIED_ICONS.header.iconStrokeWidth} />
          </div>
          <div>
            <h3 className={`${CARDS_UNIFIED_TYPOGRAPHY.title} text-foreground whitespace-nowrap`}><span className="text-amber-500">My</span>Intelligence</h3>
            <p className={`${CARDS_UNIFIED_TYPOGRAPHY.subtitle} text-muted-foreground whitespace-nowrap`}>
              {totalEntries > 0 ? `${totalEntries} things learned` : `${agentName} is learning & growing`}
            </p>
          </div>
        </div>
        {onClose && (
          <button onClick={onClose} className="p-1 hover:bg-muted/50 rounded-md transition-colors" aria-label="Minimize">
            <ChevronUp className="w-4 h-4 text-muted-foreground" />
          </button>
        )}
      </div>

      {/* Tab strip */}
      <div className="flex gap-1 px-3 pt-2 pb-1 border-b border-border/20 overflow-x-auto">
        {tabs.map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)}
            className={`text-[10px] uppercase tracking-wider font-semibold px-3 py-1 rounded-full transition-all whitespace-nowrap ${
              activeTab === tab.key ? 'text-white' : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
            }`}
            style={activeTab === tab.key ? { backgroundColor: agentColor } : undefined}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 p-3 overflow-y-auto max-h-[420px]">
        {isLoading && (
          <div className="flex items-center justify-center py-8">
            <div className="animate-pulse text-muted-foreground text-xs">Loading intelligence…</div>
          </div>
        )}

        {!isLoading && activeTab === 'overview' && (
          totalEntries === 0 ? (
            <EmptyState
              icon={Brain}
              title="No intelligence data yet"
              subtitle="As your agent handles calls and learns about your business, knowledge stats will appear here."
            />
          ) : (
            <div className="space-y-3">
              {/* Stats row */}
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-lg bg-muted/30 p-2.5 text-center">
                  <p className="text-lg font-bold text-foreground">{totalEntries}</p>
                  <p className="text-[10px] text-muted-foreground">Things Learned</p>
                </div>
                <div className="rounded-lg bg-muted/30 p-2.5 text-center">
                  <p className="text-lg font-bold text-foreground">{categories.length}</p>
                  <p className="text-[10px] text-muted-foreground">Categories</p>
                </div>
                <div className="rounded-lg bg-muted/30 p-2.5 text-center">
                  <p className="text-lg font-bold text-foreground">{imageEntries.length}</p>
                  <p className="text-[10px] text-muted-foreground">Images Analyzed</p>
                </div>
              </div>

              {/* Recent entries */}
              <div>
                <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground mb-2">Recent Learnings</p>
                <div className="space-y-1.5">
                  {entries.slice(0, 5).map(entry => (
                    <div key={entry.id} className="flex items-start gap-2 px-2 py-1.5 rounded-md hover:bg-muted/20 transition-colors">
                      <div className="w-5 h-5 rounded flex items-center justify-center flex-shrink-0 mt-0.5" style={{ backgroundColor: `${agentColor}15` }}>
                        {entry.modality === 'image' ? <Image className="w-3 h-3" style={{ color: agentColor }} /> : <FileText className="w-3 h-3" style={{ color: agentColor }} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-foreground line-clamp-2">{entry.content}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          {entry.category && <Badge variant="outline" className="text-[9px] px-1 py-0">{entry.category}</Badge>}
                          <span className="text-[9px] text-muted-foreground">{timeAgo(entry.created_at)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )
        )}

        {!isLoading && activeTab === 'topics' && (
          allTags.length === 0 ? (
            <EmptyState
              icon={MessageSquare}
              title="No topics discovered yet"
              subtitle="Topics will populate as your agent analyzes conversations and identifies recurring themes."
            />
          ) : (
            <div className="space-y-3">
              <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">Discovered Topics & Tags</p>
              <div className="flex flex-wrap gap-1.5">
                {allTags.map(tag => (
                  <Badge key={tag} variant="secondary" className="text-xs">
                    <Tag className="w-2.5 h-2.5 mr-1" />
                    {tag}
                  </Badge>
                ))}
              </div>
              {categories.length > 0 && (
                <>
                  <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground mt-3">Categories</p>
                  <div className="flex flex-wrap gap-1.5">
                    {categories.map(cat => (
                      <Badge key={cat} variant="outline" className="text-xs capitalize">{cat}</Badge>
                    ))}
                  </div>
                </>
              )}
            </div>
          )
        )}

        {!isLoading && activeTab === 'learnings' && (
          textEntries.length === 0 ? (
            <EmptyState
              icon={TrendingUp}
              title="No knowledge entries yet"
              subtitle="Knowledge items are created as your agent learns from documents, URLs, and conversations."
            />
          ) : (
            <div className="space-y-1.5">
              {entries.map(entry => (
                <div key={entry.id} className="flex items-start gap-2 px-2 py-2 rounded-md hover:bg-muted/20 transition-colors border border-border/10">
                  <div className="w-6 h-6 rounded flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${agentColor}15` }}>
                    {entry.modality === 'image' ? <Image className="w-3.5 h-3.5" style={{ color: agentColor }} /> : <FileText className="w-3.5 h-3.5" style={{ color: agentColor }} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-foreground">{entry.content}</p>
                    <div className="flex items-center gap-2 mt-1">
                      {entry.source && <span className="text-[9px] text-muted-foreground capitalize">{entry.source.replace('_', ' ')}</span>}
                      {entry.confidence && <span className="text-[9px] text-muted-foreground">{Math.round(entry.confidence * 100)}% confidence</span>}
                      <span className="text-[9px] text-muted-foreground">{timeAgo(entry.created_at)}</span>
                    </div>
                    {entry.tags && entry.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {entry.tags.map(t => <Badge key={t} variant="outline" className="text-[8px] px-1 py-0">{t}</Badge>)}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )
        )}
      </div>

      {/* Footer */}
      <div className={`mt-auto px-3 py-2 ${CARDS_UNIFIED_BACKGROUNDS.headerFooter} ${CARDS_UNIFIED_SHADOWS.footer} flex items-center justify-between`}>
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: totalEntries > 0 ? '#16A34A' : agentColor }} />
          <span className={`${CARDS_UNIFIED_TYPOGRAPHY.footerStatus} text-foreground`}>
            {totalEntries > 0 ? `${totalEntries} things learned` : 'Ready to learn'}
          </span>
        </div>
      </div>
    </UnifiedCard>
  );
}
