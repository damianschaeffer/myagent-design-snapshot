import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { getAvatarBorderStyle } from '@/config/cardsUnified';

interface V6TopStripProps {
  agentName: string;
  agentRole: string;
  avatarUrl?: string;
  agentColor?: string;
  agentEmoji?: string;
  isLive?: boolean;
}

export function V6TopStrip({ agentName, agentRole, avatarUrl, agentColor = '#2563EB', agentEmoji, isLive = true }: V6TopStripProps) {
  return (
    <div className="flex items-center gap-3 px-1">
      <Avatar className="w-12 h-12" style={getAvatarBorderStyle(agentColor)}>
        {avatarUrl && <AvatarImage src={avatarUrl} alt={agentName} />}
        <AvatarFallback className="text-lg">{agentEmoji || agentName?.[0]}</AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <h2 className="text-base font-bold text-foreground leading-tight">{agentName}</h2>
        <p className="text-xs text-muted-foreground">{agentRole}</p>
      </div>
      {isLive && (
        <Badge variant="outline" className="gap-1.5 px-2.5 py-1 text-xs border-chart-2/40 text-chart-2">
          <span className="w-1.5 h-1.5 rounded-full bg-chart-2 animate-pulse" />
          Live
        </Badge>
      )}
    </div>
  );
}
