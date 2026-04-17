import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { AlertTriangle, CheckCircle2, Clock, ChevronDown, ChevronRight, XCircle, MessageSquare } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { formatDistanceToNow } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import EscalationResolveDialog from "@/components/admin/EscalationResolveDialog";

export default function Escalations() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [expandedDrafts, setExpandedDrafts] = useState<Set<string>>(new Set());
  const [resolveTarget, setResolveTarget] = useState<any>(null);

  const { data: escalations = [], isLoading } = useQuery({
    queryKey: ["escalations-page"],
    queryFn: async () => {
      const { data } = await supabase
        .from("escalated_items")
        .select("*, client_profiles(contact_name, business_name)")
        .order("created_at", { ascending: false })
        .limit(50);
      return data || [];
    },
    refetchInterval: 15000,
  });

  // Resolve is now handled by EscalationResolveDialog

  const dismissMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("escalated_items")
        .update({ status: "dismissed" })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["escalations-page"] });
      queryClient.invalidateQueries({ queryKey: ["pending-escalation-count"] });
      toast({ title: "Escalation dismissed" });
    },
  });

  const toggleDraft = (id: string) => {
    setExpandedDrafts((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const pending = escalations.filter((e: any) => e.status === "pending");
  const resolved = escalations.filter((e: any) => e.status === "resolved");
  const dismissed = escalations.filter((e: any) => e.status === "dismissed");

  const getAiDraft = (esc: any): string | null => {
    try {
      const ctx = esc.conversation_context;
      if (typeof ctx === "object" && ctx?.ai_draft_response) return ctx.ai_draft_response;
      if (typeof ctx === "string") {
        const parsed = JSON.parse(ctx);
        return parsed?.ai_draft_response || null;
      }
    } catch {}
    return null;
  };

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Escalations</h1>
          <p className="text-sm text-muted-foreground">Items requiring attention or recently resolved.</p>
        </div>
        {pending.length > 0 && (
          <Badge className="bg-yellow-500/20 text-yellow-600 border-yellow-500/30">
            {pending.length} pending
          </Badge>
        )}
      </div>

      {isLoading && (
        <p className="text-sm text-muted-foreground text-center py-8">Loading escalations…</p>
      )}

      {!isLoading && escalations.length === 0 && (
        <Card className="overflow-hidden border-border/50 shadow-[var(--shadow-card)]">
          <div className="h-1 bg-green-500" />
          <div className="p-8 text-center">
            <CheckCircle2 className="h-8 w-8 text-green-500 mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">No escalations — everything is running smoothly.</p>
          </div>
        </Card>
      )}

      {/* Pending */}
      {pending.length > 0 && (
        <Card className="overflow-hidden border-border/50 shadow-[var(--shadow-card)]">
          <div className="h-1 bg-yellow-500" />
          <div className="p-4">
            <h3 className="font-semibold text-sm flex items-center gap-2 mb-3">
              <AlertTriangle className="h-4 w-4 text-yellow-500" /> Pending ({pending.length})
            </h3>
            <div className="space-y-2">
              {pending.map((esc: any) => {
                const aiDraft = getAiDraft(esc);
                const isExpanded = expandedDrafts.has(esc.id);
                return (
                  <div key={esc.id} className="p-3 rounded-lg bg-yellow-500/5 border border-yellow-500/10">
                    <div className="flex items-start gap-3">
                      <div className="w-2 h-2 rounded-full bg-yellow-500 mt-1.5 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant="outline" className="text-[10px] bg-yellow-500/10 text-yellow-600 border-yellow-500/30">
                            Pending Escalation
                          </Badge>
                        </div>
                        <p className="text-sm font-medium">
                          {esc.client_profiles?.contact_name || esc.client_profiles?.business_name || "Unknown Client"}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {esc.original_message?.substring(0, 100)}{esc.original_message?.length > 100 ? "…" : ""}
                        </p>
                        {esc.escalation_reason && (
                          <p className="text-xs text-yellow-600/80 mt-0.5">Reason: {esc.escalation_reason}</p>
                        )}
                      </div>
                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDistanceToNow(new Date(esc.created_at), { addSuffix: true })}
                        </span>
                        <div className="flex gap-1">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs px-2 text-green-600 border-green-500/30 hover:bg-green-500/10"
                            onClick={() => setResolveTarget(esc)}
                          >
                            <CheckCircle2 className="h-3 w-3 mr-1" /> Resolve
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 text-xs px-2 text-muted-foreground hover:text-destructive"
                            onClick={() => dismissMutation.mutate(esc.id)}
                            disabled={dismissMutation.isPending}
                          >
                            <XCircle className="h-3 w-3 mr-1" /> Dismiss
                          </Button>
                        </div>
                      </div>
                    </div>

                    {/* AI Draft Response */}
                    {aiDraft && (
                      <Collapsible open={isExpanded} onOpenChange={() => toggleDraft(esc.id)}>
                        <CollapsibleTrigger className="flex items-center gap-1 mt-2 text-xs text-primary/70 hover:text-primary cursor-pointer">
                          <MessageSquare className="h-3 w-3" />
                          AI Draft Response
                          {isExpanded ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                        </CollapsibleTrigger>
                        <CollapsibleContent className="mt-2 p-2.5 rounded-md bg-primary/5 border border-primary/10 text-xs text-foreground/80 leading-relaxed">
                          {aiDraft}
                        </CollapsibleContent>
                      </Collapsible>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </Card>
      )}

      {/* Resolved */}
      {resolved.length > 0 && (
        <Card className="overflow-hidden border-border/50 shadow-[var(--shadow-card)]">
          <div className="h-1 bg-green-500" />
          <div className="p-4">
            <h3 className="font-semibold text-sm flex items-center gap-2 mb-3">
              <CheckCircle2 className="h-4 w-4 text-green-500" /> Resolved ({resolved.length})
            </h3>
            <div className="space-y-2">
              {resolved.map((esc: any) => {
                const resolveTime = esc.resolved_at
                  ? formatDistanceToNow(new Date(esc.created_at), { includeSeconds: true })
                  : null;
                return (
                  <div key={esc.id} className="flex items-start gap-3 p-3 rounded-lg hover:bg-muted/30 transition-colors">
                    <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="outline" className="text-[10px] bg-green-500/10 text-green-600 border-green-500/30">
                          Resolved
                        </Badge>
                        {esc.resolved_by && (
                          <span className="text-[10px] text-muted-foreground">by {esc.resolved_by}</span>
                        )}
                      </div>
                      <p className="text-sm font-medium">
                        {esc.client_profiles?.contact_name || esc.client_profiles?.business_name || "Unknown Client"}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {esc.original_message?.substring(0, 100)}{esc.original_message?.length > 100 ? "…" : ""}
                      </p>
                      {esc.resolution && (
                        <p className="text-xs text-green-600/80 mt-0.5">
                          Resolution: {esc.resolution.substring(0, 120)}{esc.resolution.length > 120 ? "…" : ""}
                        </p>
                      )}
                    </div>
                    <span className="text-[10px] text-muted-foreground shrink-0">
                      {resolveTime && `Resolved in ${resolveTime}`}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </Card>
      )}

      {/* Dismissed */}
      {dismissed.length > 0 && (
        <Card className="overflow-hidden border-border/50 shadow-[var(--shadow-card)]">
          <div className="h-1 bg-muted-foreground/30" />
          <div className="p-4">
            <h3 className="font-semibold text-sm flex items-center gap-2 mb-3">
              <XCircle className="h-4 w-4 text-muted-foreground" /> Dismissed ({dismissed.length})
            </h3>
            <div className="space-y-2">
              {dismissed.map((esc: any) => (
                <div key={esc.id} className="flex items-start gap-3 p-3 rounded-lg hover:bg-muted/30 transition-colors opacity-60">
                  <XCircle className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <Badge variant="outline" className="text-[10px] mb-1">Dismissed</Badge>
                    <p className="text-sm font-medium">
                      {esc.client_profiles?.contact_name || esc.client_profiles?.business_name || "Unknown Client"}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {esc.original_message?.substring(0, 100)}{esc.original_message?.length > 100 ? "…" : ""}
                    </p>
                  </div>
                  <span className="text-[10px] text-muted-foreground shrink-0">
                    {formatDistanceToNow(new Date(esc.created_at), { addSuffix: true })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      )}
      {/* Resolve Dialog */}
      {resolveTarget && (
        <EscalationResolveDialog
          open={!!resolveTarget}
          onOpenChange={(open) => !open && setResolveTarget(null)}
          escalation={resolveTarget}
          aiDraft={getAiDraft(resolveTarget)}
        />
      )}
    </div>
  );
}
