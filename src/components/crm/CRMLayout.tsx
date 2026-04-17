import { useState } from "react";
import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, Users, Handshake, Calendar, Mail, Phone, Star,
  BarChart3, Menu, LogOut, ChevronLeft, ChevronRight,
  UserCircle, Activity, Bot, Brain, Webhook, Settings, CreditCard, Layers,
  TrendingUp, Bell, ScrollText, Tag, Plug, AlertTriangle, BookOpen, CheckSquare,
  Package, Sun, Moon
} from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const navSections = [
  {
    label: "Overview",
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
      { href: "/admin/activity", label: "Activity Feed", icon: Activity },
      { href: "/admin/escalations", label: "Escalations", icon: AlertTriangle, badgeKey: "escalations" },
      { href: "/admin/tasks", label: "Task Pipeline", icon: CheckSquare, badgeKey: "tasks" },
      { href: "/admin/notifications", label: "Notifications", icon: Bell, badgeKey: "notifications" },
    ],
  },
  {
    label: "Pipeline",
    items: [
      { href: "/admin/leads", label: "Leads", icon: UserCircle },
      { href: "/admin/deals", label: "Deals", icon: Handshake },
      { href: "/admin/pipeline", label: "Forecasting", icon: TrendingUp },
    ],
  },
  {
    label: "Engage",
    items: [
      { href: "/admin/contacts", label: "Contacts", icon: Users },
      { href: "/admin/calendar", label: "Calendar", icon: Calendar },
      { href: "/admin/calls", label: "Calls", icon: Phone },
      { href: "/admin/emails", label: "Emails", icon: Mail },
      { href: "/admin/tags", label: "Tags & Segments", icon: Tag },
    ],
  },
  {
    label: "Insights",
    items: [
      { href: "/admin/reviews", label: "Reviews", icon: Star },
      { href: "/admin/reports", label: "Reports", icon: BarChart3 },
      { href: "/admin/audit-log", label: "Audit Log", icon: ScrollText },
    ],
  },
  {
    label: "Manage",
    items: [
      { href: "/admin/agents", label: "Agents", icon: Bot, badgeKey: "agents" },
      { href: "/admin/composer", label: "Composer", icon: Layers },
      { href: "/admin/call-composer", label: "Call Composer", icon: Phone },
      { href: "/admin/template-marketplace", label: "Marketplace", icon: Package },
      { href: "/admin/knowledge", label: "Knowledge", icon: Brain, badgeKey: "knowledge" },
      { href: "/admin/knowledge-base", label: "Knowledge Base", icon: BookOpen },
      { href: "/admin/integrations", label: "Integrations", icon: Plug },
      { href: "/admin/billing", label: "Billing", icon: CreditCard },
      { href: "/admin/webhooks", label: "Webhooks", icon: Webhook },
      { href: "/admin/settings", label: "Settings", icon: Settings },
    ],
  },
];

