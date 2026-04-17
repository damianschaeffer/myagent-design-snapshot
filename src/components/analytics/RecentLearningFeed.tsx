import { formatDistanceToNow } from 'date-fns';
import { FileQuestion, Package, Calendar, Shield, Heart, FileText } from 'lucide-react';
import { Link } from 'react-router-dom';

interface RecentLearningFeedProps {
  suggestions: any[];
}

const categoryIcons: Record<string, React.ComponentType<any>> = {
  faq: FileQuestion,
  product: Package,
  process: Calendar,
  objection: Shield,
  preference: Heart,
  general: FileText
};

const categoryColors: Record<string, string> = {
  faq: '#8b5cf6',
  product: '#06b6d4',
  process: '#10b981',
  objection: '#f59e0b',
  preference: '#ec4899',
  general: '#6b7280'
};

export function RecentLearningFeed({ suggestions }: RecentLearningFeedProps) {
  if (!suggestions || suggestions.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-muted-foreground">
        No recent learning activity
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">Recent Learning Activity</h3>
        <Link 
          to="/admin/knowledge-review" 
          className="text-sm text-primary hover:underline"
        >
          See all →
        </Link>
      </div>
      
      <div className="space-y-3">
        {suggestions.map((item, index) => {
          const Icon = categoryIcons[item.category] || FileText;
          const color = categoryColors[item.category] || '#6b7280';
          
          return (
            <div
              key={item.id || index}
              className="flex items-start gap-3 p-3 rounded-lg bg-muted/20 hover:bg-muted/40 transition-colors"
            >
              <div 
                className="p-2 rounded-lg flex-shrink-0"
                style={{ backgroundColor: `${color}20` }}
              >
                <Icon className="w-4 h-4" style={{ color }} />
              </div>
              
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm truncate">{item.title}</p>
                <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                  {item.content}
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <span 
                    className="text-xs px-2 py-0.5 rounded-full"
                    style={{ backgroundColor: `${color}20`, color }}
                  >
                    {item.category}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {item.created_at && formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}
                  </span>
                  {item.confidence_score && (
                    <span className="text-xs text-muted-foreground">
                      • {item.confidence_score}% confidence
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
