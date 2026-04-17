import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { ChevronDown } from 'lucide-react';
import FeaturedAgentRole from '@/components/FeaturedAgentRole';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface AgentSwitcherDropdownProps {
  currentAgentId: string;
  currentAgentName?: string;
  currentAgentAvatar?: string | null;
  currentAgentColor?: string;
}

export const AgentSwitcherDropdown = ({
  currentAgentId,
  currentAgentName = 'Agent',
  currentAgentAvatar,
  currentAgentColor = '#22c55e',
}: AgentSwitcherDropdownProps) => {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);

  const { data: featuredAgents = [] } = useQuery({
    queryKey: ['featured-agents-dropdown'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('agents')
        .select('id, name, avatar_url, primary_color, role')
        .eq('is_featured', true)
        .eq('is_active', true)
        .order('feature_priority', { ascending: true })
        .limit(6);
      if (error) throw error;
      return data;
    },
  });

  const handleAgentSelect = (agentId: string) => {
    setIsOpen(false);
    if (agentId !== currentAgentId) {
      navigate(`/chat/${agentId}`);
    }
  };

  if (featuredAgents.length === 0) return null;

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <button
          className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-background hover:bg-accent border transition-all focus:outline-none focus:ring-2 focus:ring-offset-2"
          style={{ borderColor: `${currentAgentColor}40` }}
        >
          {currentAgentAvatar ? (
            <img
              src={currentAgentAvatar}
              alt={currentAgentName}
              className="w-7 h-7 rounded-full object-cover"
              style={{ boxShadow: `0 0 0 2px ${currentAgentColor}` }}
            />
          ) : (
            <div 
              className="w-7 h-7 rounded-full flex items-center justify-center text-white text-sm font-bold"
              style={{ backgroundColor: currentAgentColor }}
            >
              {currentAgentName[0]}
            </div>
          )}
          <span className="text-sm font-medium text-foreground hidden sm:inline">
            {currentAgentName}
          </span>
          <ChevronDown 
            className={`w-4 h-4 text-muted-foreground transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} 
          />
        </button>
      </DropdownMenuTrigger>
      
      <DropdownMenuContent 
        align="start" 
        sideOffset={8}
        className="w-64 p-2 bg-popover border border-border shadow-xl z-50"
      >
        <div className="text-xs text-muted-foreground px-2 py-1.5 font-medium uppercase tracking-wide">
          Switch Agent
        </div>
        {featuredAgents.map((agent) => (
          <DropdownMenuItem
            key={agent.id}
            onClick={() => handleAgentSelect(agent.id)}
            className={`flex items-center gap-3 px-2 py-2.5 rounded-lg cursor-pointer transition-all ${
              agent.id === currentAgentId 
                ? 'bg-accent' 
                : 'hover:bg-accent/50'
            }`}
          >
            {agent.avatar_url ? (
              <img
                src={agent.avatar_url}
                alt={agent.name}
                className="w-9 h-9 rounded-full object-cover"
                style={{ 
                  boxShadow: agent.id === currentAgentId ? `0 0 0 2px ${agent.primary_color || '#22c55e'}` : 'none' 
                }}
              />
            ) : (
              <div 
                className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold"
                style={{ backgroundColor: agent.primary_color || '#22c55e' }}
              >
                {agent.name[0]}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p 
                className="text-sm font-semibold truncate"
                style={{ color: agent.id === currentAgentId ? agent.primary_color : undefined }}
              >
                {agent.name}
              </p>
              <p className="text-xs text-muted-foreground truncate">
                <FeaturedAgentRole agentName={agent.name} originalRole={agent.role} compact agentColor={agent.primary_color} />
              </p>
            </div>
            {agent.id === currentAgentId && (
              <div 
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{ backgroundColor: agent.primary_color || '#22c55e' }}
              />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default AgentSwitcherDropdown;
