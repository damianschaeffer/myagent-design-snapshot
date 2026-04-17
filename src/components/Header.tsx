import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Menu, Moon, Sun, Settings2 } from "lucide-react";
import { useState, useEffect } from "react";
import { useTheme } from "next-themes";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import BrandLogo from "@/components/BrandLogo";
import FeaturedAgentRole from "@/components/FeaturedAgentRole";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

interface HeaderProps {
  currentAgentId?: string;
  currentAgentName?: string;
  currentAgentAvatar?: string | null;
  currentAgentColor?: string;
  onCustomizeClick?: () => void;
}
export const Header = ({
  currentAgentId,
  currentAgentName,
  currentAgentAvatar,
  currentAgentColor = '#22c55e',
  onCustomizeClick
}: HeaderProps) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [rotatingIndex, setRotatingIndex] = useState(0);
  const navigate = useNavigate();
  const location = useLocation();
  const {
    theme,
    setTheme
  } = useTheme();

  const handleSmoothScroll = (sectionId: string, context?: { track?: string; tier?: string }) => {
    const scrollToSection = () => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      if (sectionId === 'agents') {
        if (context) {
          sessionStorage.setItem('agentContext', JSON.stringify(context));
        }
        setTimeout(() => window.dispatchEvent(new CustomEvent('highlight-agents', { detail: context })), 400);
      }
    };

    if (location.pathname === '/') {
      scrollToSection();
    } else {
      navigate('/');
      setTimeout(scrollToSection, 100);
    }
  };

  const handleDemoClick = () => handleSmoothScroll('agents', { track: 'life', tier: 'coffee-date' });

  // Fetch featured agents for rotation
  const {
    data: featuredAgents = []
  } = useQuery({
    queryKey: ['featured-agents-header'],
    queryFn: async () => {
      const {
        data,
        error
      } = await supabase.from('agents').select('id, name, avatar_url, primary_color, role').eq('is_featured', true).eq('is_active', true).order('feature_priority', {
        ascending: true
      }).limit(6);
      if (error) throw error;
      return data;
    },
    enabled: !!currentAgentId
  });

  // Auto-rotate through agents every 3 seconds
  useEffect(() => {
    if (!currentAgentId || featuredAgents.length <= 1) return;
    const interval = setInterval(() => {
      setRotatingIndex(prev => (prev + 1) % featuredAgents.length);
    }, 3000);
    return () => clearInterval(interval);
  }, [currentAgentId, featuredAgents.length]);

  // Handle scroll effect
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    // Set initial value
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);
  const handleAgentClick = (agentId: string) => {
    if (agentId !== currentAgentId) {
      navigate(`/chat/${agentId}`);
    }
  };

  // Get the currently displayed agent (rotating)
  const displayedAgent = featuredAgents[rotatingIndex] || null;
  const navLinks = [{
    to: "/solutions",
    label: "Solutions",
    isAnchor: false
  }, {
    to: "/services",
    label: "Services",
    isAnchor: false
  }, {
    to: "/partners",
    label: "Referrals",
    isAnchor: false
  }, {
    to: "/our-promise",
    label: "Our Promise",
    isAnchor: false
  }, {
    to: "/faq",
    label: "FAQ",
    isAnchor: false
  }, {
    to: "/contact",
    label: "Contact",
    isAnchor: false
  }];

  // Set header height CSS variable for precise layout calculations
  useEffect(() => {
    const updateHeaderHeight = () => {
      const isMobile = window.innerWidth < 640;
      const height = isMobile ? 40 : 56;
      document.documentElement.style.setProperty('--site-header-h', `${height}px`);
    };
    updateHeaderHeight();
    window.addEventListener('resize', updateHeaderHeight);
    return () => window.removeEventListener('resize', updateHeaderHeight);
  }, []);
  return <header className={`sticky top-0 z-50 w-full border-b transition-all duration-300 ${isScrolled ? "bg-background/95 backdrop-blur-sm shadow-md" : "bg-background"}`}>
      <div className="max-w-7xl mx-auto px-0 pt-0 pb-0 flex items-center justify-between h-[40px] sm:h-[56px]">
        {/* Logo */}
        <div className="flex items-center flex-shrink-0">
          <Link
            to="/"
            className="flex items-center group p-0 transition-[filter] duration-200 group-hover:drop-shadow-[0_2px_8px_rgba(0,0,0,0.15)] dark:group-hover:drop-shadow-[0_2px_8px_rgba(255,255,255,0.2)]"
          >
            <span className="sm:hidden"><BrandLogo height={28} animate /></span>
            <span className="hidden sm:inline-flex"><BrandLogo height={34} animate /></span>
          </Link>
        </div>

        {/* Desktop Navigation */}
        <nav className="hidden lg:flex items-center gap-6">
          {navLinks.map(link => 
            link.isAnchor ? (
              <Button key={link.to} variant="ghost" className="text-foreground/80 hover:text-foreground h-9 px-3 text-sm" onClick={() => handleSmoothScroll(link.sectionId!)}>
                {link.label}
              </Button>
            ) : (
              <Button key={link.to} variant="ghost" className="text-foreground/80 hover:text-foreground h-9 px-3 text-sm" asChild>
                <Link to={link.to}>{link.label}</Link>
              </Button>
            )
          )}
        </nav>

        {/* Right Side Actions */}
        <div className="flex items-center gap-1 sm:gap-2">
          {/* Agent Selector & Customize - grouped together */}
          <div className="flex items-center gap-1">
            {/* Rotating Agent Circle with Dropdown */}
            {currentAgentId && displayedAgent && <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center justify-center w-7 h-7 sm:w-auto sm:h-auto sm:px-3 sm:py-1.5 rounded-full transition-all duration-500 hover:scale-110 hover:brightness-110 cursor-pointer" style={{
                backgroundColor: displayedAgent.primary_color || '#22c55e',
                boxShadow: displayedAgent.id === currentAgentId ? `0 0 12px ${displayedAgent.primary_color || '#22c55e'}80` : `0 2px 8px ${displayedAgent.primary_color || '#22c55e'}40`
              }} title={`Switch agent (currently ${displayedAgent.name})`}>
                    {displayedAgent.avatar_url ? <img src={displayedAgent.avatar_url} alt={displayedAgent.name} loading="lazy" className="w-5 h-5 sm:w-6 sm:h-6 rounded-full object-cover transition-all duration-500 border border-white/80" /> : <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center bg-white/20 text-white text-[10px] sm:text-xs font-bold border border-white/80">
                        {displayedAgent.name[0]}
                      </div>}
                    {/* Show name only on tablet+ */}
                    <span className="hidden sm:inline ml-2 text-white text-sm font-medium">
                      {displayedAgent.name}
                    </span>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-auto min-w-[160px] bg-background border border-border z-50 py-1 px-0">
                  {featuredAgents.map(agent => <DropdownMenuItem key={agent.id} onClick={() => handleAgentClick(agent.id)} className={`flex items-center gap-1.5 cursor-pointer pl-2 pr-2 py-1.5 rounded-md transition-all duration-200 ${agent.id === currentAgentId ? 'bg-accent' : ''}`} style={{
                ['--agent-color' as string]: agent.primary_color || '#22c55e'
              }} onMouseEnter={e => {
                e.currentTarget.style.backgroundColor = `${agent.primary_color}20`;
                e.currentTarget.style.boxShadow = `0 0 8px ${agent.primary_color}40`;
              }} onMouseLeave={e => {
                e.currentTarget.style.backgroundColor = agent.id === currentAgentId ? '' : 'transparent';
                e.currentTarget.style.boxShadow = 'none';
              }}>
                      {agent.avatar_url ? <img src={agent.avatar_url} alt={agent.name} loading="lazy" className="w-6 h-6 rounded-full object-cover border-2 flex-shrink-0" style={{
                  borderColor: agent.primary_color || '#22c55e'
                }} /> : <div className="w-6 h-6 rounded-full flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0" style={{
                  backgroundColor: agent.primary_color || '#22c55e'
                }}>
                          {agent.name[0]}
                        </div>}
                      <div className="flex flex-col min-w-0">
                        <span className="font-medium text-sm leading-tight" style={{
                    color: agent.primary_color
                  }}>{agent.name}</span>
                        <span className="text-[10px] text-muted-foreground leading-tight truncate">
                          <FeaturedAgentRole agentName={agent.name} originalRole={agent.role} compact agentColor={agent.primary_color} />
                        </span>
                      </div>
                      {agent.id === currentAgentId && <div className="w-1.5 h-1.5 rounded-full bg-green-500 flex-shrink-0" />}
                    </DropdownMenuItem>)}
                </DropdownMenuContent>
              </DropdownMenu>}

            {/* Customize Button */}
            {currentAgentId && onCustomizeClick && <Button variant="ghost" size="icon" onClick={onCustomizeClick} className="w-7 h-7 sm:w-8 sm:h-8 rounded-full p-[1px] transition-all duration-500" style={{
            background: `linear-gradient(135deg, ${featuredAgents[rotatingIndex]?.primary_color || currentAgentColor}40, ${featuredAgents[rotatingIndex]?.primary_color || currentAgentColor}20)`,
            border: `1px solid ${featuredAgents[rotatingIndex]?.primary_color || currentAgentColor}60`,
            boxShadow: `0 0 8px ${featuredAgents[rotatingIndex]?.primary_color || currentAgentColor}30`
          }} aria-label="Customize Your Agent" title="Customize Your Agent">
                <Settings2 className="w-4 h-4 sm:w-5 sm:h-5 transition-colors duration-500" style={{
              color: featuredAgents[rotatingIndex]?.primary_color || currentAgentColor
            }} />
              </Button>}
          </div>

          {/* Mobile Menu Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden w-10 h-10 p-1 sm:w-9 sm:h-9">
                <Menu className="w-5 h-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 bg-background border border-border">
              {navLinks.map(link => 
                link.isAnchor ? (
                  <DropdownMenuItem key={link.to} onClick={() => handleSmoothScroll(link.sectionId!)} className="cursor-pointer">
                    {link.label}
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem key={link.to} asChild>
                    <Link to={link.to} className="w-full cursor-pointer">
                      {link.label}
                    </Link>
                  </DropdownMenuItem>
                )
              )}
              <DropdownMenuItem asChild>
                <a href="https://app.get-myagent.com/login" className="w-full cursor-pointer">
                  Log in
                </a>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Theme Toggle */}
          <Button variant="ghost" size="icon" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} className="w-10 h-10 sm:w-9 sm:h-9 p-0">
            <Sun className="w-4 h-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute w-4 h-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
          </Button>

          {/* Log In - Desktop only */}
          <Button variant="ghost" className="hidden lg:flex text-foreground/80 hover:text-foreground h-9 px-3 text-sm" asChild>
            <a href="https://app.get-myagent.com/login">Log in</a>
          </Button>

          {/* Demo CTA */}
          <Button variant="outline" className="px-3 py-1 text-xs sm:px-4 sm:py-2 sm:text-sm h-9 sm:h-9 hover:opacity-90 transition-all hidden sm:flex" onClick={handleDemoClick}>
            Demo
          </Button>

          {/* Start Free Trial CTA */}
          <Button className="btn-gradient px-2 py-1 text-xs sm:px-4 sm:py-2 sm:text-sm h-9 sm:h-9 hover:opacity-90 hover:shadow-lg transition-all" onClick={() => window.dispatchEvent(new CustomEvent('open-trial-signup'))}>
            <span className="hidden sm:inline">Start Free Trial</span>
            <span className="sm:hidden">Free Trial</span>
          </Button>
        </div>
      </div>
    </header>;
};