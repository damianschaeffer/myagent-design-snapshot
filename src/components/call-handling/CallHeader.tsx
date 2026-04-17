import { CallData } from "@/pages/CallHandling";
import { Phone, PhoneIncoming, PhoneOff, Clock } from "lucide-react";

interface CallHeaderProps {
  activeCall: CallData | null;
  calls: CallData[];
  onSelectCall: (call: CallData) => void;
}

const statusConfig: Record<string, { label: string; color: string; icon: typeof Phone }> = {
  'ringing': { label: 'Ringing', color: 'text-yellow-400', icon: PhoneIncoming },
  'in-progress': { label: 'In Progress', color: 'text-green-400', icon: Phone },
  'on-hold': { label: 'On Hold', color: 'text-orange-400', icon: Clock },
  'forwarding': { label: 'Forwarding', color: 'text-blue-400', icon: Phone },
  'completed': { label: 'Completed', color: 'text-muted-foreground', icon: PhoneOff },
  'failed': { label: 'Failed', color: 'text-destructive', icon: PhoneOff },
  'no-answer': { label: 'No Answer', color: 'text-muted-foreground', icon: PhoneOff },
};

export const CallHeader = ({ activeCall, calls, onSelectCall }: CallHeaderProps) => {
  const activeCalls = calls.filter(c => ['ringing', 'in-progress', 'on-hold'].includes(c.status));
  const status = activeCall ? statusConfig[activeCall.status] : null;
  const StatusIcon = status?.icon || Phone;

  return (
    <header className="h-14 border-b border-border bg-card flex items-center justify-between px-4 shrink-0">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
            <Phone className="w-4 h-4 text-primary" />
          </div>
          <span className="font-semibold text-foreground text-sm">Call Handling</span>
        </div>

        {activeCall && status && (
          <div className="flex items-center gap-2 ml-4 pl-4 border-l border-border">
            <StatusIcon className={`w-4 h-4 ${status.color}`} />
            <span className={`text-xs font-medium ${status.color}`}>{status.label}</span>
            {activeCall.caller_phone && (
              <span className="text-xs text-muted-foreground ml-2">{activeCall.caller_phone}</span>
            )}
            {activeCall.agent?.name && (
              <span className="text-xs text-muted-foreground">→ {activeCall.agent.name}</span>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        {activeCalls.length > 0 && (
          <div className="flex items-center gap-1 px-2 py-1 rounded-md bg-green-500/10 border border-green-500/20">
            <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            <span className="text-xs text-green-400 font-medium">
              {activeCalls.length} active
            </span>
          </div>
        )}

        {calls.length > 1 && (
          <div className="flex gap-1">
            {calls.slice(0, 5).map(call => {
              const cfg = statusConfig[call.status];
              return (
                <button
                  key={call.id}
                  onClick={() => onSelectCall(call)}
                  className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors text-xs
                    ${call.id === activeCall?.id
                      ? 'bg-primary/20 border border-primary/30'
                      : 'bg-muted hover:bg-muted/80 border border-transparent'
                    }`}
                  title={`${call.caller_phone || 'Unknown'} - ${cfg?.label}`}
                >
                  <div className={`w-2 h-2 rounded-full ${
                    call.status === 'in-progress' ? 'bg-green-400' :
                    call.status === 'ringing' ? 'bg-yellow-400 animate-pulse' :
                    'bg-muted-foreground'
                  }`} />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </header>
  );
};
