// Featured agent names - these get the "MyAgent Specialist" title
export const FEATURED_AGENT_NAMES = ['Ava', 'Sophia', 'Anna', 'Michael', 'Marcus', 'Leo'];

/**
 * Check if an agent is a featured agent (gets special title treatment)
 */
export const isFeaturedAgent = (agentName: string): boolean => {
  return FEATURED_AGENT_NAMES.some(name =>
    agentName.toLowerCase().includes(name.toLowerCase())
  );
};

interface FeaturedAgentRoleProps {
  agentName: string;
  originalRole: string;
  className?: string;
  /** Use compact mode for smaller displays (dropdowns, etc.) */
  compact?: boolean;
  /** Agent's primary color - used to color the "My" in MyAgent */
  agentColor?: string;
}

/**
 * FeaturedAgentRole - Renders the agent role with special styling for featured agents
 * Featured agents display: "MyAgent Specialist" in plain text
 * Non-featured agents display their original role as-is
 */
const FeaturedAgentRole = ({
  agentName,
  originalRole,
  className = '',
}: FeaturedAgentRoleProps) => {
  const isFeatured = isFeaturedAgent(agentName);

  if (!isFeatured) {
    return <span className={className}>{originalRole}</span>;
  }

  return <span className={className}>MyAgent Specialist</span>;
};

export default FeaturedAgentRole;
