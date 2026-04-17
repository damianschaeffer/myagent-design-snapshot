import { V6TopStrip } from './V6TopStrip';
import { V6MilestonePills } from './V6MilestonePills';
import { UserProfileCard } from './UserProfileCard';
import { AgentProfileCard } from './AgentProfileCard';
import { V6MemoryCard } from './MemoryCard';
import { TasksCard } from './TasksCard';

interface V6DashboardProps {
  agentName: string;
  agentRole: string;
  agentColor: string;
  avatarUrl?: string;
  agentEmoji?: string;
  personalityTraits?: string[];
  userName?: string;
  userColor?: string;
}

export function V6Dashboard({
  agentName,
  agentRole,
  agentColor,
  avatarUrl,
  agentEmoji,
  personalityTraits,
  userName = 'Damian',
  userColor = '#2563EB',
}: V6DashboardProps) {
  return (
    <div className="space-y-5">
      {/* Top strip: avatar + name + role + live badge */}
      <V6TopStrip
        agentName={agentName}
        agentRole={agentRole}
        avatarUrl={avatarUrl}
        agentColor={agentColor}
        agentEmoji={agentEmoji}
      />

      {/* Milestone pills */}
      <V6MilestonePills
        thingsDone={18}
        memories={34}
        conversations={7}
        daysTogether={14}
      />

      {/* 4 primary cards: responsive grid */}
      {/* Desktop: 4 cols | Tablet: 2x2 | Mobile: 1 col */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <UserProfileCard userColor={userColor} />
        <AgentProfileCard
          agentName={agentName}
          agentRole={agentRole}
          agentColor={agentColor}
          avatarUrl={avatarUrl}
          agentEmoji={agentEmoji}
          personalityTraits={personalityTraits}
        />
        <V6MemoryCard agentColor="#16A34A" />
        <TasksCard agentColor={agentColor} />
      </div>
    </div>
  );
}
