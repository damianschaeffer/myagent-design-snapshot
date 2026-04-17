import { useState } from "react";
import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { Users, Webhook, Brain, Menu, Bot, Settings, BarChart3, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

export default function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, signOut } = useAuth();
  const { toast } = useToast();

  const { data: pendingCount } = useQuery({
    queryKey: ["pending_suggestions_count"],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("knowledge_suggestions")
        .select("*", { count: "exact", head: true })
        .eq("status", "pending");
      if (error) return 0;
      return count || 0;
    },
    refetchInterval: 30000,
  });

  const handleSignOut = async () => {
    await signOut();
    toast({
      title: "Signed out",
      description: "You have been signed out successfully.",
    });
    navigate("/auth");
  };

  const navItems = [
    { href: "/admin/agents", label: "Agents", icon: Bot },
    { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
    { href: "/admin/knowledge-review", label: "Knowledge", icon: Brain, badge: pendingCount },
    { href: "/admin/webhooks", label: "Webhooks", icon: Webhook },
    { href: "/admin/users", label: "Users", icon: Users },
    { href: "/admin/settings", label: "Settings", icon: Settings },
  ];

  const NavContent = ({ onItemClick }: { onItemClick?: () => void }) => (
    <>
      <div className="p-4 md:p-6">
        <h1 className="text-xl md:text-2xl font-bold text-[#00BFFF]">AI Agents</h1>
        <p className="text-xs md:text-sm text-muted-foreground mt-1">Admin Dashboard</p>
      </div>
      
      <nav className="flex-1 px-2 md:px-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname.startsWith(item.href);
          
          return (
            <Link
              key={item.href}
              to={item.href}
              onClick={onItemClick}
              className={cn(
                "flex items-center gap-3 px-3 md:px-4 py-2.5 md:py-3 rounded-lg transition-all",
                isActive
                  ? "bg-primary text-primary-foreground shadow-glow"
                  : "text-muted-foreground hover:bg-white/40 dark:hover:bg-white/5 hover:text-foreground"
              )}
            >
              <Icon className="h-5 w-5" />
              <span className="font-medium">{item.label}</span>
              {item.badge && item.badge > 0 && (
                <Badge variant="destructive" className="ml-auto text-xs h-5 min-w-5 flex items-center justify-center">
                  {item.badge}
                </Badge>
              )}
            </Link>
          );
        })}
      </nav>

      {/* User info and logout */}
      <div className="p-4 border-t border-white/10">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-medium text-sm">
            {user?.email?.charAt(0).toUpperCase() || "U"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{user?.email}</p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start text-muted-foreground hover:text-destructive"
          onClick={handleSignOut}
        >
          <LogOut className="h-4 w-4 mr-2" />
          Sign Out
        </Button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen flex w-full">
      {/* Mobile Header */}
      <div className="fixed top-0 left-0 right-0 z-50 md:hidden glass-card border-b border-white/20 dark:border-white/10 px-4 py-3 flex items-center gap-3">
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="shrink-0">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-64 p-0 glass-card border-r border-white/20 dark:border-white/10">
            <NavContent onItemClick={() => setMobileOpen(false)} />
          </SheetContent>
        </Sheet>
        <h1 className="text-lg font-bold text-[#00BFFF]">AI Agents</h1>
      </div>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 glass-card border-r border-white/20 dark:border-white/10 flex-col shrink-0">
        <NavContent />
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto pt-14 md:pt-0 w-full">
        <Outlet />
      </main>
    </div>
  );
}
