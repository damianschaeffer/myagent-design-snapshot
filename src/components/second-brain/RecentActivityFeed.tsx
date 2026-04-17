import { motion } from 'framer-motion';
import { KnowledgeInsight } from '@/hooks/useKnowledgeInsights';

interface RecentActivityFeedProps {
  insights: KnowledgeInsight[];
}

const SOURCE_COLORS: Record<string, string> = {
  document: '#3B82F6',
  url: '#06B6D4',
  conversation: '#8B5CF6',
  manual: '#10B981',
  voice_note: '#F59E0B',
};

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return `${Math.floor(days / 7)}w ago`;
}

export function RecentActivityFeed({ insights }: RecentActivityFeedProps) {
  if (insights.length === 0) {
    return (
      <p className="text-[10px] text-muted-foreground text-center py-3">
        Learnings will appear here as your agent has conversations.
      </p>
    );
  }

  return (
    <div className="space-y-1">
      {insights.slice(0, 5).map((insight, i) => {
        const dotColor = SOURCE_COLORS[insight.source_type] ?? '#6B7280';
        return (
          <motion.div
            key={insight.id}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.06 }}
            className="flex items-start gap-2 px-1.5 py-1 rounded-md hover:bg-muted/20 transition-colors"
          >
            <div
              className="w-1.5 h-1.5 rounded-full flex-shrink-0 mt-1.5"
              style={{ backgroundColor: dotColor }}
            />
            <div className="flex-1 min-w-0">
              <p className="text-[11px] text-foreground/80 line-clamp-1 leading-snug">
                {insight.insight_text}
              </p>
            </div>
            <span className="text-[9px] text-muted-foreground whitespace-nowrap flex-shrink-0">
              {timeAgo(insight.created_at)}
            </span>
          </motion.div>
        );
      })}
    </div>
  );
}
