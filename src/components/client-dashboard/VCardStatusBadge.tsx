import { CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import type { VCardDeliveryStatus } from '@/hooks/useVCardDeliveryStatus';

interface VCardStatusBadgeProps {
  status: VCardDeliveryStatus;
}

export function VCardStatusBadge({ status }: VCardStatusBadgeProps) {
  if (!status.status) return null;

  if (status.status === 'sent') {
    const sentDate = status.sentAt
      ? new Date(status.sentAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      : '';
    return (
      <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
        <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
        <span className="text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
          Contact card sent{sentDate ? ` ${sentDate}` : ''}
        </span>
      </div>
    );
  }

  if (status.status === 'pending') {
    return (
      <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
        <Clock className="w-3 h-3 text-amber-600 dark:text-amber-400" />
        <span className="text-[10px] font-medium text-amber-700 dark:text-amber-400">
          Contact card pending
        </span>
      </div>
    );
  }

  if (status.status === 'failed') {
    return (
      <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-destructive/10 border border-destructive/30">
        <AlertCircle className="w-3 h-3 text-destructive" />
        <span className="text-[10px] font-medium text-destructive">
          Card delivery failed
        </span>
      </div>
    );
  }

  return null;
}
