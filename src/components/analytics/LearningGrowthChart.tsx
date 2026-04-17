import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { format, parseISO } from 'date-fns';
import type { LearningTrend } from '@/hooks/useAnalyticsDashboard';

interface LearningGrowthChartProps {
  data: LearningTrend[];
  height?: number;
}

const categoryColors = {
  faq: { stroke: '#8b5cf6', fill: '#8b5cf680' },
  product: { stroke: '#06b6d4', fill: '#06b6d480' },
  process: { stroke: '#10b981', fill: '#10b98180' },
  objection: { stroke: '#f59e0b', fill: '#f59e0b80' },
  preference: { stroke: '#ec4899', fill: '#ec489980' },
  total: { stroke: '#6366f1', fill: '#6366f140' }
};

const categoryLabels: Record<string, string> = {
  faq: 'FAQ',
  product: 'Product/Service',
  process: 'Booking/Process',
  objection: 'Objections',
  preference: 'Preferences',
  total: 'Total'
};

export function LearningGrowthChart({ data, height = 300 }: LearningGrowthChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground">
        No learning data available for this period
      </div>
    );
  }

  const growthRate = data.length >= 2 
    ? Math.round(((data[data.length - 1].total - data[0].total) / Math.max(data[0].total, 1)) * 100)
    : 0;

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">Learning Growth</h3>
        {growthRate !== 0 && (
          <span className={`text-sm font-medium px-2 py-1 rounded-full ${
            growthRate > 0 
              ? 'bg-green-500/20 text-green-500' 
              : 'bg-red-500/20 text-red-500'
          }`}>
            {growthRate > 0 ? '+' : ''}{growthRate}% this period
          </span>
        )}
      </div>
      
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
          <defs>
            {Object.entries(categoryColors).map(([key, colors]) => (
              <linearGradient key={key} id={`gradient-${key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={colors.stroke} stopOpacity={0.4} />
                <stop offset="95%" stopColor={colors.stroke} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
          
          <XAxis 
            dataKey="date" 
            stroke="hsl(var(--muted-foreground))"
            fontSize={12}
            tickFormatter={(value) => format(parseISO(value), 'MMM d')}
          />
          
          <YAxis 
            stroke="hsl(var(--muted-foreground))"
            fontSize={12}
          />
          
          <Tooltip 
            contentStyle={{
              backgroundColor: 'hsl(var(--card))',
              border: '1px solid hsl(var(--border))',
              borderRadius: '8px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
            }}
            labelFormatter={(value) => format(parseISO(value as string), 'MMM d, yyyy')}
            formatter={(value: number, name: string) => [value, categoryLabels[name] || name]}
          />
          
          <Legend 
            formatter={(value) => categoryLabels[value] || value}
            wrapperStyle={{ paddingTop: '20px' }}
          />

          <Area
            type="monotone"
            dataKey="faq"
            stackId="1"
            stroke={categoryColors.faq.stroke}
            fill={`url(#gradient-faq)`}
            strokeWidth={2}
          />
          <Area
            type="monotone"
            dataKey="product"
            stackId="1"
            stroke={categoryColors.product.stroke}
            fill={`url(#gradient-product)`}
            strokeWidth={2}
          />
          <Area
            type="monotone"
            dataKey="process"
            stackId="1"
            stroke={categoryColors.process.stroke}
            fill={`url(#gradient-process)`}
            strokeWidth={2}
          />
          <Area
            type="monotone"
            dataKey="objection"
            stackId="1"
            stroke={categoryColors.objection.stroke}
            fill={`url(#gradient-objection)`}
            strokeWidth={2}
          />
          <Area
            type="monotone"
            dataKey="preference"
            stackId="1"
            stroke={categoryColors.preference.stroke}
            fill={`url(#gradient-preference)`}
            strokeWidth={2}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
