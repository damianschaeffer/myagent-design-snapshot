import { useState, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import {
  ArrowLeft, Plus, Loader2, GripVertical, MessageSquare, Mail,
  Phone, CheckSquare, Pencil, Trash2, ChevronDown, ChevronUp,
} from "lucide-react";
import { toast } from "sonner";

interface StepRow {
  id: string;
  step_number: number;
  channel: string;
  label: string | null;
  goal: string | null;
  track: string | null;
  delay_days: number | null;
  delay_hours: number | null;
  subject: string | null;
  body_template: string;
  is_active: boolean | null;
  reply_branch_step: number | null;
  metadata: Record<string, unknown> | null;
}

const CHANNELS = [
  { value: "sms", label: "SMS", icon: MessageSquare, color: "text-green-500" },
  { value: "email", label: "Email", icon: Mail, color: "text-blue-500" },
  { value: "voice", label: "Voice", icon: Phone, color: "text-purple-500" },
  { value: "task", label: "Task", icon: CheckSquare, color: "text-amber-500" },
];

const TRACKS = [
  { value: "value", label: "Value", color: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" },
  { value: "trust", label: "Trust", color: "bg-blue-500/10 text-blue-600 border-blue-500/20" },
  { value: "education", label: "Education", color: "bg-violet-500/10 text-violet-600 border-violet-500/20" },
  { value: "celebration", label: "Celebration", color: "bg-amber-500/10 text-amber-600 border-amber-500/20" },
  { value: "activation", label: "Activation", color: "bg-rose-500/10 text-rose-600 border-rose-500/20" },
];

const TEMPLATE_VARS = ["{{contact_name}}", "{{agent_name}}", "{{business_name}}", "{{identity_reference}}"];

const emptyStep: Omit<StepRow, "id" | "step_number"> = {
  channel: "sms",
  label: "",
  goal: "",
  track: "value",
  delay_days: 0,
  delay_hours: 0,
  subject: "",
  body_template: "",
  is_active: true,
  reply_branch_step: null,
  metadata: null,
};

export default function ComposerDetail() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [editingStep, setEditingStep] = useState<StepRow | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [expandedDay, setExpandedDay] = useState<number | null>(null);

  const { data: sequence } = useQuery({
    queryKey: ["sequence", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sequences")
        .select("*")
        .eq("id", id!)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  const { data: steps, isLoading } = useQuery({
    queryKey: ["sequence_steps", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sequence_steps")
        .select("*")
        .eq("sequence_id", id!)
        .order("step_number", { ascending: true });
      if (error) throw error;
      return data as StepRow[];
    },
    enabled: !!id,
  });

  const saveMutation = useMutation({
    mutationFn: async (step: StepRow) => {
      const payload = {
        sequence_id: id!,
        step_number: step.step_number,
        channel: step.channel,
        label: step.label || null,
        goal: step.goal || null,
        track: step.track || "value",
        delay_days: step.delay_days ?? 0,
        delay_hours: step.delay_hours ?? 0,
        subject: step.subject || null,
        body_template: step.body_template,
        is_active: step.is_active ?? true,
        reply_branch_step: step.reply_branch_step,
        metadata: step.metadata,
      };

      if (isNew) {
        const { error } = await supabase.from("sequence_steps").insert(payload);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("sequence_steps")
          .update(payload)
          .eq("id", step.id);
        if (error) throw error;
      }
      // Update total_steps on sequences
      const { count } = await supabase
        .from("sequence_steps")
        .select("*", { count: "exact", head: true })
        .eq("sequence_id", id!);
      await supabase.from("sequences").update({ total_steps: count || 0 }).eq("id", id!);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sequence_steps", id] });
      queryClient.invalidateQueries({ queryKey: ["sequence", id] });
      queryClient.invalidateQueries({ queryKey: ["sequences"] });
      setEditingStep(null);
      toast.success(isNew ? "Step added" : "Step updated");
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (stepId: string) => {
      const { error } = await supabase.from("sequence_steps").delete().eq("id", stepId);
      if (error) throw error;
      // Renumber remaining steps
      const { data: remaining } = await supabase
        .from("sequence_steps")
        .select("id")
        .eq("sequence_id", id!)
        .order("step_number");
      if (remaining) {
        for (let i = 0; i < remaining.length; i++) {
          await supabase.from("sequence_steps").update({ step_number: i + 1 }).eq("id", remaining[i].id);
        }
      }
      const { count } = await supabase
        .from("sequence_steps")
        .select("*", { count: "exact", head: true })
        .eq("sequence_id", id!);
      await supabase.from("sequences").update({ total_steps: count || 0 }).eq("id", id!);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sequence_steps", id] });
      queryClient.invalidateQueries({ queryKey: ["sequence", id] });
      toast.success("Step deleted");
    },
    onError: (e) => toast.error(e.message),
  });

  const toggleActiveMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("sequences")
        .update({ is_active: !sequence?.is_active })
        .eq("id", id!);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sequence", id] });
      queryClient.invalidateQueries({ queryKey: ["sequences"] });
      toast.success(sequence?.is_active ? "Sequence deactivated" : "Sequence activated");
    },
  });

  const handleAddStep = () => {
    const nextNumber = (steps?.length || 0) + 1;
    const lastStep = steps?.[steps.length - 1];
    const nextDay = lastStep ? (lastStep.delay_days ?? 0) + 1 : 0;
    setIsNew(true);
    setEditingStep({
      ...emptyStep,
      id: "",
      step_number: nextNumber,
      delay_days: nextDay,
    } as StepRow);
  };

  const handleEditStep = (step: StepRow) => {
    setIsNew(false);
    setEditingStep({ ...step });
  };

  const channelInfo = (ch: string) => CHANNELS.find((c) => c.value === ch) || CHANNELS[0];
  const trackInfo = (t: string) => TRACKS.find((tr) => tr.value === t) || TRACKS[0];

  // Group steps by day
  const stepsByDay = (steps || []).reduce<Record<number, StepRow[]>>((acc, step) => {
    const day = step.delay_days ?? 0;
    if (!acc[day]) acc[day] = [];
    acc[day].push(step);
    return acc;
  }, {});
  const sortedDays = Object.keys(stepsByDay).map(Number).sort((a, b) => a - b);

  // Compute day range for header
  const maxDay = sortedDays.length > 0 ? sortedDays[sortedDays.length - 1] : 0;

  return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link to="/admin/composer">
          <Button variant="ghost" size="icon"><ArrowLeft className="h-5 w-5" /></Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{sequence?.name || "Loading..."}</h1>
          <p className="text-sm text-muted-foreground">
            {steps?.length || 0} steps · Day 0–{maxDay}
            {sequence?.is_active && (
              <Badge variant="default" className="ml-2 text-xs">Active</Badge>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 mr-2">
            <span className="text-xs text-muted-foreground">Active</span>
            <Switch
              checked={sequence?.is_active ?? false}
              onCheckedChange={() => toggleActiveMutation.mutate()}
            />
          </div>
          <Button onClick={handleAddStep} className="gap-2">
            <Plus className="h-4 w-4" /> Add Step
          </Button>
        </div>
      </div>

      {/* Timeline */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : !steps?.length ? (
        <div className="text-center py-20 text-muted-foreground">
          <p className="text-lg font-medium">No steps yet</p>
          <p className="text-sm mt-1">Add your first communication touchpoint.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {sortedDays.map((day) => (
            <div key={day} className="relative">
              {/* Day label */}
              <div className="flex items-center gap-3 mb-2">
                <span className="text-sm font-semibold text-muted-foreground w-14 text-right shrink-0">
                  Day {day}
                </span>
                <div className="h-px flex-1 bg-border" />
              </div>

              {/* Steps for this day */}
              <div className="ml-[4.5rem] space-y-2">
                {stepsByDay[day].map((step) => {
                  const ch = channelInfo(step.channel);
                  const tr = trackInfo(step.track || "value");
                  const Icon = ch.icon;
                  return (
                    <div
                      key={step.id}
                      className="group relative flex items-start gap-3 rounded-xl border border-border/60 bg-card p-4 hover:border-primary/30 transition-all cursor-pointer"
                      onClick={() => handleEditStep(step)}
                    >
                      {/* Timeline connector */}
                      <div className="absolute -left-[2.25rem] top-5 w-5 h-px bg-primary/30" />
                      <div className="absolute -left-[2.75rem] top-[1.1rem] w-2.5 h-2.5 rounded-full bg-primary/60 border-2 border-background" />

                      <div className={`mt-0.5 p-1.5 rounded-lg bg-muted/50 ${ch.color}`}>
                        <Icon className="h-4 w-4" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-sm">
                            {step.label || `Step #${step.step_number}`}
                          </span>
                          <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${tr.color}`}>
                            {tr.label}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                          {step.body_template.substring(0, 120)}
                          {step.body_template.length > 120 ? "..." : ""}
                        </p>
                        {step.goal && (
                          <p className="text-[11px] text-primary/70 mt-1 italic">
                            Goal: {step.goal}
                          </p>
                        )}
                        <div className="flex items-center gap-3 mt-1.5 text-[11px] text-muted-foreground">
                          <span>{ch.label.toLowerCase()} · #{step.step_number}</span>
                          {(step.delay_hours ?? 0) > 0 && (
                            <span>+{step.delay_hours}h delay</span>
                          )}
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={(e) => { e.stopPropagation(); handleEditStep(step); }}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive hover:text-destructive"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (confirm("Delete this step?")) deleteMutation.mutate(step.id);
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit/Create Step Dialog */}
      <Dialog open={!!editingStep} onOpenChange={(open) => !open && setEditingStep(null)}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {isNew ? "Add Step" : `Edit Step: ${editingStep?.label || `#${editingStep?.step_number}`}`}
            </DialogTitle>
          </DialogHeader>
          {editingStep && (
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">Label</label>
                <Input
                  value={editingStep.label || ""}
                  onChange={(e) => setEditingStep({ ...editingStep, label: e.target.value })}
                  placeholder="Damian Handoff"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium">Channel</label>
                  <Select
                    value={editingStep.channel}
                    onValueChange={(v) => setEditingStep({ ...editingStep, channel: v })}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CHANNELS.map((ch) => (
                        <SelectItem key={ch.value} value={ch.value}>
                          <span className="flex items-center gap-2">
                            <ch.icon className={`h-3.5 w-3.5 ${ch.color}`} />
                            {ch.label}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium">Track</label>
                  <Select
                    value={editingStep.track || "value"}
                    onValueChange={(v) => setEditingStep({ ...editingStep, track: v })}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {TRACKS.map((t) => (
                        <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium">Day</label>
                  <Input
                    type="number"
                    min={0}
                    value={editingStep.delay_days ?? 0}
                    onChange={(e) => setEditingStep({ ...editingStep, delay_days: parseInt(e.target.value) || 0 })}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Delay Hours</label>
                  <Input
                    type="number"
                    min={0}
                    value={editingStep.delay_hours ?? 0}
                    onChange={(e) => setEditingStep({ ...editingStep, delay_hours: parseInt(e.target.value) || 0 })}
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium">Goal</label>
                <Input
                  value={editingStep.goal || ""}
                  onChange={(e) => setEditingStep({ ...editingStep, goal: e.target.value })}
                  placeholder="Build trust and establish first contact..."
                />
              </div>

              {editingStep.channel === "email" && (
                <div>
                  <label className="text-sm font-medium">Subject</label>
                  <Input
                    value={editingStep.subject || ""}
                    onChange={(e) => setEditingStep({ ...editingStep, subject: e.target.value })}
                    placeholder="Welcome to MyAgent!"
                  />
                </div>
              )}

              <div>
                <label className="text-sm font-medium">Message Template</label>
                <Textarea
                  value={editingStep.body_template}
                  onChange={(e) => setEditingStep({ ...editingStep, body_template: e.target.value })}
                  placeholder="Hey {{contact_name}}, it's Damian from MyAgent..."
                  rows={6}
                />
                <div className="flex gap-1.5 mt-2 flex-wrap">
                  {TEMPLATE_VARS.map((v) => (
                    <button
                      key={v}
                      type="button"
                      className="text-[11px] px-2 py-0.5 rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                      onClick={() =>
                        setEditingStep({
                          ...editingStep,
                          body_template: editingStep.body_template + " " + v,
                        })
                      }
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-sm font-medium">Reply Branch Step</label>
                <Input
                  type="number"
                  min={0}
                  value={editingStep.reply_branch_step ?? ""}
                  onChange={(e) =>
                    setEditingStep({
                      ...editingStep,
                      reply_branch_step: e.target.value ? parseInt(e.target.value) : null,
                    })
                  }
                  placeholder="Step # to jump to if user replies"
                />
                <p className="text-[11px] text-muted-foreground mt-1">
                  If set, a user reply will skip ahead to this step number
                </p>
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setEditingStep(null)}>Cancel</Button>
            <Button
              onClick={() => editingStep && saveMutation.mutate(editingStep)}
              disabled={!editingStep?.body_template.trim() || saveMutation.isPending}
            >
              {saveMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              {isNew ? "Add Step" : "Save Step"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
