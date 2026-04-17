import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Plus, ArrowRight, Loader2, Phone, Activity, FlaskConical, Star,
} from "lucide-react";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";

const STATUS_STYLES: Record<string, string> = {
  active: "bg-green-500/10 text-green-400 border-green-500/20",
  testing: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
  rejected: "bg-red-500/10 text-red-400 border-red-500/20",
  draft: "bg-slate-500/10 text-slate-400 border-slate-500/20",
  archived: "bg-slate-500/10 text-slate-400 border-slate-500/20",
};

export default function CallComposer() {
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [newPrompt, setNewPrompt] = useState("");

  const { data: allTemplates = [], isLoading } = useQuery({
    queryKey: ["call-templates"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("call_templates")
        .select("*")
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    refetchInterval: 30000,
  });

  // Deduplicate by slug — show active version first, fall back to latest
  const templates = Object.values(
    allTemplates.reduce((acc: Record<string, any>, tpl: any) => {
      if (!acc[tpl.slug]) {
        acc[tpl.slug] = tpl;
      } else if (tpl.status === "active" && acc[tpl.slug].status !== "active") {
        acc[tpl.slug] = tpl;
      }
      return acc;
    }, {} as Record<string, any>)
  );

  // Get test run counts per template slug (across all versions)
  const allTemplateIdsBySlug: Record<string, string[]> = {};
  allTemplates.forEach((t: any) => {
    if (!allTemplateIdsBySlug[t.slug]) allTemplateIdsBySlug[t.slug] = [];
    allTemplateIdsBySlug[t.slug].push(t.id);
  });

  const { data: testCounts = {} } = useQuery({
    queryKey: ["call-test-run-counts"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("call_test_runs")
        .select("template_id");
      if (error) throw error;
      // Map template_id → slug to aggregate counts
      const idToSlug: Record<string, string> = {};
      allTemplates.forEach((t: any) => { idToSlug[t.id] = t.slug; });
      const counts: Record<string, number> = {};
      (data || []).forEach((r: any) => {
        const slug = idToSlug[r.template_id];
        if (slug) counts[slug] = (counts[slug] || 0) + 1;
      });
      return counts;
    },
    enabled: allTemplates.length > 0,
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const { error } = await (supabase as any)
        .from("call_templates")
        .insert({
          name: newName,
          slug: newSlug || newName.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
          system_prompt: newPrompt,
          status: "draft",
          version: 1,
          quality_score: null,
          tone_warmth: 0.5,
          tone_humor: 0.3,
          tone_formality: 0.5,
          target_duration_seconds: 180,
        });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["call-templates"] });
      setShowCreate(false);
      setNewName("");
      setNewSlug("");
      setNewPrompt("");
      toast.success("Template created");
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Call Composer</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Design, test, and optimize voice call templates
          </p>
        </div>
        <Button onClick={() => setShowCreate(true)} className="gap-2">
          <Plus className="h-4 w-4" /> Create Template
        </Button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : !templates.length ? (
        <div className="text-center py-20 text-muted-foreground">
          <Phone className="h-10 w-10 mx-auto mb-3 opacity-40" />
          <p className="text-lg font-medium">No call templates yet</p>
          <p className="text-sm mt-1">Create your first voice call template to get started.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {templates.map((tpl: any) => (
            <Link
              key={tpl.id}
              to={`/admin/call-composer/${tpl.slug}`}
              className="group block"
            >
              <Card className="p-5 hover:border-primary/40 hover:shadow-md transition-all border-slate-700/60 bg-slate-900/50">
                <div className="flex items-start justify-between">
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-lg group-hover:text-primary transition-colors">
                        {tpl.name}
                      </h3>
                      <Badge
                        variant="outline"
                        className={`text-xs ${STATUS_STYLES[tpl.status] || STATUS_STYLES.draft}`}
                      >
                        {tpl.status}
                      </Badge>
                      <span className="text-xs text-muted-foreground">v{tpl.version}</span>
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-1">
                      {tpl.system_prompt?.substring(0, 120) || "No system prompt set"}
                    </p>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground pt-1">
                      {tpl.quality_score != null && (
                        <span className="flex items-center gap-1">
                          <Star className="h-3.5 w-3.5 text-yellow-500" />
                          {tpl.quality_score}%
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <FlaskConical className="h-3.5 w-3.5" />
                        {testCounts[tpl.slug] || 0} test runs
                      </span>
                      {tpl.lineage_parent_slug && (
                        <span className="flex items-center gap-1">
                          <Activity className="h-3.5 w-3.5" />
                          from {tpl.lineage_parent_slug}
                        </span>
                      )}
                    </div>
                  </div>
                  <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors mt-1 shrink-0" />
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}

      {/* Create Template Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Call Template</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Name</label>
              <Input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Insurance Qualification Call"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Slug</label>
              <Input
                value={newSlug}
                onChange={(e) => setNewSlug(e.target.value)}
                placeholder="Auto-generated from name"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Leave blank to auto-generate from name
              </p>
            </div>
            <div>
              <label className="text-sm font-medium">System Prompt</label>
              <Textarea
                value={newPrompt}
                onChange={(e) => setNewPrompt(e.target.value)}
                placeholder="You are a friendly insurance agent calling to qualify a lead..."
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button
              onClick={() => createMutation.mutate()}
              disabled={!newName.trim() || createMutation.isPending}
            >
              {createMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
