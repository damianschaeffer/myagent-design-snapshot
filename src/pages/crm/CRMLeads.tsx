import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Search, Plus, Filter, Download, MoreHorizontal, Mail, Phone,
  ChevronDown, X, ArrowUpDown, UserPlus, ShieldCheck, ShieldX, ShieldQuestion,
  Sparkles, ExternalLink, LayoutTemplate, Send, Loader2, Globe, FileText, RefreshCw,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: typeof ShieldCheck }> = {
  new: { label: "New", color: "bg-blue-500/20 text-blue-400 border-blue-500/30", icon: ShieldQuestion },
  qualified: { label: "Qualified", color: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30", icon: ShieldCheck },
  junk: { label: "Junk", color: "bg-red-500/20 text-red-400 border-red-500/30", icon: ShieldX },
  nurturing: { label: "Nurturing", color: "bg-purple-500/20 text-purple-400 border-purple-500/30", icon: ShieldQuestion },
};

export default function CRMLeads() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("active");
  const [sortField, setSortField] = useState<string>("created_at");
  const [sortAsc, setSortAsc] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<any>(null);

  const { data: leads = [], isLoading } = useQuery({
    queryKey: ["crm-leads", sourceFilter, statusFilter, sortField, sortAsc],
    queryFn: async () => {
      // Joins the linked agent so we can show which agent this lead belongs to.
      // Added 2026-04-10 Phase 2.5 (leads.agent_id FK). When agent_id is null
      // (e.g., manual form submissions), the agents relation is just null and
      // the UI falls back to showing the source badge only.
      let q = supabase
        .from("leads")
        // Disambiguate the deals embed: leads ↔ deals has TWO FKs (deals.lead_id → leads.id one-to-many,
        // and leads.deal_id → deals.id many-to-one). PostgREST returns PGRST201 (HTTP 300) without an
        // explicit FK name, which silently zeros out the entire query in supabase-js. We want the
        // one-to-many side because the card renders lead.deals[0].value.
        .select(
          "*, agent:agents(id, name, agent_type, avatar_url, primary_color), " +
            "deals!deals_lead_id_fkey(id, title, stage, value)"
        )
        .order(sortField, { ascending: sortAsc })
        .limit(200);
      if (sourceFilter !== "all") q = q.eq("source", sourceFilter);
      if (statusFilter === "active") q = q.neq("status", "junk");
      else if (statusFilter !== "all") q = q.eq("status", statusFilter);
      const { data, error } = await q;
      if (error) throw error;
      return data || [];
    },
    refetchInterval: 30000,
  });

  // Engine enrichment fetched separately so an issue with the embedded FK
  // join can never silently zero out the main leads list. We map
  // lead_id → latest analysis in UI (a lead can have multiple analyses if
  // re-scored over time).
  const { data: analyses = [] } = useQuery({
    queryKey: ["prospect-analyses-for-leads"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("prospect_analyses")
        .select(
          "id, lead_id, score_overall, grade_overall, geo_score, grade_geo, seo_score, grade_seo, " +
            "projected_overall, projected_grade, deployed_url, findings, quick_wins, created_at"
        )
        .not("lead_id", "is", null)
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return data || [];
    },
    refetchInterval: 30000,
  });

  // Map lead_id → latest analysis. Newest first because of the ORDER BY above,
  // so the first time we see a lead_id is the latest analysis for it.
  const analysisByLeadId: Record<string, any> = {};
  for (const a of analyses as any[]) {
    if (a.lead_id && !analysisByLeadId[a.lead_id]) analysisByLeadId[a.lead_id] = a;
  }

  const filtered = leads.filter((l: any) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (
      l.first_name?.toLowerCase().includes(s) ||
      l.last_name?.toLowerCase().includes(s) ||
      l.business_name?.toLowerCase().includes(s) ||
      l.email?.toLowerCase().includes(s) ||
      l.phone?.includes(s)
    );
  });

  const addLeadMutation = useMutation({
    mutationFn: async (form: any) => {
      const { error } = await supabase.from("leads").insert(form);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["crm-leads"] });
      queryClient.invalidateQueries({ queryKey: ["prospect-analyses-for-leads"] });
      setAddOpen(false);
      toast({ title: "Lead added" });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const updates: any = { status };
      if (status === "qualified") updates.qualified_at = new Date().toISOString();
      const { error } = await supabase.from("leads").update(updates).eq("id", id);
      if (error) throw error;
    },
    onSuccess: (_, { status }) => {
      queryClient.invalidateQueries({ queryKey: ["crm-leads"] });
      queryClient.invalidateQueries({ queryKey: ["prospect-analyses-for-leads"] });
      toast({ title: `Lead marked as ${status}` });
      if (selectedLead) setSelectedLead(null);
    },
  });

  const deleteLeadMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("leads").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["crm-leads"] });
      queryClient.invalidateQueries({ queryKey: ["prospect-analyses-for-leads"] });
      toast({ title: "Lead deleted" });
    },
  });

  // Engine helper: look up the latest analysis for this lead from the
  // `analysisByLeadId` map built above. Kept O(1) so rendering 200 leads stays fast.
  const latestAnalysisOf = (lead: any) => analysisByLeadId[lead?.id] ?? null;

  // Grade pill color — matches calculateGrade output from aggregate.ts
  const gradeColor = (grade: string | null | undefined): string => {
    if (grade === "A") return "bg-emerald-500/20 text-emerald-400 border-emerald-500/30";
    if (grade === "B") return "bg-teal-500/20 text-teal-400 border-teal-500/30";
    if (grade === "C") return "bg-amber-500/20 text-amber-400 border-amber-500/30";
    if (grade === "D") return "bg-orange-500/20 text-orange-400 border-orange-500/30";
    if (grade === "F") return "bg-red-500/20 text-red-400 border-red-500/30";
    return "bg-muted/20 text-muted-foreground border-muted/30";
  };

  // ── Generate / regenerate the prospect demo site ──
  const generateSiteMutation = useMutation({
    mutationFn: async ({ agentId, regenerate }: { agentId: string; regenerate: boolean }) => {
      const { data, error } = await supabase.functions.invoke("generate-prospect-site", {
        body: { agent_id: agentId, regenerate },
      });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || "Site generation failed");
      return data;
    },
    onSuccess: (data, vars) => {
      queryClient.invalidateQueries({ queryKey: ["crm-leads"] });
      queryClient.invalidateQueries({ queryKey: ["prospect-analyses-for-leads"] });
      toast({
        title: vars.regenerate ? "Site regenerated" : "Site generated",
        description: `Live at ${data.url}`,
      });
    },
    onError: (err: Error) => {
      toast({ title: "Site generation failed", description: err.message, variant: "destructive" });
    },
  });

  // ── Re-run analyzer on demand ──
  const reanalyzeMutation = useMutation({
    mutationFn: async ({ leadId, analysisId, url }: { leadId: string; analysisId: string | null; url: string }) => {
      const { data, error } = await supabase.functions.invoke("prospect-analyzer", {
        body: {
          url,
          lead_id: leadId,
          ...(analysisId ? { analysis_id: analysisId } : {}),
        },
      });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || "Analyzer failed");
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["crm-leads"] });
      queryClient.invalidateQueries({ queryKey: ["prospect-analyses-for-leads"] });
      toast({
        title: "Analysis refreshed",
        description: `Overall ${data.score_overall}/${data.grade_overall} · GEO ${data.geo_score}/${data.grade_geo} · SEO ${data.seo_score}/${data.grade_seo}`,
      });
    },
    onError: (err: Error) => {
      toast({ title: "Analysis failed", description: err.message, variant: "destructive" });
    },
  });

  // ── Send the offer email ──
  const sendOfferMutation = useMutation({
    mutationFn: async (input: { lead: any; analysis: any }) => {
      const { lead, analysis } = input;
      if (!lead.email) throw new Error("Lead has no email address");
      if (!lead.agent?.id) throw new Error("Lead has no linked agent — cannot send offer");
      const { data, error } = await supabase.functions.invoke("deliver-prospect-email", {
        body: {
          agent_id: lead.agent.id,
          recipient_email: lead.email.trim().toLowerCase(),
          recipient_name: [lead.first_name, lead.last_name].filter(Boolean).join(" ") || undefined,
          current_grade: analysis?.grade_overall ?? null,
          current_score: analysis?.score_overall ?? null,
          current_geo: analysis?.geo_score ?? null,
          current_seo: analysis?.seo_score ?? null,
          projected_overall: analysis?.projected_overall ?? null,
          projected_grade: analysis?.projected_grade ?? null,
          geo_score: analysis?.geo_score ?? null,
          seo_score: analysis?.seo_score ?? null,
          grade_geo: analysis?.grade_geo ?? null,
          grade_seo: analysis?.grade_seo ?? null,
          findings: analysis?.findings ?? [],
          quick_wins: analysis?.quick_wins ?? [],
        },
      });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || "Delivery failed");
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["crm-leads"] });
      queryClient.invalidateQueries({ queryKey: ["prospect-analyses-for-leads"] });
      toast({
        title: "Offer sent",
        description: `Email delivered to ${data.recipient}`,
      });
    },
    onError: (err: Error) => {
      toast({ title: "Delivery failed", description: err.message, variant: "destructive" });
    },
  });

  const handleAddLead = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    addLeadMutation.mutate({
      first_name: (fd.get("first_name") as string) || null,
      last_name: (fd.get("last_name") as string) || null,
      email: (fd.get("email") as string) || null,
      phone: (fd.get("phone") as string) || null,
      business_name: (fd.get("business_name") as string) || null,
      challenge: (fd.get("challenge") as string) || "Not specified",
      source: (fd.get("source") as string) || "manual",
      status: "new",
    });
  };

  const toggleSort = (field: string) => {
    if (sortField === field) setSortAsc(!sortAsc);
    else { setSortField(field); setSortAsc(false); }
  };

  const SortBtn = ({ field, label }: { field: string; label: string }) => (
    <button onClick={() => toggleSort(field)} className="flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground">
      {label}
      <ArrowUpDown className="h-3 w-3" />
    </button>
  );

  return (
    <div className="p-4 md:p-6 space-y-4 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Leads</h1>
          <p className="text-sm text-muted-foreground">{filtered.length} leads {statusFilter === "active" ? "(excluding junk)" : ""}</p>
        </div>
        <div className="flex items-center gap-2">
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-1">
                <Plus className="h-4 w-4" /> Add Lead
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Lead</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleAddLead} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>First Name</Label><Input name="first_name" /></div>
                  <div><Label>Last Name</Label><Input name="last_name" /></div>
                </div>
                <div><Label>Email</Label><Input name="email" type="email" /></div>
                <div><Label>Phone</Label><Input name="phone" /></div>
                <div><Label>Business Name</Label><Input name="business_name" /></div>
                <div><Label>Challenge</Label><Textarea name="challenge" rows={2} /></div>
                <div>
                  <Label>Source</Label>
                  <Select name="source" defaultValue="manual">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="manual">Manual</SelectItem>
                      <SelectItem value="phone">Phone</SelectItem>
                      <SelectItem value="website">Website</SelectItem>
                      <SelectItem value="referral">Referral</SelectItem>
                      <SelectItem value="social">Social Media</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button type="submit" className="w-full" disabled={addLeadMutation.isPending}>
                  {addLeadMutation.isPending ? "Adding..." : "Add Lead"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search leads..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-36"><ShieldCheck className="h-3 w-3 mr-2" /><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="active">Active (no junk)</SelectItem>
            <SelectItem value="all">All Leads</SelectItem>
            <SelectItem value="new">New</SelectItem>
            <SelectItem value="qualified">Qualified</SelectItem>
            <SelectItem value="nurturing">Nurturing</SelectItem>
            <SelectItem value="junk">Junk</SelectItem>
          </SelectContent>
        </Select>
        <Select value={sourceFilter} onValueChange={setSourceFilter}>
          <SelectTrigger className="w-36"><Filter className="h-3 w-3 mr-2" /><SelectValue placeholder="Source" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Sources</SelectItem>
            <SelectItem value="phone">Phone</SelectItem>
            <SelectItem value="website">Website</SelectItem>
            <SelectItem value="manual">Manual</SelectItem>
            <SelectItem value="referral">Referral</SelectItem>
            <SelectItem value="social">Social</SelectItem>
            <SelectItem value="prospect_engine">Prospect Engine</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <Card className="border-border/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border/50 bg-muted/30">
                <th className="text-left p-3"><SortBtn field="first_name" label="Name" /></th>
                <th className="text-left p-3 hidden md:table-cell"><SortBtn field="business_name" label="Business" /></th>
                <th className="text-left p-3 hidden xl:table-cell">Agent / Offer</th>
                <th className="text-left p-3 hidden lg:table-cell">Contact</th>
                <th className="text-left p-3 hidden sm:table-cell">Status</th>
                <th className="text-left p-3 hidden sm:table-cell"><SortBtn field="source" label="Source" /></th>
                <th className="text-left p-3 hidden lg:table-cell"><SortBtn field="lead_score" label="Score" /></th>
                <th className="text-left p-3"><SortBtn field="created_at" label="Date" /></th>
                <th className="text-right p-3">Deal</th>
                <th className="p-3 w-10"></th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr><td colSpan={9} className="p-8 text-center text-muted-foreground">Loading leads...</td></tr>
              )}
              {!isLoading && filtered.length === 0 && (
                <tr><td colSpan={10} className="p-8 text-center text-muted-foreground">
                  <UserPlus className="h-8 w-8 mx-auto mb-2 opacity-40" />
                  No leads found. Add your first lead or they'll appear automatically from calls.
                </td></tr>
              )}
              {filtered.map((lead: any) => {
                const statusCfg = STATUS_CONFIG[lead.status] || STATUS_CONFIG.new;
                const StatusIcon = statusCfg.icon;
                return (
                  <tr key={lead.id} className="border-b border-border/30 hover:bg-muted/20 transition-colors cursor-pointer"
                      onClick={() => setSelectedLead(lead)}>
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-medium shrink-0">
                          {lead.first_name?.charAt(0) || lead.phone?.slice(-2) || '?'}{lead.last_name?.charAt(0) || ''}
                        </div>
                        <div>
                          <p className="font-medium">{lead.first_name || lead.last_name ? `${lead.first_name || ''} ${lead.last_name || ''}`.trim() : lead.phone || 'Unknown'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3 hidden md:table-cell text-muted-foreground">{lead.business_name}</td>
                    <td className="p-3 hidden xl:table-cell">
                      {(() => {
                        const analysis = latestAnalysisOf(lead);
                        return (
                          <div className="flex flex-col gap-1.5 min-w-0">
                            {/* Agent row */}
                            {lead.agent ? (
                              <div className="flex items-center gap-2">
                                <div
                                  className="w-6 h-6 rounded-full border flex items-center justify-center text-[10px] font-semibold overflow-hidden shrink-0"
                                  style={{ borderColor: lead.agent.primary_color || "#2563EB" }}
                                >
                                  {lead.agent.avatar_url ? (
                                    <img src={lead.agent.avatar_url} alt={lead.agent.name} className="w-full h-full object-cover" />
                                  ) : (
                                    <span>{lead.agent.name.charAt(0)}</span>
                                  )}
                                </div>
                                <span className="text-xs truncate max-w-[140px]">{lead.agent.name}</span>
                              </div>
                            ) : (
                              <span className="text-muted-foreground text-xs">No agent</span>
                            )}
                            {/* Engine / offer row */}
                            {analysis && (
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <Badge variant="outline" className={`text-[9px] gap-1 ${gradeColor(analysis.grade_overall)}`}>
                                  <Sparkles className="h-2.5 w-2.5" />
                                  {analysis.grade_overall ?? "?"} · {analysis.score_overall ?? "—"}
                                </Badge>
                                {analysis.deployed_url && (
                                  <a
                                    href={analysis.deployed_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="inline-flex items-center gap-1 text-[10px] text-[#00BFFF] hover:underline"
                                    title="Open deployed demo site"
                                  >
                                    <ExternalLink className="h-2.5 w-2.5" />
                                    Open
                                  </a>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </td>
                    <td className="p-3 hidden lg:table-cell">
                      <div className="flex items-center gap-2">
                        <a href={`mailto:${lead.email}`} onClick={e => e.stopPropagation()} className="text-primary hover:underline text-xs">{lead.email}</a>
                      </div>
                    </td>
                    <td className="p-3 hidden sm:table-cell">
                      <Badge variant="outline" className={`text-[10px] gap-1 ${statusCfg.color}`}>
                        <StatusIcon className="h-2.5 w-2.5" />
                        {statusCfg.label}
                      </Badge>
                    </td>
                    <td className="p-3 hidden sm:table-cell">
                      <Badge variant="outline" className="text-[10px]">{lead.source || "—"}</Badge>
                    </td>
                    <td className="p-3 hidden lg:table-cell">
                      {lead.lead_score ? (
                        <div className="flex items-center gap-1">
                          <div className="w-12 h-1.5 rounded-full bg-muted overflow-hidden">
                            <div className="h-full bg-primary rounded-full" style={{ width: `${Math.min(lead.lead_score, 100)}%` }} />
                          </div>
                          <span className="text-xs">{lead.lead_score}</span>
                        </div>
                      ) : <span className="text-muted-foreground text-xs">—</span>}
                    </td>
                    <td className="p-3 text-xs text-muted-foreground">{format(new Date(lead.created_at), "MMM d, yy")}</td>
                    <td className="p-3 text-right">
                      {lead.deals && lead.deals.length > 0 ? (
                        <Badge variant="outline" className="text-[10px] bg-green-500/10 text-green-400 border-green-500/30">
                          ${(lead.deals[0].value || 0).toLocaleString()}
                        </Badge>
                      ) : (
                        <span className="text-[10px] text-muted-foreground">No deal</span>
                      )}
                    </td>
                    <td className="p-3">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild onClick={e => e.stopPropagation()}>
                          <Button variant="ghost" size="icon" className="h-7 w-7"><MoreHorizontal className="h-4 w-4" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => window.open(`tel:${lead.phone}`)}>
                            <Phone className="h-3 w-3 mr-2" /> Call
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => window.open(`mailto:${lead.email}`)}>
                            <Mail className="h-3 w-3 mr-2" /> Email
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          {lead.status !== "qualified" && (
                            <DropdownMenuItem onClick={() => updateStatusMutation.mutate({ id: lead.id, status: "qualified" })}>
                              <ShieldCheck className="h-3 w-3 mr-2 text-emerald-500" /> Mark Qualified
                            </DropdownMenuItem>
                          )}
                          {lead.status !== "nurturing" && (
                            <DropdownMenuItem onClick={() => updateStatusMutation.mutate({ id: lead.id, status: "nurturing" })}>
                              <ShieldQuestion className="h-3 w-3 mr-2 text-purple-500" /> Mark Nurturing
                            </DropdownMenuItem>
                          )}
                          {lead.status !== "junk" && (
                            <DropdownMenuItem onClick={() => updateStatusMutation.mutate({ id: lead.id, status: "junk" })}>
                              <ShieldX className="h-3 w-3 mr-2 text-red-500" /> Mark as Junk
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="text-destructive" onClick={() => deleteLeadMutation.mutate(lead.id)}>
                            <X className="h-3 w-3 mr-2" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Lead Detail Drawer */}
      {selectedLead && (
        <Dialog open={!!selectedLead} onOpenChange={() => setSelectedLead(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-medium">
                  {selectedLead.first_name?.charAt(0)}{selectedLead.last_name?.charAt(0)}
                </div>
                {selectedLead.first_name} {selectedLead.last_name}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground">Business</p>
                  <p className="font-medium">{selectedLead.business_name || "—"}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Status</p>
                  <Badge variant="outline" className={`${STATUS_CONFIG[selectedLead.status]?.color || ''}`}>
                    {STATUS_CONFIG[selectedLead.status]?.label || selectedLead.status}
                  </Badge>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Source</p>
                  <Badge variant="outline">{selectedLead.source || "—"}</Badge>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Lead Score</p>
                  <p className="font-medium">{selectedLead.lead_score ?? "—"}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Email</p>
                  <a href={`mailto:${selectedLead.email}`} className="text-primary hover:underline">{selectedLead.email || "—"}</a>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Phone</p>
                  <a href={`tel:${selectedLead.phone}`} className="text-primary hover:underline">{selectedLead.phone}</a>
                </div>
              </div>
              {selectedLead.challenge && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Challenge / Notes</p>
                  <p className="text-sm bg-muted/30 rounded-lg p-3">{selectedLead.challenge}</p>
                </div>
              )}
              {selectedLead.qualification_notes && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Qualification Notes</p>
                  <p className="text-sm bg-muted/30 rounded-lg p-3">{selectedLead.qualification_notes}</p>
                </div>
              )}

              {/* ────────── Prospect Engine Offer Package ────────── */}
              {(() => {
                const analysis = latestAnalysisOf(selectedLead);
                const hasAgent = !!selectedLead.agent?.id;
                const isProspectAgent = selectedLead.agent?.agent_type === "prospect";
                // Only show the engine section when there's something engine-related:
                // either a prospect-type agent, an existing analysis, or a deployed site.
                if (!isProspectAgent && !analysis) return null;

                const findingsCount = Array.isArray(analysis?.findings) ? analysis.findings.length : 0;
                const quickWinsCount = Array.isArray(analysis?.quick_wins) ? analysis.quick_wins.length : 0;

                return (
                  <div className="border border-[#00BFFF]/30 rounded-lg p-3 space-y-3 bg-[#00BFFF]/5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Sparkles className="h-4 w-4 text-[#00BFFF]" />
                        <p className="text-sm font-medium">Prospect Engine Offer</p>
                      </div>
                      {selectedLead.agent?.name && (
                        <span className="text-xs text-muted-foreground truncate max-w-[180px]">
                          {selectedLead.agent.name}
                        </span>
                      )}
                    </div>

                    {/* Score grid */}
                    {analysis ? (
                      <div className="grid grid-cols-3 gap-2">
                        <div className="text-center bg-background/50 rounded p-2">
                          <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Overall</p>
                          <div className="flex items-baseline justify-center gap-1">
                            <span className="text-lg font-bold">{analysis.score_overall ?? "—"}</span>
                            <Badge variant="outline" className={`text-[9px] ${gradeColor(analysis.grade_overall)}`}>
                              {analysis.grade_overall ?? "?"}
                            </Badge>
                          </div>
                        </div>
                        <div className="text-center bg-background/50 rounded p-2">
                          <p className="text-[10px] text-muted-foreground uppercase tracking-wider">GEO</p>
                          <div className="flex items-baseline justify-center gap-1">
                            <span className="text-lg font-bold">{analysis.geo_score ?? "—"}</span>
                            <Badge variant="outline" className={`text-[9px] ${gradeColor(analysis.grade_geo)}`}>
                              {analysis.grade_geo ?? "?"}
                            </Badge>
                          </div>
                        </div>
                        <div className="text-center bg-background/50 rounded p-2">
                          <p className="text-[10px] text-muted-foreground uppercase tracking-wider">SEO</p>
                          <div className="flex items-baseline justify-center gap-1">
                            <span className="text-lg font-bold">{analysis.seo_score ?? "—"}</span>
                            <Badge variant="outline" className={`text-[9px] ${gradeColor(analysis.grade_seo)}`}>
                              {analysis.grade_seo ?? "?"}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground italic">
                        No analysis yet for this lead. Run the analyzer to populate scores.
                      </p>
                    )}

                    {/* Projection */}
                    {analysis?.projected_overall != null && (
                      <div className="text-xs text-muted-foreground">
                        Projected after quick wins:{" "}
                        <span className="font-medium text-foreground">{analysis.projected_overall}</span>
                        {analysis.projected_grade && (
                          <Badge variant="outline" className={`ml-1.5 text-[9px] ${gradeColor(analysis.projected_grade)}`}>
                            {analysis.projected_grade}
                          </Badge>
                        )}
                      </div>
                    )}

                    {/* Findings + quick wins counts */}
                    {analysis && (findingsCount > 0 || quickWinsCount > 0) && (
                      <div className="flex gap-3 text-xs">
                        <span>
                          <span className="font-medium">{findingsCount}</span>
                          <span className="text-muted-foreground"> findings</span>
                        </span>
                        <span>
                          <span className="font-medium">{quickWinsCount}</span>
                          <span className="text-muted-foreground"> quick wins</span>
                        </span>
                      </div>
                    )}

                    {/* Deployed demo site link */}
                    {analysis?.deployed_url && (
                      <a
                        href={analysis.deployed_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs text-[#00BFFF] hover:underline break-all"
                      >
                        <Globe className="h-3 w-3 flex-shrink-0" />
                        <span className="truncate max-w-[340px]">{analysis.deployed_url}</span>
                        <ExternalLink className="h-3 w-3 flex-shrink-0" />
                      </a>
                    )}

                    {/* Action buttons */}
                    <div className="flex flex-wrap gap-2 pt-1">
                      {hasAgent && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={generateSiteMutation.isPending}
                          className="border-[#00BFFF]/40 text-[#00BFFF] hover:bg-[#00BFFF]/10"
                          onClick={() =>
                            generateSiteMutation.mutate({
                              agentId: selectedLead.agent.id,
                              regenerate: !!analysis?.deployed_url,
                            })
                          }
                        >
                          {generateSiteMutation.isPending ? (
                            <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                          ) : analysis?.deployed_url ? (
                            <RefreshCw className="h-3 w-3 mr-1" />
                          ) : (
                            <LayoutTemplate className="h-3 w-3 mr-1" />
                          )}
                          {analysis?.deployed_url ? "Regenerate Site" : "Generate Site"}
                        </Button>
                      )}
                      {(selectedLead.website || selectedLead.business_name) && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={reanalyzeMutation.isPending || !selectedLead.website}
                          onClick={() =>
                            reanalyzeMutation.mutate({
                              leadId: selectedLead.id,
                              analysisId: analysis?.id ?? null,
                              url: selectedLead.website,
                            })
                          }
                        >
                          {reanalyzeMutation.isPending ? (
                            <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                          ) : (
                            <Sparkles className="h-3 w-3 mr-1" />
                          )}
                          {analysis ? "Re-analyze" : "Analyze"}
                        </Button>
                      )}
                      {hasAgent && selectedLead.email && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={sendOfferMutation.isPending}
                          className="border-purple-500/40 text-purple-400 hover:bg-purple-500/10"
                          onClick={() => sendOfferMutation.mutate({ lead: selectedLead, analysis })}
                        >
                          {sendOfferMutation.isPending ? (
                            <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                          ) : (
                            <Send className="h-3 w-3 mr-1" />
                          )}
                          Send Offer
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })()}

              <div className="flex gap-2 flex-wrap">
                <Button size="sm" variant="outline" onClick={() => window.open(`tel:${selectedLead.phone}`)}>
                  <Phone className="h-3 w-3 mr-1" /> Call
                </Button>
                <Button size="sm" variant="outline" onClick={() => window.open(`mailto:${selectedLead.email}`)}>
                  <Mail className="h-3 w-3 mr-1" /> Email
                </Button>
                {selectedLead.status !== "qualified" && (
                  <Button size="sm" variant="outline" className="text-emerald-500 border-emerald-500/30"
                    onClick={() => updateStatusMutation.mutate({ id: selectedLead.id, status: "qualified" })}>
                    <ShieldCheck className="h-3 w-3 mr-1" /> Qualify
                  </Button>
                )}
                {selectedLead.status !== "junk" && (
                  <Button size="sm" variant="outline" className="text-red-500 border-red-500/30"
                    onClick={() => updateStatusMutation.mutate({ id: selectedLead.id, status: "junk" })}>
                    <ShieldX className="h-3 w-3 mr-1" /> Junk
                  </Button>
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
