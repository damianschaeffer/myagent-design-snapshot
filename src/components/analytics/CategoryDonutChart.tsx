import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import type { KnowledgeMetrics } from '@/hooks/useAnalyticsDashboard';

interface CategoryDonutChartProps {
  data: KnowledgeMetrics['categoryBreakdown'];
  onCategoryClick?: (category: string) => void;
  height?: number;
}

const categoryColors: Record<string, string> = {
  faq: '#8b5cf6',
  product: '#06b6d4',
  process: '#10b981',
  objection: '#f59e0b',
  preference: '#ec4899',
  general: '#6b7280'
};

const categoryLabels: Record<string, string> = {
  faq: 'FAQ',
  product: 'Product/Service',
  process: 'Booking/Process',
  objection: 'Objections',
  preference: 'Preferences',
  general: 'General'
};

export function CategoryDonutChart({ data, onCategoryClick, height = 300 }: CategoryDonutChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground">
        No category data available
      </div>
    );
  }

  const chartData = data.map(item => ({
    name: categoryLabels[item.category] || item.category,
    value: item.approved,
    category: item.category,
    total: item.count,
    pending: item.pending,
    rejected: item.rejected
  }));

  const total = chartData.reduce((sum, item) => sum + item.value, 0);

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-card border border-border rounded-lg p-3 shadow-lg">
          <p className="font-semibold">{data.name}</p>
          <div className="text-sm text-muted-foreground space-y-1 mt-1">
            <p>Approved: <span className="text-green-500 font-medium">{data.value}</span></p>
            <p>Pending: <span className="text-yellow-500 font-medium">{data.pending}</span></p>
            <p>Rejected: <span className="text-red-500 font-medium">{data.rejected}</span></p>
            <p>Total: <span className="text-foreground font-medium">{data.total}</span></p>
            <p className="text-primary font-medium">
              {((data.value / total) * 100).toFixed(1)}% of knowledge
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full">
      <h3 className="text-lg font-semibold mb-4">Knowledge Distribution</h3>
      
      <ResponsiveContainer width="100%" height={height}>
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={100}
            paddingAngle={2}
            dataKey="value"
            onClick={(data) => onCategoryClick?.(data.category)}
            style={{ cursor: 'pointer' }}
          >
            {chartData.map((entry, index) => (
              <Cell 
                key={`cell-${index}`}
                fill={categoryColors[entry.category] || '#6b7280'}
                stroke="hsl(var(--background))"
                strokeWidth={2}
              />
            ))}
          </Pie>
          
          <Tooltip content={<CustomTooltip />} />
          
          <Legend 
            layout="vertical"
            align="right"
            verticalAlign="middle"
            formatter={(value, entry: any) => (
              <span className="text-sm">
                {value} ({entry.payload.value})
              </span>
            )}
          />
        </PieChart>
      </ResponsiveContainer>
      
      {/* Center stat */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none" style={{ marginTop: '-40px' }}>
        <div className="text-center">
          <div className="text-3xl font-bold">{total}</div>
          <div className="text-xs text-muted-foreground uppercase">Total</div>
        </div>
      </div>
    </div>
  );
}
