import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useClientDashboard } from '@/hooks/useClientDashboard';
import { AgentIdentityCard, type DashboardSection, SECTION_COLORS } from './AgentIdentityCard';
import { UserProfileCard } from '@/components/dashboard-v6/UserProfileCard';
import { AgentProfileCard } from '@/components/dashboard-v6/AgentProfileCard';
import { V6MemoryCard } from '@/components/dashboard-v6/MemoryCard';
import { TasksCard } from '@/components/dashboard-v6/TasksCard';
import { Skeleton } from '@/components/ui/skeleton';
import { Bot } from 'lucide-react';

interface ClientRelationshipDashboardProps {
  agentId?: string;
  agentName: string;
  avatarUrl: string;
  primaryColor: string;
  voiceName: string;
  personalityTraits: string[];
  renderConfigurator: (subTab: string) => React.ReactNode;
}

const sectionAnimation = {
  initial: { opacity: 0, height: 0 },
  animate: { opacity: 1, height: 'auto' as const },
  exit: { opacity: 0, height: 0 },
  transition: { duration: 0.3, ease: [0.4, 0, 0.2, 1] as const },
};

export function ClientRelationshipDashboard({
  agentName,
  avatarUrl,
  primaryColor,
  voiceName,
  personalityTraits,
  renderConfigurator,
}: ClientRelationshipDashboardProps) {
  const {
    summary,
    isLoading,
    hasAgent,
  } = useClientDashboard();

  const [expandedSections, setExpandedSections] = useState<Set<DashboardSection>>(new Set());

  const toggleSection = useCallback((section: DashboardSection) => {
    setExpandedSections(prev => {
      const next = new Set(prev);
      if (next.has(section)) next.delete(section);
      else next.add(section);
      return next;
    });
  }, []);

  if (isLoading) {
    return (
      <div className="space-y-4 p-2">
        <Skeleton className="h-48 w-full rounded-xl" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!hasAgent || !summary) {
    return (
      <div className="space-y-6 p-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center py-12">
          <Bot className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
          <h2 className="text-xl font-bold text-foreground mb-2">Welcome to Your Agent Dashboard</h2>
          <p className="text-muted-foreground text-sm max-w-md mx-auto">
            Your relationship dashboard will come alive as your agent works with you. Start by customizing your agent below.
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="space-y-4 p-2">
      <AgentIdentityCard
        summary={summary}
        avatarUrl={avatarUrl}
        agentColor={primaryColor}
        expandedSections={expandedSections}
        onToggleSection={toggleSection}
        personalityTraits={personalityTraits}
      />

      <AnimatePresence mode="sync">
        {expandedSections.has('userProfile') && (
          <motion.div key="userProfile" {...sectionAnimation}>
            <UserProfileCard userColor="#2563EB" />
          </motion.div>
        )}
        {expandedSections.has('agentProfile') && (
          <motion.div key="agentProfile" {...sectionAnimation}>
            <AgentProfileCard
              agentName={agentName}
              agentRole={summary.agent_role}
              agentColor={primaryColor}
              avatarUrl={avatarUrl}
              personalityTraits={personalityTraits}
            />
          </motion.div>
        )}
        {expandedSections.has('memory') && (
          <motion.div key="memory" {...sectionAnimation}>
            <V6MemoryCard agentColor={SECTION_COLORS.memory} />
          </motion.div>
        )}
        {expandedSections.has('tasks') && (
          <motion.div key="tasks" {...sectionAnimation}>
            <TasksCard agentColor={SECTION_COLORS.tasks} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
