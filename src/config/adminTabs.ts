import { Bot, Brain, Activity, Settings, Phone, FileText, Box, Code, BarChart3, Shield, Users, Link2, Palette, User, Mic, Sparkles } from 'lucide-react';

export type ViewMode = 'client' | 'admin';

export interface TabConfig {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly: boolean;
  clientGroup?: 'my-agent' | 'intelligence' | 'activity' | 'settings';
}

// All available tabs with their visibility rules
export const ALL_TABS: TabConfig[] = [
  // Client View Tabs (consolidated)
  { id: 'my-agent', label: 'My Agent', icon: Bot, adminOnly: false, clientGroup: 'my-agent' },
  { id: 'intelligence', label: 'Agent Intelligence', icon: Brain, adminOnly: false, clientGroup: 'intelligence' },
  { id: 'activity', label: 'Activity', icon: Activity, adminOnly: false, clientGroup: 'activity' },
  { id: 'settings', label: 'Settings', icon: Settings, adminOnly: false, clientGroup: 'settings' },
  
  // Admin Only Tabs
  { id: 'phone', label: 'Phone', icon: Phone, adminOnly: true },
  { id: 'prompt', label: 'Prompt', icon: FileText, adminOnly: true },
  { id: 'context', label: 'Context', icon: Box, adminOnly: true },
  { id: 'tools', label: 'Tools', icon: Code, adminOnly: true },
  { id: 'outputs', label: 'Outputs', icon: BarChart3, adminOnly: true },
  { id: 'analysis', label: 'Analysis', icon: BarChart3, adminOnly: true },
  { id: 'advanced', label: 'Advanced', icon: Shield, adminOnly: true },
  { id: 'client', label: 'Client', icon: Users, adminOnly: true },
  { id: 'ghl', label: 'GHL', icon: Link2, adminOnly: true },
];

// Legacy tab IDs that map to new consolidated tabs
export const LEGACY_TAB_MAPPING: Record<string, string> = {
  'colors': 'my-agent',
  'avatar': 'my-agent',
  'info': 'settings',
  'personality': 'my-agent',
  'voice': 'my-agent',
  'knowledge': 'intelligence',
};

// Sub-tabs within "My Agent" consolidated tab
export interface SubTabConfig {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const MY_AGENT_SUB_TABS: SubTabConfig[] = [
  { id: 'colors', label: 'Colors', icon: Palette },
  { id: 'avatar', label: 'Avatar', icon: User },
  { id: 'personality', label: 'Personality', icon: Sparkles },
  { id: 'voice', label: 'Voice', icon: Mic },
];

export function getVisibleTabs(viewMode: ViewMode, isAdmin: boolean): TabConfig[] {
  if (viewMode === 'admin' && isAdmin) {
    return ALL_TABS;
  }
  // Client view - only show non-admin tabs
  return ALL_TABS.filter(tab => !tab.adminOnly);
}

export function getClientTabs(): TabConfig[] {
  return ALL_TABS.filter(tab => !tab.adminOnly);
}

export function getAdminOnlyTabs(): TabConfig[] {
  return ALL_TABS.filter(tab => tab.adminOnly);
}
