import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import type { CallMetrics } from '@/hooks/useAnalyticsDashboard';

interface SentimentGaugeProps {
  data: CallMetrics['sentiment'];
  size?: 'sm' | 'md' | 'lg';
}

export function SentimentGauge({ data, size = 'md' }: SentimentGaugeProps) {
  const total = data.positive + data.neutral + data.negative;
  
  if (total === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-muted-foreground">
        No sentiment data available
      </div>
    );
  }

  const chartData = [
    { name: 'Positive', value: data.positive, color: '#10b981' },
    { name: 'Neutral', value: data.neutral, color: '#6b7280' },
    { name: 'Negative', value: data.negative, color: '#ef4444' }
  ].filter(d => d.value > 0);

  const getSentimentEmoji = (score: number) => {
    if (score > 0.3) return '😊';
    if (score > -0.3) return '😐';
    return '😟';
  };

  const getSentimentLabel = (score: number) => {
    if (score > 0.3) return 'Positive';
    if (score > -0.3) return 'Neutral';
    return 'Negative';
  };

  const getSentimentColor = (score: number) => {
    if (score > 0.3) return '#10b981';
    if (score > -0.3) return '#6b7280';
    return '#ef4444';
  };

  const sizes = {
    sm: { container: 'w-32 h-32', text: 'text-2xl' },
    md: { container: 'w-40 h-40', text: 'text-3xl' },
    lg: { container: 'w-48 h-48', text: 'text-4xl' }
  };

  return (
    <div className="flex flex-col items-center">
      <h3 className="text-lg font-semibold mb-4">Sentiment Analysis</h3>
      
      <div className={`relative ${sizes[size].container}`}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              innerRadius="60%"
              outerRadius="90%"
              paddingAngle={2}
              dataKey="value"
              startAngle={180}
              endAngle={-180}
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={sizes[size].text}>{getSentimentEmoji(data.avgScore)}</span>
          <span 
            className="text-sm font-medium mt-1"
            style={{ color: getSentimentColor(data.avgScore) }}
          >
            {getSentimentLabel(data.avgScore)}
          </span>
        </div>
      </div>

      <div className="flex gap-4 mt-4">
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded-full bg-green-500" />
          <span className="text-sm">{Math.round((data.positive / total) * 100)}%</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded-full bg-gray-500" />
          <span className="text-sm">{Math.round((data.neutral / total) * 100)}%</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded-full bg-red-500" />
          <span className="text-sm">{Math.round((data.negative / total) * 100)}%</span>
        </div>
      </div>
    </div>
  );
}
