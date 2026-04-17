import { useNavigate, useLocation } from 'react-router-dom';
import ChatPanel from '@/components/chat/ChatPanel';

interface Agent {
  id: string;
  name: string;
  role: string;
  description: string | null;
  avatar_url: string | null;
  primary_color: string | null;
  secondary_color?: string | null;
  glow_color: string | null;
  personality_traits?: string[] | null;
}

interface MiniChatWidgetCardProps {
  agent: Agent;
}

/**
 * MiniChatWidgetCard - Uses the ACTUAL ChatPanel component in preview mode.
 * This guarantees 100% visual parity with the real chat interface.
 */
export const MiniChatWidgetCard = ({ agent }: MiniChatWidgetCardProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  
  // Disable typewriter effect on /solutions page
  const isSolutionsPage = location.pathname === '/solutions';

  // Convert agent props to ChatPanel format
  const chatPanelAgent = {
    id: agent.id,
    name: agent.name,
    role: agent.role,
    avatar_url: agent.avatar_url || undefined,
    description: agent.description || undefined,
    primary_color: agent.primary_color || undefined,
    secondary_color: agent.secondary_color || undefined,
    glow_color: agent.glow_color || undefined,
    personality_traits: agent.personality_traits,
  };

  return (
    <div
      className="block h-full w-full max-w-[420px] mx-auto"
      role="link"
      tabIndex={0}
      onClick={() => navigate(`/chat/${agent.id}?autoConnect=true`)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          navigate(`/chat/${agent.id}?autoConnect=true`);
        }
      }}
    >
      <ChatPanel
        agent={chatPanelAgent}
        previewMode={true}
        isConnected={false}
        transcript={[]}
        onConnect={() => {}}
        onDisconnect={() => {}}
        onMinimize={() => {}}
        disableTypewriter={isSolutionsPage}
      />
    </div>
  );
};

export default MiniChatWidgetCard;
