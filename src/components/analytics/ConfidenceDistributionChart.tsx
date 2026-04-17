import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import type { KnowledgeMetrics } from '@/hooks/useAnalyticsDashboard';

interface ConfidenceDistributionChartProps {
  data: KnowledgeMetrics['confidenceDistribution'];
  height?: number;
}

export function ConfidenceDistributionChart({ data, height = 250 }: ConfidenceDistributionChartProps) {
  const chartData = [
    {
      name: 'High (80-100%)',
      approved: data.high.approved,
      rejected: data.high.rejected,
      pending: data.high.pending
    },
    {
      name: 'Medium (50-79%)',
      approved: data.medium.approved,
      rejected: data.medium.rejected,
      pending: data.medium.pending
    },
    {
      name: 'Low (<50%)',
      approved: data.low.approved,
      rejected: data.low.rejected,
      pending: data.low.pending
    }
  ];

  const hasData = chartData.some(d => d.approved > 0 || d.rejected > 0 || d.pending > 0);

  if (!hasData) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground">
        No confidence data available
      </div>
    );
  }

  return (
    <div className="w-full">
      <h3 className="text-lg font-semibold mb-4">Confidence Distribution</h3>
      
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
          
          <XAxis type="number" stroke="hsl(var(--muted-foreground))" fontSize={12} />
          <YAxis 
            type="category" 
            dataKey="name" 
            stroke="hsl(var(--muted-foreground))" 
            fontSize={12}
            width={100}
          />
          
          <Tooltip 
            contentStyle={{
              backgroundColor: 'hsl(var(--card))',
              border: '1px solid hsl(var(--border))',
              borderRadius: '8px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
            }}
          />
          
          <Legend />
          
          <Bar 
            dataKey="approved" 
            stackId="a" 
            fill="#10b981" 
            name="Approved"
            radius={[0, 0, 0, 0]}
          />
          <Bar 
            dataKey="pending" 
            stackId="a" 
            fill="#f59e0b" 
            name="Pending"
            radius={[0, 0, 0, 0]}
          />
          <Bar 
            dataKey="rejected" 
            stackId="a" 
            fill="#ef4444" 
            name="Rejected"
            radius={[0, 4, 4, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
      
      <div className="mt-4 p-3 bg-muted/30 rounded-lg">
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">AI Accuracy:</span> High confidence suggestions have{' '}
          {data.high.approved + data.high.rejected > 0 
            ? Math.round((data.high.approved / (data.high.approved + data.high.rejected)) * 100)
            : 0}% approval rate
        </p>
      </div>
    </div>
  );
}
