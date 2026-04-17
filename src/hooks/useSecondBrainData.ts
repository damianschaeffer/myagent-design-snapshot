import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export interface BrainNode {
  id: string;
  content: string;
  category: string;
  tags: string[];
  confidence: number;
  modality: string;
  source: string | null;
  created_at: string;
  access_count: number;
}

export interface BrainEdge {
  source: string;
  target: string;
  weight: number; // number of shared tags
  sharedTags: string[];
}

export interface BrainStats {
  totalMemories: number;
  totalConnections: number;
  uniqueCategories: number;
  uniqueTags: number;
}

export const BRAIN_CATEGORY_COLORS: Record<string, { color: string; label: string }> = {
  fact:        { color: '#3B82F6', label: 'Facts' },
  preference:  { color: '#8B5CF6', label: 'Preferences' },
  interaction: { color: '#06B6D4', label: 'Interactions' },
  milestone:   { color: '#F59E0B', label: 'Milestones' },
  task:        { color: '#10B981', label: 'Tasks' },
  general:     { color: '#EC4899', label: 'General' },
};

export function getCategoryColor(category: string): string {
  return BRAIN_CATEGORY_COLORS[category]?.color ?? '#6B7280';
}

export function getCategoryLabel(category: string): string {
  return BRAIN_CATEGORY_COLORS[category]?.label ?? category;
}

// Compute edges from shared tags between memory entries
function computeEdges(nodes: BrainNode[]): BrainEdge[] {
  const edges: BrainEdge[] = [];
  // Build tag→nodeIds index for efficiency
  const tagIndex = new Map<string, string[]>();
  for (const node of nodes) {
    for (const tag of node.tags) {
      if (!tagIndex.has(tag)) tagIndex.set(tag, []);
      tagIndex.get(tag)!.push(node.id);
    }
  }

  // For each pair of nodes that share tags, create an edge
  const edgeMap = new Map<string, { weight: number; sharedTags: string[] }>();
  for (const [tag, nodeIds] of tagIndex) {
    for (let i = 0; i < nodeIds.length; i++) {
      for (let j = i + 1; j < nodeIds.length; j++) {
        const key = [nodeIds[i], nodeIds[j]].sort().join('::');
        if (!edgeMap.has(key)) edgeMap.set(key, { weight: 0, sharedTags: [] });
        const edge = edgeMap.get(key)!;
        edge.weight++;
        edge.sharedTags.push(tag);
      }
    }
  }

  for (const [key, { weight, sharedTags }] of edgeMap) {
    const [source, target] = key.split('::');
    edges.push({ source, target, weight, sharedTags });
  }

  return edges;
}

export function useSecondBrainData(agentId?: string) {
  const { user } = useAuth();

  // Fetch memory entries
  const { data: rawEntries = [], isLoading: entriesLoading } = useQuery({
    queryKey: ['second-brain-entries', user?.id],
    queryFn: async () => {
      const { data: profile } = await supabase
        .from('client_profiles')
        .select('id')
        .eq('user_id', user!.id)
        .maybeSingle();

      if (!profile) return [];

      const { data, error } = await supabase
        .from('client_memory_entries')
        .select('id, content, category, modality, source, tags, confidence, created_at, access_count')
        .eq('client_profile_id', profile.id)
        .order('created_at', { ascending: false })
        .limit(60); // Cap for SVG performance

      if (error) { console.error('[useSecondBrainData] fetch error:', error); return []; }
      return data || [];
    },
    enabled: !!user?.id,
    refetchInterval: 60000,
    staleTime: 30000,
  });

  // Fetch pending review count
  const { data: pendingReviewCount = 0 } = useQuery({
    queryKey: ['second-brain-pending-reviews', agentId],
    queryFn: async () => {
      const { count, error } = await supabase
        .from('knowledge_suggestions')
        .select('id', { count: 'exact', head: true })
        .eq('agent_id', agentId!)
        .eq('status', 'pending');

      if (error) return 0;
      return count ?? 0;
    },
    enabled: !!agentId,
    refetchInterval: 60000,
  });

  // Process nodes
  const nodes: BrainNode[] = useMemo(() => {
    return rawEntries.map((e: any) => ({
      id: e.id,
      content: e.content || '',
      category: e.category || 'general',
      tags: e.tags || [],
      confidence: e.confidence ?? 0.5,
      modality: e.modality || 'text',
      source: e.source,
      created_at: e.created_at,
      access_count: e.access_count ?? 0,
    }));
  }, [rawEntries]);

  // Compute edges from shared tags
  const edges = useMemo(() => computeEdges(nodes), [nodes]);

  // Compute stats
  const stats: BrainStats = useMemo(() => ({
    totalMemories: nodes.length,
    totalConnections: edges.length,
    uniqueCategories: new Set(nodes.map(n => n.category)).size,
    uniqueTags: new Set(nodes.flatMap(n => n.tags)).size,
  }), [nodes, edges]);

  // Category breakdown
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const node of nodes) {
      counts[node.category] = (counts[node.category] || 0) + 1;
    }
    return counts;
  }, [nodes]);

  return {
    nodes,
    edges,
    stats,
    categoryCounts,
    pendingReviewCount,
    isLoading: entriesLoading,
    isEmpty: nodes.length === 0,
  };
}
