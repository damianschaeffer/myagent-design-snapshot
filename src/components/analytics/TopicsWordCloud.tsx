import { useMemo } from 'react';

interface TopicsWordCloudProps {
  topics: { topic: string; count: number }[];
  onTopicClick?: (topic: string) => void;
  maxTopics?: number;
}

const colors = [
  '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ec4899',
  '#3b82f6', '#6366f1', '#14b8a6', '#f97316', '#a855f7'
];

export function TopicsWordCloud({ topics, onTopicClick, maxTopics = 20 }: TopicsWordCloudProps) {
  const displayTopics = useMemo(() => {
    if (!topics || topics.length === 0) return [];
    
    const sorted = [...topics]
      .sort((a, b) => b.count - a.count)
      .slice(0, maxTopics);
    
    const maxCount = sorted[0]?.count || 1;
    const minCount = sorted[sorted.length - 1]?.count || 1;
    const range = maxCount - minCount || 1;
    
    return sorted.map((topic, index) => {
      const normalizedSize = (topic.count - minCount) / range;
      const fontSize = 12 + normalizedSize * 20; // 12px to 32px
      const opacity = 0.6 + normalizedSize * 0.4; // 0.6 to 1.0
      
      return {
        ...topic,
        fontSize,
        opacity,
        color: colors[index % colors.length]
      };
    });
  }, [topics, maxTopics]);

  if (displayTopics.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-muted-foreground">
        No topics data available
      </div>
    );
  }

  return (
    <div className="w-full">
      <h3 className="text-lg font-semibold mb-4">Common Topics</h3>
      
      <div className="flex flex-wrap gap-2 justify-center p-4 bg-muted/20 rounded-lg min-h-[200px] items-center">
        {displayTopics.map((topic, index) => (
          <button
            key={index}
            onClick={() => onTopicClick?.(topic.topic)}
            className="px-3 py-1 rounded-full transition-all hover:scale-110 hover:shadow-lg"
            style={{
              fontSize: `${topic.fontSize}px`,
              color: topic.color,
              opacity: topic.opacity,
              backgroundColor: `${topic.color}15`
            }}
            title={`${topic.topic}: ${topic.count} mentions`}
          >
            {topic.topic}
          </button>
        ))}
      </div>
    </div>
  );
}