export default function CRMLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const { user, signOut } = useAuth();
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();

  const { data: pendingCount } = useQuery({
    queryKey: ["pending_suggestions_count"],
    queryFn: async () => {
      const { count } = await supabase
        .from("knowledge_suggestions")
        .select("*", { count: "exact", head: true })
        .eq("status", "pending");
      return count || 0;
    },
    refetchInterval: 30000,
  });

  const { data: agentCount } = useQuery({
    queryKey: ["crm-agent-count"],
    queryFn: async () => {
      const { count } = await supabase.from("agents").select("*", { count: "exact", head: true }).eq("is_active", true);
      return count || 0;
    },
    staleTime: 60000,
  });

  const { data: unreadNotifCount } = useQuery({
    queryKey: ["unread-notif-count"],
    queryFn: async () => {
      const { count } = await supabase
        .from("admin_notifications")
        .select("*", { count: "exact", head: true })
        .eq("is_read", false)
        .eq("dismissed", false);
      return count || 0;
    },
    refetchInterval: 15000,
  });

  const { data: pendingEscalationCount } = useQuery({
    queryKey: ["pending-escalation-count"],
    queryFn: async () => {
      const { count } = await supabase
        .from("escalated_items")
        .select("*", { count: "exact", head: true })
        .eq("status", "pending");
      return count || 0;
    },
    refetchInterval: 15000,
  });

  const { data: queueTaskCount } = useQuery({
    queryKey: ["queue-task-count"],
    queryFn: async () => {
      const { count } = await supabase
        .from("client_tasks")
        .select("*", { count: "exact", head: true })
        .eq("status", "queue")
        .eq("owner", "agent");
      return count || 0;
    },
    refetchInterval: 15000,
  });

  const badgeCounts: Record<string, number> = {
    knowledge: pendingCount || 0,
    agents: agentCount || 0,
    notifications: unreadNotifCount || 0,
    escalations: pendingEscalationCount || 0,
    tasks: queueTaskCount || 0,
  };

  const handleSignOut = async () => {
    await signOut();
    toast({ title: "Signed out" });
    navigate("/auth");
  };

  const isActive = (href: string, end?: boolean) => {
    if (end) return location.pathname === href;
    return location.pathname.startsWith(href);
  };

  const NavContent = ({ onItemClick, mini }: { onItemClick?: () => void; mini?: boolean }) => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className={cn("p-4 border-b border-border/50", mini && "px-2 flex justify-center")}>
        {mini ? (
          <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center text-primary font-bold text-xs">
            MA
          </div>
        ) : (
          <div>
            <h1 className="text-lg font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              MyAgent CRM
            </h1>
            <p className="text-[10px] text-muted-foreground mt-0.5">Agency Command Center</p>
          </div>
        )}
      </div>

      {/* Nav sections */}
      <nav className="flex-1 overflow-y-auto py-2 px-2 space-y-3">
        {navSections.map((section) => (
          <div key={section.label}>
            {!mini && (
              <p className="px-3 mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/60">
                {section.label}
              </p>
            )}
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href, (item as any).end);
                const badge = (item as any).badgeKey ? badgeCounts[(item as any).badgeKey] : 0;
                return (
                  <Link
                    key={item.href}
                    to={item.href}
                    onClick={onItemClick}
                    title={mini ? item.label : undefined}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all",
                      mini && "justify-center px-2",
                      active
                        ? "bg-primary/10 text-primary font-medium border border-primary/20"
                        : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {!mini && <span className="flex-1">{item.label}</span>}
                    {!mini && badge > 0 && (
                      <Badge variant="secondary" className="text-[10px] h-5 min-w-5 flex items-center justify-center bg-primary/20 text-primary">
                        {badge}
                      </Badge>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className={cn("p-3 border-t border-border/50 space-y-1", mini && "px-1")}>
        {!mini && (
          <div className="flex items-center gap-2 mb-2 px-2">
            <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center text-primary font-medium text-xs">
              {user?.email?.charAt(0).toUpperCase() || "U"}
            </div>
            <p className="text-xs font-medium truncate flex-1">{user?.email}</p>
          </div>
        )}
        <Button
          variant="ghost"
          size="sm"
          className={cn("text-muted-foreground hover:text-foreground w-full", mini ? "w-8 h-8 p-0" : "justify-start")}
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
        >
          <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
          <Moon className="h-4 w-4 absolute rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
          {!mini && <span className="ml-2 text-xs">{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className={cn("text-muted-foreground hover:text-destructive w-full", mini ? "w-8 h-8 p-0" : "justify-start")}
          onClick={handleSignOut}
          title="Sign Out"
        >
          <LogOut className="h-4 w-4" />
          {!mini && <span className="ml-2 text-xs">Sign Out</span>}
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex w-full bg-background">
      {/* Mobile Header */}
      <div className="fixed top-0 left-0 right-0 z-50 md:hidden border-b border-border bg-background/95 backdrop-blur px-4 py-3 flex items-center gap-3">
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="shrink-0">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-64 p-0">
            <NavContent onItemClick={() => setMobileOpen(false)} />
          </SheetContent>
        </Sheet>
        <h1 className="text-base font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent flex-1">
          MyAgent CRM
        </h1>
        <Button
          variant="ghost"
          size="icon"
          className="shrink-0 relative"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        >
          <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
          <Moon className="h-4 w-4 absolute rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
        </Button>
      </div>

      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden md:flex flex-col shrink-0 border-r border-border bg-card/50 transition-all duration-300 relative",
          collapsed ? "w-16" : "w-56"
        )}
      >
        <NavContent mini={collapsed} />
        <Button
          variant="ghost"
          size="icon"
          className="absolute top-4 -right-3 z-10 w-6 h-6 rounded-full border border-border bg-background shadow-sm hidden md:flex"
          onClick={() => setCollapsed(!collapsed)}
        >
          {collapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronLeft className="h-3 w-3" />}
        </Button>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto pt-14 md:pt-0 w-full">
        <Outlet />
      </main>
    </div>
  );
}
