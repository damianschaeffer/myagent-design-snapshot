import { motion } from 'framer-motion';
import { formatDistanceToNow, isToday, isYesterday, format } from 'date-fns';
import { FileText, Link2, MessageSquare, Mic, PenTool, Sparkles } from 'lucide-react';
import { KnowledgeInsight } from '@/hooks/useKnowledgeInsights';
import { Link } from 'react-router-dom';

interface RecentLearningsTimelineProps {
  insights: KnowledgeInsight[];
  agentId?: string;
  isLoading?: boolean;
}

const sourceIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  document: FileText,
  url: Link2,
  conversation: MessageSquare,
  manual: PenTool,
  voice_note: Mic,
};

const sourceColors: Record<string, string> = {
  document: 'hsl(262, 83%, 58%)',
  url: 'hsl(200, 98%, 45%)',
  conversation: 'hsl(160, 84%, 39%)',
  manual: 'hsl(38, 92%, 50%)',
  voice_note: 'hsl(340, 82%, 52%)',
};

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  if (isToday(date)) return 'Today';
  if (isYesterday(date)) return 'Yesterday';
  return format(date, 'MMM d');
}

function isRecent(dateString: string): boolean {
  const date = new Date(dateString);
  const hoursDiff = (Date.now() - date.getTime()) / (1000 * 60 * 60);
  return hoursDiff < 48;
}

export function RecentLearningsTimeline({ insights, agentId, isLoading }: RecentLearningsTimelineProps) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-start gap-3 animate-pulse">
            <div className="w-8 h-8 rounded-lg bg-muted" />
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-muted rounded w-3/4" />
              <div className="h-3 bg-muted rounded w-1/4" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!insights || insights.length === 0) {
    return (
      <motion.div
        className="text-center py-8"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <Sparkles className="w-12 h-12 mx-auto text-muted-foreground/50 mb-3" />
        <p className="text-muted-foreground">No learning activity yet</p>
        <p className="text-sm text-muted-foreground/70 mt-1">
          Add documents, URLs, or notes to start teaching your agent
        </p>
      </motion.div>
    );
  }

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-lg">Recent Learnings</h3>
        {agentId && (
          <Link
            to={`/admin/knowledge-review`}
            className="text-sm text-primary hover:underline"
          >
            View All →
          </Link>
        )}
      </div>

      <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2">
        {insights.map((insight, index) => {
          const Icon = sourceIcons[insight.source_type] || FileText;
          const color = sourceColors[insight.source_type] || 'hsl(var(--muted-foreground))';
          const recent = isRecent(insight.created_at);

          return (
            <motion.div
              key={insight.id}
              className="flex items-start gap-3 p-3 rounded-lg bg-muted/20 hover:bg-muted/40 transition-colors group"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 transition-transform group-hover:scale-110"
                style={{ backgroundColor: `${color}20` }}
              >
                <Icon className="w-4 h-4" style={{ color }} />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  {recent && (
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-primary text-primary-foreground">
                      NEW
                    </span>
                  )}
                  <span className="text-xs text-muted-foreground">
                    {formatDate(insight.created_at)}
                  </span>
                </div>
                <p className="text-sm mt-1 line-clamp-2">{insight.insight_text}</p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
