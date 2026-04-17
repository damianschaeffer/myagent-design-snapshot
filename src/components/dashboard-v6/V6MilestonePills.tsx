import { Badge } from '@/components/ui/badge';

interface V6MilestonePillsProps {
  thingsDone: number;
  memories: number;
  conversations: number;
  daysTogether: number;
}

export function V6MilestonePills({ thingsDone, memories, conversations, daysTogether }: V6MilestonePillsProps) {
  const pills = [
    { label: `${thingsDone} things done`, color: 'hsl(var(--chart-2))' },
    { label: `${memories} memories`, color: 'hsl(var(--primary))' },
    { label: `${conversations} conversations`, color: 'hsl(var(--chart-4))' },
    { label: `${daysTogether} days together`, color: 'hsl(var(--chart-5))' },
  ];

  return (
    <div className="flex flex-wrap gap-2 px-1">
      {pills.map(({ label, color }) => (
        <Badge
          key={label}
          variant="outline"
          className="text-[11px] px-2.5 py-1 rounded-full font-medium border-border/50 bg-muted/20"
          style={{ color }}
        >
          {label}
        </Badge>
      ))}
    </div>
  );
}
