import { Link } from "react-router-dom";
import { Plus, Edit, Power, Trash2, Search, Volume2, Loader2, CheckCircle, XCircle, Clock, Star, GripVertical, Users, Sparkles, Target, UserCircle, FileText, Archive } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  horizontalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

// Sortable item component for drag-and-drop
interface SortableAgentChipProps {
  id: string;
  name: string;
  priority: number | null;
  primaryColor?: string;
  isInTopSlots: boolean;
  variant: 'featured' | 'solutions';
}

const SortableAgentChip = ({ 
  id, 
  name, 
  priority, 
  primaryColor,
  isInTopSlots,
  variant 
}: SortableAgentChipProps) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const isFeatured = variant === 'featured';
  const activeStyles = isInTopSlots
    ? isFeatured
      ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/40'
      : 'bg-sky-500/20 text-sky-700 dark:text-sky-300 border border-sky-500/40'
    : 'bg-muted text-muted-foreground border border-border';

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm cursor-grab active:cursor-grabbing select-none touch-none ${activeStyles} ${
        isDragging ? 'z-50 shadow-lg ring-2 ring-primary/50' : ''
      }`}
      {...attributes}
      {...listeners}
    >
      <GripVertical className="w-3 h-3 opacity-50 flex-shrink-0" />
      <span className="font-bold w-5 text-center flex-shrink-0">{priority || '–'}</span>
      {primaryColor && (
        <div 
          className="w-3 h-3 rounded-full flex-shrink-0" 
          style={{ backgroundColor: primaryColor }}
        />
      )}
      <span className="truncate max-w-[100px]">{name}</span>
      {isInTopSlots && (
        <span className="text-xs opacity-70 flex-shrink-0">
          {isFeatured ? '★' : '◆'}
        </span>
      )}
    </div>
  );
};

interface BatchProgress {
  current: number;
  total: number;
  generated: number;
  cached: number;
  errors: number;
  rateLimited: number;
  isRunning: boolean;
}

// Agent bucket types — matches the agent_type enum in the database.
// Admin dashboard separates agents into these buckets so the main list doesn't
// get cluttered with hundreds of prospect clones or showcase agents mixed in
// with real paying clients. See migration 20260410_agent_type_buckets.sql.
type AgentBucket = 'demo_selling' | 'showcase' | 'user' | 'prospect' | 'template' | 'archived';

const BUCKET_CONFIG: Record<AgentBucket, { label: string; icon: typeof Users; description: string }> = {
  demo_selling: {
    label: 'Sales Floor',
    icon: Target,
    description: 'The 6 multi-phase selling agents embedded on prospect demo sites',
  },
  showcase: {
    label: 'Showcase',
    icon: Sparkles,
    description: 'Industry-specific solutions agents shown on the marketing site',
  },
  user: {
    label: 'Clients',
    icon: UserCircle,
    description: 'Real client-owned agents with Telnyx numbers',
  },
  prospect: {
    label: 'Prospects',
    icon: Users,
    description: 'Generated prospect clones — one per scraped website',
  },
  template: {
    label: 'Templates',
    icon: FileText,
    description: 'Fork sources that users can base new agents on',
  },
  archived: {
    label: 'Archived',
    icon: Archive,
    description: 'Retired or test leftover agents kept for history',
  },
};

const AgentList = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [currentBucket, setCurrentBucket] = useState<AgentBucket>('demo_selling');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [agentToDelete, setAgentToDelete] = useState<string | null>(null);
  const [batchProgress, setBatchProgress] = useState<BatchProgress>({
    current: 0,
    total: 0,
    generated: 0,
    cached: 0,
    errors: 0,
    rateLimited: 0,
    isRunning: false,
  });

  // DnD sensors for drag-and-drop reordering
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const { data: agents = [], isLoading } = useQuery({
    queryKey: ["agents"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("agents")
        .select("*")
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data;
    },
  });

  const featuredCount = agents.filter(agent => agent.is_featured).length;
  const solutionsShowcaseCount = agents.filter(agent => agent.is_solutions_showcase).length;

  const toggleMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from("agents")
        .update({ is_active })
        .eq("id", id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["agents"] });
      toast({
        title: "Status Updated",
        description: "Agent status has been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update agent status.",
        variant: "destructive",
      });
    },
  });

  const toggleAgentStatus = (id: string, currentStatus: boolean) => {
    toggleMutation.mutate({ id, is_active: !currentStatus });
  };

  const toggleFeaturedMutation = useMutation({
    mutationFn: async ({ id, is_featured, feature_priority }: { id: string; is_featured: boolean; feature_priority?: number | null }) => {
      const { error } = await supabase
        .from("agents")
        .update({ is_featured, feature_priority })
        .eq("id", id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["agents"] });
      toast({
        title: "Featured Status Updated",
        description: "Agent featured status has been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update featured status.",
        variant: "destructive",
      });
    },
  });

  const toggleFeaturedStatus = (id: string, currentFeatured: boolean, currentPriority?: number | null) => {
    const newFeatured = !currentFeatured;
    
    if (newFeatured && featuredCount >= 6) {
      toast({
        title: "Warning",
        description: "You already have 6 featured agents. Consider unfeaturing another agent first.",
        variant: "destructive",
      });
      return;
    }
    
    toggleFeaturedMutation.mutate({ 
      id, 
      is_featured: newFeatured,
      feature_priority: newFeatured ? (currentPriority || 5) : null
    });
  };

  const updatePriority = (id: string, priority: number) => {
    if (priority < 1 || priority > 10) {
      toast({
        title: "Invalid Priority",
        description: "Priority must be between 1 and 10.",
        variant: "destructive",
      });
      return;
    }
    
    toggleFeaturedMutation.mutate({ 
      id, 
      is_featured: true,
      feature_priority: priority
    });
  };

  // Solutions Showcase mutations (separate from Featured)
  const toggleSolutionsShowcaseMutation = useMutation({
    mutationFn: async ({ id, is_solutions_showcase, solutions_priority }: { id: string; is_solutions_showcase: boolean; solutions_priority?: number | null }) => {
      const { error } = await supabase
        .from("agents")
        .update({ is_solutions_showcase, solutions_priority })
        .eq("id", id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["agents"] });
      toast({
        title: "Solutions Showcase Updated",
        description: "Agent solutions showcase status has been updated.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update solutions showcase status.",
        variant: "destructive",
      });
    },
  });

  const toggleSolutionsShowcase = (id: string, currentShowcase: boolean, currentPriority?: number | null) => {
    const newShowcase = !currentShowcase;
    
    if (newShowcase && solutionsShowcaseCount >= 6) {
      toast({
        title: "Warning",
        description: "You already have 6 solutions showcase agents. Consider removing another agent first.",
        variant: "destructive",
      });
      return;
    }
    
    toggleSolutionsShowcaseMutation.mutate({ 
      id, 
      is_solutions_showcase: newShowcase,
      solutions_priority: newShowcase ? (currentPriority || 5) : null
    });
  };

  const updateSolutionsPriority = (id: string, priority: number) => {
    if (priority < 1 || priority > 6) {
      toast({
        title: "Invalid Priority",
        description: "Solutions priority must be between 1 and 6.",
        variant: "destructive",
      });
      return;
    }
    
    toggleSolutionsShowcaseMutation.mutate({ 
      id, 
      is_solutions_showcase: true,
      solutions_priority: priority
    });
  };

  // Batch update for drag-and-drop reordering - Featured Agents
  const reorderFeaturedMutation = useMutation({
    mutationFn: async (updates: { id: string; feature_priority: number }[]) => {
      // Update all agents in parallel
      await Promise.all(
        updates.map(({ id, feature_priority }) =>
          supabase
            .from("agents")
            .update({ feature_priority })
            .eq("id", id)
        )
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["agents"] });
      toast({
        title: "Order Updated",
        description: "Featured agents have been reordered.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to reorder agents.",
        variant: "destructive",
      });
    },
  });

  // Batch update for drag-and-drop reordering - Solutions Showcase
  const reorderSolutionsMutation = useMutation({
    mutationFn: async (updates: { id: string; solutions_priority: number }[]) => {
      await Promise.all(
        updates.map(({ id, solutions_priority }) =>
          supabase
            .from("agents")
            .update({ solutions_priority })
            .eq("id", id)
        )
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["agents"] });
      toast({
        title: "Order Updated",
        description: "Solutions showcase agents have been reordered.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to reorder agents.",
        variant: "destructive",
      });
    },
  });

  // Handle drag end for featured agents
  const handleFeaturedDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const featuredAgents = agents
      .filter(a => a.is_featured)
      .sort((a, b) => (a.feature_priority || 99) - (b.feature_priority || 99));

    const oldIndex = featuredAgents.findIndex(a => a.id === active.id);
    const newIndex = featuredAgents.findIndex(a => a.id === over.id);

    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = arrayMove(featuredAgents, oldIndex, newIndex);
    const updates = reordered.map((agent, idx) => ({
      id: agent.id,
      feature_priority: idx + 1,
    }));

    reorderFeaturedMutation.mutate(updates);
  };

  // Handle drag end for solutions showcase
  const handleSolutionsDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const solutionsAgents = agents
      .filter(a => a.is_solutions_showcase)
      .sort((a, b) => (a.solutions_priority || 99) - (b.solutions_priority || 99));

    const oldIndex = solutionsAgents.findIndex(a => a.id === active.id);
    const newIndex = solutionsAgents.findIndex(a => a.id === over.id);

    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = arrayMove(solutionsAgents, oldIndex, newIndex);
    const updates = reordered.map((agent, idx) => ({
      id: agent.id,
      solutions_priority: idx + 1,
    }));

    reorderSolutionsMutation.mutate(updates);
  };

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("agents")
        .delete()
        .eq("id", id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["agents"] });
      toast({
        title: "Agent Deleted",
        description: "Agent has been deleted successfully.",
      });
      setDeleteDialogOpen(false);
      setAgentToDelete(null);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete agent.",
        variant: "destructive",
      });
    },
  });

  const handleDeleteClick = (id: string) => {
    setAgentToDelete(id);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (agentToDelete) {
      deleteMutation.mutate(agentToDelete);
    }
  };

  // Batch generate voice previews with progress loop
  const runBatchGeneration = async () => {
    setBatchProgress({
      current: 0,
      total: 0,
      generated: 0,
      cached: 0,
      errors: 0,
      rateLimited: 0,
      isRunning: true,
    });

    let offset = 0;
    const limit = 10;
    let done = false;
    let totalGenerated = 0;
    let totalCached = 0;
    let totalErrors = 0;
    let totalRateLimited = 0;

    try {
      while (!done) {
        const { data, error } = await supabase.functions.invoke('batch-generate-voice-previews', {
          body: { offset, limit }
        });

        if (error) throw error;

        const { summary, pagination } = data;
        
        totalGenerated += summary.generated || 0;
        totalCached += summary.alreadyCached || 0;
        totalErrors += summary.errors || 0;
        totalRateLimited += summary.rateLimited || 0;

        setBatchProgress({
          current: pagination.nextOffset || pagination.totalAgents,
          total: pagination.totalAgents,
          generated: totalGenerated,
          cached: totalCached,
          errors: totalErrors,
          rateLimited: totalRateLimited,
          isRunning: true,
        });

        done = pagination.done;
        offset = pagination.nextOffset || offset + limit;

        // If rate limited, wait a bit before continuing
        if (summary.rateLimited > 0) {
          await new Promise(resolve => setTimeout(resolve, 3000));
        }
      }

      toast({
        title: "Voice Preview Generation Complete",
        description: `Generated: ${totalGenerated}, Cached: ${totalCached}, Errors: ${totalErrors}`,
      });

      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: ["solutions-agents-with-voice-urls"] });
    } catch (err) {
      toast({
        title: "Generation Failed",
        description: err instanceof Error ? err.message : "Failed to generate voice previews",
        variant: "destructive",
      });
    } finally {
      setBatchProgress(prev => ({ ...prev, isRunning: false }));
    }
  };

  // Count per bucket for tab badges
  const bucketCounts = agents.reduce<Record<AgentBucket, number>>((acc, agent) => {
    const bucket = (agent.agent_type as AgentBucket) || 'archived';
    acc[bucket] = (acc[bucket] || 0) + 1;
    return acc;
  }, { demo_selling: 0, showcase: 0, user: 0, prospect: 0, template: 0, archived: 0 });

  // Filter: (1) by current bucket, (2) by search query
  const filteredAgents = agents.filter(agent => {
    if (agent.agent_type !== currentBucket) return false;
    const query = searchQuery.toLowerCase();
    if (!query) return true;
    return agent.name.toLowerCase().includes(query) ||
           agent.role.toLowerCase().includes(query);
  });

  if (isLoading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <p className="text-muted-foreground">Loading agents...</p>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 md:mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold mb-1 md:mb-2">AI Agents</h1>
          <p className="text-sm md:text-base text-muted-foreground">Manage your AI agents and their configurations</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <Button 
            variant="outline"
            className="w-full sm:w-auto border-[#00BFFF]/30 hover:border-[#00BFFF] hover:bg-[#00BFFF]/10"
            onClick={runBatchGeneration}
            disabled={batchProgress.isRunning}
          >
            {batchProgress.isRunning ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Volume2 className="mr-2 h-4 w-4" />
            )}
            {batchProgress.isRunning ? "Generating..." : "Generate Voice Previews"}
          </Button>
          <Link to="/admin/agents/new">
            <Button className="w-full sm:w-auto bg-gradient-to-r from-[#00BFFF] to-[#0099FF] hover:from-[#00DDFF] hover:to-[#00BFFF] text-white border-0 shadow-lg shadow-[#00BFFF]/30">
              <Plus className="mr-2 h-4 w-4" />
              Create Agent
            </Button>
          </Link>
        </div>
      </div>

      {/* Bucket tabs — keeps admin list organized by agent lifecycle stage */}
      <div className="mb-6 border-b border-border">
        <div className="flex flex-wrap gap-1">
          {(Object.keys(BUCKET_CONFIG) as AgentBucket[]).map((bucket) => {
            const config = BUCKET_CONFIG[bucket];
            const Icon = config.icon;
            const count = bucketCounts[bucket];
            const isActive = currentBucket === bucket;
            return (
              <button
                key={bucket}
                onClick={() => setCurrentBucket(bucket)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-t-lg text-sm font-medium transition-all border-b-2 -mb-px ${
                  isActive
                    ? 'border-[#00BFFF] text-foreground bg-[#00BFFF]/5'
                    : 'border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/50'
                }`}
                title={config.description}
              >
                <Icon className="w-4 h-4" />
                <span>{config.label}</span>
                <Badge
                  variant="secondary"
                  className={`text-xs px-1.5 py-0 h-5 min-w-[20px] ${
                    isActive ? 'bg-[#00BFFF]/20 text-[#00BFFF]' : ''
                  }`}
                >
                  {count}
                </Badge>
              </button>
            );
          })}
        </div>
        <p className="text-xs text-muted-foreground mt-2 mb-1">
          {BUCKET_CONFIG[currentBucket].description}
        </p>
      </div>

      {/* Featured Agents Control - only shown on Sales Floor tab */}
      {currentBucket === 'demo_selling' && featuredCount > 0 && (
        <Card className="mb-6 p-4 bg-gradient-to-r from-amber-500/10 to-orange-500/10 border-amber-500/30">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-full bg-amber-500/20 flex items-center justify-center">
              <Star className="w-4 h-4 text-amber-500" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-foreground">Featured Agents Control</h3>
              <p className="text-xs text-muted-foreground">
                Drag to reorder. Top 6 appear on the homepage carousel.
              </p>
            </div>
            {reorderFeaturedMutation.isPending && (
              <Loader2 className="w-4 h-4 animate-spin text-amber-500" />
            )}
          </div>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleFeaturedDragEnd}
          >
            <SortableContext
              items={agents
                .filter(a => a.is_featured)
                .sort((a, b) => (a.feature_priority || 99) - (b.feature_priority || 99))
                .map(a => a.id)}
              strategy={horizontalListSortingStrategy}
            >
              <div className="flex flex-wrap gap-2">
                {agents
                  .filter(a => a.is_featured)
                  .sort((a, b) => (a.feature_priority || 99) - (b.feature_priority || 99))
                  .map((agent, idx) => (
                    <SortableAgentChip
                      key={agent.id}
                      id={agent.id}
                      name={agent.name}
                      priority={agent.feature_priority}
                      primaryColor={agent.primary_color || undefined}
                      isInTopSlots={idx < 6}
                      variant="featured"
                    />
                  ))}
              </div>
            </SortableContext>
          </DndContext>
          <p className="text-xs text-muted-foreground mt-2">
            {featuredCount} featured • {Math.min(featuredCount, 6)} in carousel
          </p>
        </Card>
      )}

      {/* Solutions Showcase Control - only shown on Showcase tab */}
      {currentBucket === 'showcase' && solutionsShowcaseCount > 0 && (
        <Card className="mb-6 p-4 bg-gradient-to-r from-sky-500/10 to-cyan-500/10 border-sky-500/30">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-full bg-sky-500/20 flex items-center justify-center">
              <span className="text-sky-500 text-lg">◆</span>
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-foreground">Solutions Showcase Control</h3>
              <p className="text-xs text-muted-foreground">
                Drag to reorder. Top 6 appear in the solutions showcase carousel.
              </p>
            </div>
            {reorderSolutionsMutation.isPending && (
              <Loader2 className="w-4 h-4 animate-spin text-sky-500" />
            )}
          </div>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleSolutionsDragEnd}
          >
            <SortableContext
              items={agents
                .filter(a => a.is_solutions_showcase)
                .sort((a, b) => (a.solutions_priority || 99) - (b.solutions_priority || 99))
                .map(a => a.id)}
              strategy={horizontalListSortingStrategy}
            >
              <div className="flex flex-wrap gap-2">
                {agents
                  .filter(a => a.is_solutions_showcase)
                  .sort((a, b) => (a.solutions_priority || 99) - (b.solutions_priority || 99))
                  .map((agent, idx) => (
                    <SortableAgentChip
                      key={agent.id}
                      id={agent.id}
                      name={agent.name}
                      priority={agent.solutions_priority}
                      primaryColor={agent.primary_color || undefined}
                      isInTopSlots={idx < 6}
                      variant="solutions"
                    />
                  ))}
              </div>
            </SortableContext>
          </DndContext>
          <p className="text-xs text-muted-foreground mt-2">
            {solutionsShowcaseCount} in solutions • {Math.min(solutionsShowcaseCount, 6)} in showcase carousel
          </p>
        </Card>
      )}

      {/* Batch Progress Indicator */}
      {batchProgress.isRunning && (
        <Card className="mb-6 p-4 bg-primary/5 border-primary/20">
          <div className="flex items-center gap-4 mb-3">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
            <span className="font-medium">Generating voice previews...</span>
            <span className="text-sm text-muted-foreground">
              {batchProgress.current} / {batchProgress.total} agents
            </span>
          </div>
          <Progress 
            value={batchProgress.total > 0 ? (batchProgress.current / batchProgress.total) * 100 : 0} 
            className="h-2 mb-3"
          />
          <div className="flex flex-wrap gap-4 text-sm">
            <div className="flex items-center gap-1.5">
              <CheckCircle className="h-4 w-4 text-emerald-500" />
              <span>Generated: {batchProgress.generated}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-blue-500" />
              <span>Cached: {batchProgress.cached}</span>
            </div>
            {batchProgress.errors > 0 && (
              <div className="flex items-center gap-1.5">
                <XCircle className="h-4 w-4 text-red-500" />
                <span>Errors: {batchProgress.errors}</span>
              </div>
            )}
            {batchProgress.rateLimited > 0 && (
              <div className="flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-amber-500" />
                <span>Rate limited: {batchProgress.rateLimited}</span>
              </div>
            )}
          </div>
        </Card>
      )}

      <div className="mb-4 md:mb-6">
        <div className="relative w-full md:max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name or role..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 glass-card"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
        {filteredAgents.length === 0 ? (
          <p className="text-muted-foreground col-span-full text-center py-8">
            {searchQuery ? "No agents match your search." : "No agents found. Create your first agent to get started!"}
          </p>
        ) : (
          filteredAgents.map((agent) => (
            <Card key={agent.id} className="glass-card p-4 md:p-6 hover:shadow-lg transition-all">
                <div className="flex items-start justify-between mb-3 md:mb-4 gap-3">
                <div className="relative flex-shrink-0">
                  <Avatar className="h-12 w-12 md:h-16 md:w-16 border-2" style={{ borderColor: agent.primary_color || "#8B5CF6" }}>
                    <AvatarImage src={agent.avatar_url || ""} alt={agent.name} />
                    <AvatarFallback>{agent.name[0]}</AvatarFallback>
                  </Avatar>
                  {agent.is_featured && (
                    <Badge variant="featured" className="absolute -top-2 -right-2">
                      Featured
                    </Badge>
                  )}
                  {agent.is_solutions_showcase && (
                    <Badge className="absolute -top-2 -left-2 bg-sky-500/90 text-white text-[10px] px-1.5">
                      Solutions
                    </Badge>
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  {/* Active toggle */}
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={agent.is_active || false}
                      onCheckedChange={() => toggleAgentStatus(agent.id, agent.is_active || false)}
                    />
                    <Badge variant={agent.is_active ? "success" : "secondary"} className="gap-1">
                      <Power className="h-3 w-3" />
                      {agent.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  {/* Featured toggle (for main conversion agents) */}
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={agent.is_featured || false}
                      onCheckedChange={() => toggleFeaturedStatus(agent.id, agent.is_featured || false, agent.feature_priority)}
                    />
                    <span className="text-xs text-muted-foreground">Featured</span>
                  </div>
                  {agent.is_featured && (
                    <Input
                      type="number"
                      min="1"
                      max="10"
                      value={agent.feature_priority || 5}
                      onChange={(e) => updatePriority(agent.id, parseInt(e.target.value))}
                      className="w-20 h-8 text-xs"
                      placeholder="Priority"
                    />
                  )}
                  {/* Solutions Showcase toggle (for demo/solutions agents) */}
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={agent.is_solutions_showcase || false}
                      onCheckedChange={() => toggleSolutionsShowcase(agent.id, agent.is_solutions_showcase || false, agent.solutions_priority)}
                    />
                    <span className="text-xs text-sky-600 dark:text-sky-400">Solutions ◆</span>
                  </div>
                  {agent.is_solutions_showcase && (
                    <Input
                      type="number"
                      min="1"
                      max="6"
                      value={agent.solutions_priority || 5}
                      onChange={(e) => updateSolutionsPriority(agent.id, parseInt(e.target.value))}
                      className="w-20 h-8 text-xs border-sky-500/30"
                      placeholder="1-6"
                    />
                  )}
                </div>
              </div>

              <h3 className="text-lg md:text-xl font-semibold mb-1 truncate">{agent.name}</h3>
              <p className="text-xs md:text-sm text-muted-foreground mb-2 md:mb-3 truncate">{agent.role}</p>
              <p className="text-xs md:text-sm mb-3 md:mb-4 line-clamp-2">{agent.description || "No description provided"}</p>

              <div className="flex gap-2">
                <Link to={`/admin/agents/${agent.id}`} className="flex-1">
                  <Button variant="outline" className="w-full border-primary/30 hover:border-primary hover:bg-primary/10 hover:text-primary">
                    <Edit className="mr-2 h-4 w-4" />
                    Edit
                  </Button>
                </Link>
                <Button 
                  variant="outline" 
                  size="icon"
                  className="border-destructive/30 hover:bg-destructive hover:text-destructive-foreground hover:border-destructive transition-colors"
                  onClick={() => handleDeleteClick(agent.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </Card>
          ))
        )}
      </div>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the agent
              and remove all associated data from our servers.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDeleteConfirm}
              className="bg-destructive hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AgentList;
