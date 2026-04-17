import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import type { KnowledgeMetrics } from '@/hooks/useAnalyticsDashboard';

interface CategoryPerformanceTableProps {
  data: KnowledgeMetrics['categoryBreakdown'];
  onCategoryClick?: (category: string) => void;
}

const categoryLabels: Record<string, string> = {
  faq: 'FAQ',
  product: 'Product/Service',
  process: 'Booking/Process',
  objection: 'Objections',
  preference: 'Preferences',
  general: 'General'
};

const categoryColors: Record<string, string> = {
  faq: '#8b5cf6',
  product: '#06b6d4',
  process: '#10b981',
  objection: '#f59e0b',
  preference: '#ec4899',
  general: '#6b7280'
};

export function CategoryPerformanceTable({ data, onCategoryClick }: CategoryPerformanceTableProps) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-muted-foreground">
        No category data available
      </div>
    );
  }

  const getApprovalRateColor = (rate: number) => {
    if (rate >= 80) return 'text-green-500';
    if (rate >= 50) return 'text-yellow-500';
    return 'text-red-500';
  };

  const getApprovalRateBg = (rate: number) => {
    if (rate >= 80) return 'bg-green-500/10';
    if (rate >= 50) return 'bg-yellow-500/10';
    return 'bg-red-500/10';
  };

  return (
    <div className="w-full">
      <h3 className="text-lg font-semibold mb-4">Category Performance</h3>
      
      <div className="rounded-lg border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30">
              <TableHead>Category</TableHead>
              <TableHead className="text-center">Total</TableHead>
              <TableHead className="text-center">Approved</TableHead>
              <TableHead className="text-center">Rejected</TableHead>
              <TableHead className="text-center">Approval Rate</TableHead>
              <TableHead className="text-center">Avg Confidence</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((row) => (
              <TableRow 
                key={row.category}
                className="cursor-pointer hover:bg-muted/30 transition-colors"
                onClick={() => onCategoryClick?.(row.category)}
              >
                <TableCell>
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: categoryColors[row.category] }}
                    />
                    <span className="font-medium">
                      {categoryLabels[row.category] || row.category}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="text-center font-medium">{row.count}</TableCell>
                <TableCell className="text-center text-green-500">{row.approved}</TableCell>
                <TableCell className="text-center text-red-500">{row.rejected}</TableCell>
                <TableCell className="text-center">
                  <span className={`px-2 py-1 rounded-full text-sm font-medium ${getApprovalRateColor(row.approvalRate)} ${getApprovalRateBg(row.approvalRate)}`}>
                    {row.approvalRate.toFixed(0)}%
                  </span>
                </TableCell>
                <TableCell className="text-center">
                  <div className="flex items-center justify-center gap-1">
                    <div className="w-16 h-2 bg-muted rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-primary rounded-full transition-all"
                        style={{ width: `${row.avgConfidence}%` }}
                      />
                    </div>
                    <span className="text-sm text-muted-foreground">
                      {row.avgConfidence.toFixed(0)}%
                    </span>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
