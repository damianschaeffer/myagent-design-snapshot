import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import type { CallMetrics } from '@/hooks/useAnalyticsDashboard';

interface CallOutcomesChartProps {
  data: CallMetrics['outcomes'];
  height?: number;
}

const outcomeColors: Record<string, string> = {
  booked: '#10b981',
  callback: '#3b82f6',
  info_only: '#f59e0b',
  not_interested: '#f97316',
  transferred: '#8b5cf6',
  voicemail: '#6b7280',
  unknown: '#9ca3af'
};

const outcomeLabels: Record<string, string> = {
  booked: 'Booked',
  callback: 'Callback',
  info_only: 'Info Only',
  not_interested: 'Not Interested',
  transferred: 'Transferred',
  voicemail: 'Voicemail',
  unknown: 'Unknown'
};

export function CallOutcomesChart({ data, height = 250 }: CallOutcomesChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground">
        No call outcome data available
      </div>
    );
  }

  const chartData = data.map(item => ({
    ...item,
    name: outcomeLabels[item.outcome] || item.outcome,
    color: outcomeColors[item.outcome] || '#6b7280'
  })).sort((a, b) => b.count - a.count);

  const total = chartData.reduce((sum, item) => sum + item.count, 0);
  const bookedCount = chartData.find(d => d.outcome === 'booked')?.count || 0;
  const bookingRate = total > 0 ? Math.round((bookedCount / total) * 100) : 0;

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">Call Outcomes</h3>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Booking Rate:</span>
          <span className={`text-lg font-bold ${bookingRate >= 30 ? 'text-green-500' : bookingRate >= 15 ? 'text-yellow-500' : 'text-red-500'}`}>
            {bookingRate}%
          </span>
        </div>
      </div>
      
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} horizontal={false} />
          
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
            formatter={(value: number, name: string, props: any) => [
              `${value} (${props.payload.percentage.toFixed(1)}%)`,
              'Calls'
            ]}
          />
          
          <Bar dataKey="count" radius={[0, 4, 4, 0]}>
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
