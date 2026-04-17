import { useState } from 'react';
import { motion } from 'framer-motion';
import { Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { ViewMode, getVisibleTabs, MY_AGENT_SUB_TABS } from '@/config/adminTabs';
import { cn } from '@/lib/utils';

interface AdminViewToggleProps {
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  isAdmin: boolean;
}

export function AdminViewToggle({ viewMode, onViewModeChange, isAdmin }: AdminViewToggleProps) {
  if (!isAdmin) return null;

  return (
    <motion.div
      className="flex items-center gap-3 px-3 py-2 rounded-lg glass-card"
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="flex items-center gap-2">
        {viewMode === 'client' ? (
          <Eye className="w-4 h-4 text-primary" />
        ) : (
          <EyeOff className="w-4 h-4 text-muted-foreground" />
        )}
        <span className="text-sm font-medium">
          {viewMode === 'client' ? 'Client View' : 'Admin View'}
        </span>
      </div>
      <Switch
        checked={viewMode === 'admin'}
        onCheckedChange={(checked) => onViewModeChange(checked ? 'admin' : 'client')}
      />
    </motion.div>
  );
}

interface ConsolidatedTabsProps {
  viewMode: ViewMode;
  isAdmin: boolean;
  activeTab: string;
  onTabChange: (tab: string) => void;
  activeSubTab?: string;
  onSubTabChange?: (subTab: string) => void;
}

export function ConsolidatedTabs({
  viewMode,
  isAdmin,
  activeTab,
  onTabChange,
  activeSubTab,
  onSubTabChange,
}: ConsolidatedTabsProps) {
  const visibleTabs = getVisibleTabs(viewMode, isAdmin);

  const tabTriggerClass = "text-xs px-3 py-1.5 h-8 data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-accent data-[state=active]:text-primary-foreground";

  return (
    <div className="space-y-2">
      {/* Main tabs */}
      <div className="overflow-x-auto -mx-3 px-3 md:mx-0 md:px-0">
        <TabsList className="glass-card mb-2 p-0.5 flex w-max md:w-full md:flex-wrap h-auto gap-0.5">
          {visibleTabs.map((tab) => (
            <TabsTrigger
              key={tab.id}
              value={tab.id}
              className={cn(tabTriggerClass, tab.adminOnly && "border-l border-muted-foreground/20")}
            >
              <tab.icon className="mr-1.5 h-3.5 w-3.5 hidden sm:inline" />
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>

      {/* Sub-tabs for "My Agent" */}
      {activeTab === 'my-agent' && onSubTabChange && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="overflow-x-auto"
        >
          <div className="flex gap-1 p-1 rounded-lg bg-muted/30">
            {MY_AGENT_SUB_TABS.map((subTab) => (
              <button
                key={subTab.id}
                onClick={() => onSubTabChange(subTab.id)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all",
                  activeSubTab === subTab.id
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                )}
              >
                <subTab.icon className="w-3.5 h-3.5" />
                {subTab.label}
              </button>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}
