import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Plus, DollarSign, GripVertical, MoreHorizontal, X } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

const STAGES = [
  { key: "new", label: "New", color: "bg-blue-500/20 border-blue-500/30 text-blue-400" },
  { key: "qualified", label: "Qualified", color: "bg-cyan-500/20 border-cyan-500/30 text-cyan-400" },
  { key: "proposal", label: "Proposal", color: "bg-yellow-500/20 border-yellow-500/30 text-yellow-400" },
  { key: "negotiation", label: "Negotiation", color: "bg-orange-500/20 border-orange-500/30 text-orange-400" },
  { key: "won", label: "Won", color: "bg-green-500/20 border-green-500/30 text-green-400" },
  { key: "lost", label: "Lost", color: "bg-red-500/20 border-red-500/30 text-red-400" },
];

export default function CRMDeals() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [addOpen, setAddOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"kanban" | "list">("kanban");

  const { data: deals = [], isLoading } = useQuery({
    queryKey: ["crm-deals"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("deals")
        .select("*, leads(first_name, last_name, business_name, email, phone)")
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    refetchInterval: 30000,
  });

  const { data: leadsForSelect = [] } = useQuery({
    queryKey: ["crm-leads-select"],
    queryFn: async () => {
      const { data } = await supabase.from("leads").select("id, first_name, last_name, business_name").order("created_at", { ascending: false }).limit(100);
      return data || [];
    },
  });

  const updateStageMutation = useMutation({
    mutationFn: async ({ id, stage }: { id: string; stage: string }) => {
      const update: any = { stage, updated_at: new Date().toISOString() };
      if (stage === "won") update.closed_at = new Date().toISOString();
      if (stage === "lost") update.closed_at = new Date().toISOString();
      const { error } = await supabase.from("deals").update(update).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["crm-deals"] });
      toast({ title: "Deal updated" });
    },
  });

  const addDealMutation = useMutation({
    mutationFn: async (form: any) => {
      const { error } = await supabase.from("deals").insert(form);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["crm-deals"] });
      setAddOpen(false);
      toast({ title: "Deal created" });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteDealMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("deals").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["crm-deals"] });
      toast({ title: "Deal deleted" });
    },
  });

  const handleAddDeal = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    addDealMutation.mutate({
      title: fd.get("title") as string,
      value: parseFloat(fd.get("value") as string) || null,
      stage: fd.get("stage") as string || "new",
      lead_id: fd.get("lead_id") as string || null,
      notes: fd.get("notes") as string || null,
      pipeline: "default",
    });
  };

  const dealsByStage = STAGES.map((s) => ({
    ...s,
    deals: deals.filter((d: any) => d.stage === s.key),
    total: deals.filter((d: any) => d.stage === s.key).reduce((sum: number, d: any) => sum + (d.value || 0), 0),
  }));

  return (
    <div className="p-4 md:p-6 space-y-4 max-w-[1400px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Deal Pipeline</h1>
          <p className="text-sm text-muted-foreground">
            {deals.length} deals • ${deals.reduce((s: number, d: any) => s + (d.value || 0), 0).toLocaleString()} total value
          </p>
        </div>
        <div className="flex gap-2">
          <div className="flex border border-border rounded-lg overflow-hidden">
            <button
              onClick={() => setViewMode("kanban")}
              className={`px-3 py-1.5 text-xs ${viewMode === "kanban" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted/50"}`}
            >
              Kanban
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`px-3 py-1.5 text-xs ${viewMode === "list" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted/50"}`}
            >
              List
            </button>
          </div>
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-1"><Plus className="h-4 w-4" /> Add Deal</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Create New Deal</DialogTitle></DialogHeader>
              <form onSubmit={handleAddDeal} className="space-y-3">
                <div><Label>Deal Title*</Label><Input name="title" required placeholder="e.g. Website Redesign" /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Value ($)</Label><Input name="value" type="number" step="0.01" placeholder="5000" /></div>
                  <div>
                    <Label>Stage</Label>
                    <Select name="stage" defaultValue="new">
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {STAGES.map(s => <SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <Label>Linked Lead</Label>
                  <Select name="lead_id">
                    <SelectTrigger><SelectValue placeholder="Select lead..." /></SelectTrigger>
                    <SelectContent>
                      {leadsForSelect.map((l: any) => (
                        <SelectItem key={l.id} value={l.id}>{l.first_name} {l.last_name} — {l.business_name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div><Label>Notes</Label><Textarea name="notes" rows={2} /></div>
                <Button type="submit" className="w-full" disabled={addDealMutation.isPending}>
                  {addDealMutation.isPending ? "Creating..." : "Create Deal"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Kanban View */}
      {viewMode === "kanban" && (
        <div className="flex gap-3 overflow-x-auto pb-4 -mx-4 px-4">
          {dealsByStage.map((stage) => (
            <div key={stage.key} className="min-w-[280px] max-w-[320px] flex-shrink-0">
              <div className={`rounded-t-lg px-3 py-2 border ${stage.color} flex items-center justify-between`}>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">{stage.label}</span>
                  <Badge variant="outline" className="text-[10px] h-5">{stage.deals.length}</Badge>
                </div>
                <span className="text-xs font-medium">${stage.total.toLocaleString()}</span>
              </div>
              <div className="bg-muted/20 border border-t-0 border-border/30 rounded-b-lg p-2 space-y-2 min-h-[200px]">
                {stage.deals.length === 0 && (
                  <p className="text-xs text-muted-foreground text-center py-8">No deals</p>
                )}
                {stage.deals.map((deal: any) => (
                  <Card key={deal.id} className="p-3 border-border/30 hover:border-primary/30 transition-colors cursor-pointer group">
                    <div className="flex items-start justify-between mb-2">
                      <p className="text-sm font-medium leading-tight">{deal.title}</p>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100">
                            <MoreHorizontal className="h-3 w-3" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {STAGES.filter(s => s.key !== deal.stage).map(s => (
                            <DropdownMenuItem key={s.key} onClick={() => updateStageMutation.mutate({ id: deal.id, stage: s.key })}>
                              Move to {s.label}
                            </DropdownMenuItem>
                          ))}
                          <DropdownMenuItem className="text-destructive" onClick={() => deleteDealMutation.mutate(deal.id)}>
                            <X className="h-3 w-3 mr-2" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    {deal.leads && (
                      <p className="text-xs text-muted-foreground mb-1">
                        {deal.leads.first_name} {deal.leads.last_name} • {deal.leads.business_name}
                      </p>
                    )}
                    <div className="flex items-center justify-between">
                      {deal.value ? (
                        <span className="text-sm font-semibold text-green-400 flex items-center gap-1">
                          <DollarSign className="h-3 w-3" />{deal.value.toLocaleString()}
                        </span>
                      ) : <span className="text-xs text-muted-foreground">No value</span>}
                      <span className="text-[10px] text-muted-foreground">
                        {format(new Date(deal.updated_at), "MMM d")}
                      </span>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* List View */}
      {viewMode === "list" && (
        <Card className="border-border/50 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/50 bg-muted/30">
                  <th className="text-left p-3">Deal</th>
                  <th className="text-left p-3 hidden md:table-cell">Contact</th>
                  <th className="text-left p-3">Stage</th>
                  <th className="text-right p-3">Value</th>
                  <th className="text-left p-3 hidden sm:table-cell">Updated</th>
                  <th className="p-3 w-10"></th>
                </tr>
              </thead>
              <tbody>
                {deals.length === 0 && (
                  <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">No deals yet.</td></tr>
                )}
                {deals.map((deal: any) => (
                  <tr key={deal.id} className="border-b border-border/30 hover:bg-muted/20 transition-colors">
                    <td className="p-3 font-medium">{deal.title}</td>
                    <td className="p-3 hidden md:table-cell text-muted-foreground text-xs">
                      {deal.leads ? `${deal.leads.first_name} ${deal.leads.last_name}` : "—"}
                    </td>
                    <td className="p-3">
                      <Select value={deal.stage} onValueChange={(v) => updateStageMutation.mutate({ id: deal.id, stage: v })}>
                        <SelectTrigger className="h-7 text-xs w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {STAGES.map(s => <SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="p-3 text-right font-medium">
                      {deal.value ? `$${deal.value.toLocaleString()}` : "—"}
                    </td>
                    <td className="p-3 hidden sm:table-cell text-xs text-muted-foreground">
                      {format(new Date(deal.updated_at), "MMM d, yy")}
                    </td>
                    <td className="p-3">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => deleteDealMutation.mutate(deal.id)}>
                        <X className="h-3 w-3" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
