import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Check, X, Edit2, Filter, ArrowLeft, Sparkles, Brain, Clock, Zap, TrendingUp, BarChart3 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

type SuggestionStatus = "pending" | "approved" | "rejected" | "edited";
// Using database enum values until types are regenerated
type KnowledgeCategory = "faq" | "product" | "process" | "objection" | "preference" | "general";

interface KnowledgeSuggestion {
  id: string;
  agent_id: string | null;
  call_analysis_id: string | null;
  conversation_id: string | null;
  category: KnowledgeCategory;
  title: string;
  content: string;
  is_demo_knowledge: boolean;
  confidence_score: number;
  ai_reasoning: string | null;
  source_timestamp: string | null;
  source_excerpt: string | null;
  status: SuggestionStatus;
  reviewed_at: string | null;
  reviewed_by: string | null;
  rejection_reason: string | null;
  edited_content: string | null;
  created_at: string;
  agents?: { name: string } | null;
}

const KnowledgeReview = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [statusFilter, setStatusFilter] = useState<string>("pending");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [agentFilter, setAgentFilter] = useState<string>("all");
  const [confidenceFilter, setConfidenceFilter] = useState<string>("all");
  const [editingSuggestion, setEditingSuggestion] = useState<KnowledgeSuggestion | null>(null);
  const [editedContent, setEditedContent] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [selectedForReject, setSelectedForReject] = useState<string | null>(null);

  // Fetch suggestions
  const { data: suggestions, isLoading } = useQuery({
    queryKey: ["knowledge_suggestions", statusFilter, categoryFilter, agentFilter, confidenceFilter],
    queryFn: async () => {
      let query = supabase
        .from("knowledge_suggestions")
        .select("*, agents(name)")
        .order("confidence_score", { ascending: false })
        .order("created_at", { ascending: false });

      if (statusFilter !== "all") {
        query = query.eq("status", statusFilter as SuggestionStatus);
      }
      if (categoryFilter !== "all") {
        query = query.eq("category", categoryFilter as KnowledgeCategory);
      }
      if (agentFilter !== "all") {
        query = query.eq("agent_id", agentFilter);
      }
      if (confidenceFilter === "high") {
        query = query.gte("confidence_score", 90);
      } else if (confidenceFilter === "medium") {
        query = query.gte("confidence_score", 70).lt("confidence_score", 90);
      } else if (confidenceFilter === "low") {
        query = query.lt("confidence_score", 70);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as unknown as KnowledgeSuggestion[];
    },
  });

  // Fetch agents for filter
  const { data: agents } = useQuery({
    queryKey: ["agents"],
    queryFn: async () => {
      const { data, error } = await supabase.from("agents").select("id, name").order("name");
      if (error) throw error;
      return data;
    },
  });

  // Fetch pending count
  const { data: pendingCount } = useQuery({
    queryKey: ["pending_suggestions_count"],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("knowledge_suggestions")
        .select("*", { count: "exact", head: true })
        .eq("status", "pending");
      if (error) throw error;
      return count || 0;
    },
  });

  // Compute analytics from suggestions data
  const analytics = suggestions ? {
    total_approved: suggestions.filter(s => s.status === "approved" || s.status === "edited").length,
    total_rejected: suggestions.filter(s => s.status === "rejected").length,
    approval_rate: suggestions.length > 0 
      ? (suggestions.filter(s => s.status === "approved" || s.status === "edited").length / 
         suggestions.filter(s => s.status !== "pending").length * 100) || 0
      : 0,
  } : null;

  // Approve mutation
  const approveMutation = useMutation({
    mutationFn: async ({ id, content }: { id: string; content?: string }) => {
      const suggestion = suggestions?.find(s => s.id === id);
      if (!suggestion) throw new Error("Suggestion not found");

      // Create knowledge doc
      const { error: docError } = await supabase.from("knowledge_docs").insert([{
        agent_id: suggestion.is_demo_knowledge ? null : suggestion.agent_id,
        title: suggestion.title,
        content: content || suggestion.content,
        is_active: true,
      }]);
      if (docError) throw docError;

      // Update suggestion status
      const { error: updateError } = await supabase
        .from("knowledge_suggestions")
        .update({
          status: content ? "edited" : "approved",
          reviewed_at: new Date().toISOString(),
          reviewed_by: "admin",
          edited_content: content || null,
        })
        .eq("id", id);
      if (updateError) throw updateError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["knowledge_suggestions"] });
      queryClient.invalidateQueries({ queryKey: ["pending_suggestions_count"] });
      queryClient.invalidateQueries({ queryKey: ["knowledge_docs"] });
      toast({ title: "Approved", description: "Knowledge entry added to the agent's knowledge base." });
      setEditingSuggestion(null);
    },
  });

  // Reject mutation
  const rejectMutation = useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      const { error } = await supabase
        .from("knowledge_suggestions")
        .update({
          status: "rejected",
          reviewed_at: new Date().toISOString(),
          reviewed_by: "admin",
          rejection_reason: reason,
        })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["knowledge_suggestions"] });
      queryClient.invalidateQueries({ queryKey: ["pending_suggestions_count"] });
      toast({ title: "Rejected", description: "Suggestion has been rejected." });
      setShowRejectDialog(false);
      setSelectedForReject(null);
      setRejectionReason("");
    },
  });

  // Bulk approve high confidence
  const bulkApproveMutation = useMutation({
    mutationFn: async () => {
      const highConfidence = suggestions?.filter(s => s.status === "pending" && s.confidence_score >= 90) || [];
      for (const suggestion of highConfidence) {
        await approveMutation.mutateAsync({ id: suggestion.id });
      }
      return highConfidence.length;
    },
    onSuccess: (count) => {
      toast({ title: "Bulk Approved", description: `${count} high-confidence suggestions approved.` });
    },
  });

  const getConfidenceColor = (score: number) => {
    if (score >= 90) return "bg-green-500";
    if (score >= 70) return "bg-yellow-500";
    return "bg-orange-500";
  };

  const getCategoryLabel = (category: string) => {
    const labels: Record<string, string> = {
      faq: "FAQ",
      product: "Product/Service",
      process: "Booking/Process",
      objection: "Objection Handler",
      preference: "Customer Preference",
      general: "General",
    };
    return labels[category] || category;
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      faq: "bg-blue-500",
      product: "bg-purple-500",
      process: "bg-cyan-500",
      objection: "bg-red-500",
      preference: "bg-pink-500",
      general: "bg-gray-500",
    };
    return colors[category] || "bg-gray-500";
  };

  const highConfidenceCount = suggestions?.filter(s => s.status === "pending" && s.confidence_score >= 90).length || 0;

  return (
    <div className="p-4 md:p-6 space-y-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/admin/agents")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Brain className="h-6 w-6 text-primary" />
              AI Knowledge Review
            </h1>
            <p className="text-sm text-muted-foreground">
              Review and approve AI-generated knowledge suggestions
            </p>
          </div>
        </div>
        
        <div className="flex gap-4 flex-wrap">
          <Card className="px-4 py-2">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-yellow-500" />
              <span className="text-2xl font-bold">{pendingCount}</span>
              <span className="text-sm text-muted-foreground">Pending</span>
            </div>
          </Card>
          {highConfidenceCount > 0 && (
            <Button 
              onClick={() => bulkApproveMutation.mutate()} 
              disabled={bulkApproveMutation.isPending}
              className="gap-2"
            >
              <Zap className="h-4 w-4" />
              Bulk Approve {highConfidenceCount} (90%+)
            </Button>
          )}
        </div>
      </div>

      {/* Analytics Cards */}
      {analytics && (
        <div className="grid grid-cols-3 gap-3">
          <Card className="p-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-green-500" />
              <div>
                <p className="text-xs text-muted-foreground">Approval Rate</p>
                <p className="text-lg font-bold">{analytics.approval_rate.toFixed(1)}%</p>
              </div>
            </div>
          </Card>
          <Card className="p-3">
            <div className="flex items-center gap-2">
              <Check className="h-4 w-4 text-green-500" />
              <div>
                <p className="text-xs text-muted-foreground">Approved</p>
                <p className="text-lg font-bold">{analytics.total_approved}</p>
              </div>
            </div>
          </Card>
          <Card className="p-3">
            <div className="flex items-center gap-2">
              <X className="h-4 w-4 text-red-500" />
              <div>
                <p className="text-xs text-muted-foreground">Rejected</p>
                <p className="text-lg font-bold">{analytics.total_rejected}</p>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-wrap gap-3 items-center">
          <Filter className="h-4 w-4 text-muted-foreground" />
          
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
              <SelectItem value="edited">Edited</SelectItem>
            </SelectContent>
          </Select>

          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              <SelectItem value="faq">FAQ</SelectItem>
              <SelectItem value="product">Product/Service</SelectItem>
              <SelectItem value="process">Booking/Process</SelectItem>
              <SelectItem value="objection">Objection Handler</SelectItem>
              <SelectItem value="preference">Customer Preference</SelectItem>
              <SelectItem value="general">General</SelectItem>
            </SelectContent>
          </Select>

          <Select value={agentFilter} onValueChange={setAgentFilter}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Agent" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Agents</SelectItem>
              {agents?.map(agent => (
                <SelectItem key={agent.id} value={agent.id}>{agent.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={confidenceFilter} onValueChange={setConfidenceFilter}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Confidence" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Confidence</SelectItem>
              <SelectItem value="high">High (90%+)</SelectItem>
              <SelectItem value="medium">Medium (70-89%)</SelectItem>
              <SelectItem value="low">Low (&lt;70%)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      {/* Suggestions List */}
      {isLoading ? (
        <div className="text-center py-8 text-muted-foreground">Loading suggestions...</div>
      ) : suggestions?.length === 0 ? (
        <Card className="p-8 text-center">
          <Sparkles className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-lg font-medium">No suggestions found</p>
          <p className="text-sm text-muted-foreground">Suggestions will appear here after call analysis.</p>
        </Card>
      ) : (
        <div className="grid gap-4">
          {suggestions?.map(suggestion => (
            <Card key={suggestion.id} className="overflow-hidden">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <Badge className={getCategoryColor(suggestion.category)}>
                        {getCategoryLabel(suggestion.category)}
                      </Badge>
                      {suggestion.is_demo_knowledge ? (
                        <Badge variant="outline" className="text-xs border-purple-500 text-purple-500">
                          Shared (Demo Agents)
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-xs">
                          {suggestion.agents?.name || "Unknown Agent"}
                        </Badge>
                      )}
                      {suggestion.status !== "pending" && (
                        <Badge variant={suggestion.status === "approved" || suggestion.status === "edited" ? "default" : "destructive"}>
                          {suggestion.status}
                        </Badge>
                      )}
                    </div>
                    <CardTitle className="text-lg">{suggestion.title}</CardTitle>
                  </div>
                  
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-center">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-bold ${getConfidenceColor(suggestion.confidence_score)}`}>
                        {suggestion.confidence_score}%
                      </div>
                      <span className="text-[10px] text-muted-foreground">Confidence</span>
                    </div>
                  </div>
                </div>
              </CardHeader>
              
              <CardContent className="space-y-3">
                <div className="bg-muted/50 rounded-lg p-3">
                  <p className="text-sm whitespace-pre-wrap">{suggestion.content}</p>
                </div>
                
                {suggestion.ai_reasoning && (
                  <div className="text-xs text-muted-foreground">
                    <strong>AI Reasoning:</strong> {suggestion.ai_reasoning}
                  </div>
                )}

                {suggestion.source_excerpt && (
                  <details className="text-xs">
                    <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
                      View source context
                    </summary>
                    <div className="mt-2 p-2 bg-muted/30 rounded text-muted-foreground max-h-32 overflow-y-auto">
                      {suggestion.source_excerpt}
                    </div>
                  </details>
                )}

                {suggestion.rejection_reason && (
                  <div className="text-xs text-red-500">
                    <strong>Rejection reason:</strong> {suggestion.rejection_reason}
                  </div>
                )}

                {suggestion.status === "pending" && (
                  <div className="flex gap-2 pt-2">
                    <Button
                      onClick={() => approveMutation.mutate({ id: suggestion.id })}
                      disabled={approveMutation.isPending}
                      className="gap-2"
                    >
                      <Check className="h-4 w-4" />
                      Approve
                    </Button>
                    
                    <Dialog 
                      open={editingSuggestion?.id === suggestion.id} 
                      onOpenChange={(open) => {
                        if (!open) setEditingSuggestion(null);
                      }}
                    >
                      <DialogTrigger asChild>
                        <Button variant="outline" className="gap-2" onClick={() => {
                          setEditingSuggestion(suggestion);
                          setEditedContent(suggestion.content);
                        }}>
                          <Edit2 className="h-4 w-4" />
                          Edit & Approve
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-2xl">
                        <DialogHeader>
                          <DialogTitle>Edit Knowledge Entry</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div>
                            <label className="text-sm font-medium">Title</label>
                            <Input value={editingSuggestion?.title || ""} disabled className="mt-1" />
                          </div>
                          <div>
                            <label className="text-sm font-medium">Content</label>
                            <Textarea
                              value={editedContent}
                              onChange={(e) => setEditedContent(e.target.value)}
                              className="mt-1 min-h-[200px]"
                            />
                          </div>
                        </div>
                        <DialogFooter>
                          <Button
                            onClick={() => {
                              if (editingSuggestion) {
                                approveMutation.mutate({ id: editingSuggestion.id, content: editedContent });
                              }
                            }}
                            disabled={approveMutation.isPending}
                          >
                            Save & Approve
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>

                    <Button
                      variant="destructive"
                      onClick={() => {
                        setSelectedForReject(suggestion.id);
                        setShowRejectDialog(true);
                      }}
                      className="gap-2"
                    >
                      <X className="h-4 w-4" />
                      Reject
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Reject Dialog */}
      <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Suggestion</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Reason for rejection</label>
              <Textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="This helps improve AI suggestions over time..."
                className="mt-1"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRejectDialog(false)}>Cancel</Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (selectedForReject) {
                  rejectMutation.mutate({ id: selectedForReject, reason: rejectionReason });
                }
              }}
              disabled={rejectMutation.isPending}
            >
              Reject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default KnowledgeReview;
