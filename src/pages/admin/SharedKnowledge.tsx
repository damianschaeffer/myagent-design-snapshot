import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Brain, Plus, Trash2, Save, ChevronDown, ChevronRight, Globe, ToggleLeft, ToggleRight, Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import KnowledgeUrlScraper from "@/components/admin/KnowledgeUrlScraper";

const CATEGORIES = ["general", "faq", "product", "process", "objection", "preference", "pricing", "escalation"];

export default function SharedKnowledge() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [newDoc, setNewDoc] = useState({ title: "", content: "", category: "general" });
  const [editDoc, setEditDoc] = useState<{ title: string; content: string; category: string } | null>(null);

  const { data: docs = [], isLoading } = useQuery({
    queryKey: ["shared-knowledge"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("knowledge_docs")
        .select("*")
        .eq("is_shared", true)
        .is("agent_id", null)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    refetchInterval: 30000,
  });

  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase.from("knowledge_docs").update({ is_active }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["shared-knowledge"] }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("knowledge_docs").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["shared-knowledge"] });
      toast({ title: "Document deleted" });
      setExpandedId(null);
    },
  });

  const createMutation = useMutation({
    mutationFn: async (doc: { title: string; content: string; category: string }) => {
      const { error } = await supabase.from("knowledge_docs").insert({
        title: doc.title,
        content: doc.content,
        category: doc.category as any,
        is_shared: true,
        is_active: true,
        source_type: "manual",
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["shared-knowledge"] });
      toast({ title: "Document created" });
      setAddOpen(false);
      setNewDoc({ title: "", content: "", category: "general" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...updates }: { id: string; title: string; content: string; category: string }) => {
      const { error } = await supabase.from("knowledge_docs").update({
        title: updates.title,
        content: updates.content,
        category: updates.category as any,
      }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["shared-knowledge"] });
      toast({ title: "Document updated" });
    },
  });

  const wordCount = (text: string | null) => text?.split(/\s+/).filter(Boolean).length || 0;

  const handleExpand = (id: string) => {
    if (expandedId === id) {
      setExpandedId(null);
      setEditDoc(null);
    } else {
      const doc = docs.find((d: any) => d.id === id);
      if (doc) {
        setExpandedId(id);
        setEditDoc({ title: doc.title, content: doc.content || "", category: doc.category || "general" });
      }
    }
  };

  const activeCount = docs.filter((d: any) => d.is_active).length;

  // Create a dummy "shared" agent ID for the URL scraper — it will pass is_shared=true
  // We need a small wrapper since KnowledgeUrlScraper expects agentId
  const SHARED_AGENT_ID = "00000000-0000-0000-0000-000000000000";

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Brain className="h-6 w-6 text-primary" /> Shared Knowledge Base
          </h1>
          <p className="text-sm text-muted-foreground">
            Global docs injected into every AI reply. {activeCount} active / {docs.length} total.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <KnowledgeUrlScraper
            agentId={SHARED_AGENT_ID}
            onSuccess={() => queryClient.invalidateQueries({ queryKey: ["shared-knowledge"] })}
          />
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-1">
                <Plus className="h-4 w-4" /> Add Doc
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Knowledge Document</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Title</Label>
                  <Input value={newDoc.title} onChange={(e) => setNewDoc({ ...newDoc, title: e.target.value })} placeholder="e.g. Pricing & Tiers" className="mt-1" />
                </div>
                <div>
                  <Label>Category</Label>
                  <Select value={newDoc.category} onValueChange={(v) => setNewDoc({ ...newDoc, category: v })}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((c) => (
                        <SelectItem key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Content</Label>
                  <Textarea value={newDoc.content} onChange={(e) => setNewDoc({ ...newDoc, content: e.target.value })} placeholder="Knowledge content…" rows={10} className="mt-1 font-mono text-xs" />
                  <p className="text-xs text-muted-foreground mt-1">{wordCount(newDoc.content)} words</p>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
                <Button onClick={() => createMutation.mutate(newDoc)} disabled={!newDoc.title.trim() || !newDoc.content.trim() || createMutation.isPending}>
                  {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
                  Create
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {isLoading && <p className="text-sm text-muted-foreground text-center py-8">Loading…</p>}

      {!isLoading && docs.length === 0 && (
        <Card className="p-8 text-center border-border/50">
          <Brain className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">No shared knowledge docs yet. Add one to make Ava smarter.</p>
        </Card>
      )}

      <div className="space-y-2">
        {docs.map((doc: any) => {
          const isExpanded = expandedId === doc.id;
          return (
            <Card key={doc.id} className="overflow-hidden border-border/50">
              {/* Row */}
              <div
                className="flex items-center gap-3 p-3 cursor-pointer hover:bg-muted/30 transition-colors"
                onClick={() => handleExpand(doc.id)}
              >
                {isExpanded ? <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" /> : <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{doc.title}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <Badge variant="outline" className="text-[10px]">{doc.category || "general"}</Badge>
                    <span className="text-[10px] text-muted-foreground">{doc.source_type || "manual"}</span>
                    <span className="text-[10px] text-muted-foreground">{wordCount(doc.content)} words</span>
                    <span className="text-[10px] text-muted-foreground">
                      {formatDistanceToNow(new Date(doc.created_at), { addSuffix: true })}
                    </span>
                  </div>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleActiveMutation.mutate({ id: doc.id, is_active: !doc.is_active });
                  }}
                  className="shrink-0"
                  title={doc.is_active ? "Active — click to deactivate" : "Inactive — click to activate"}
                >
                  {doc.is_active ? (
                    <ToggleRight className="h-5 w-5 text-green-500" />
                  ) : (
                    <ToggleLeft className="h-5 w-5 text-muted-foreground" />
                  )}
                </button>
              </div>

              {/* Expanded edit */}
              {isExpanded && editDoc && (
                <div className="border-t border-border/50 p-4 space-y-3 bg-muted/10">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs">Title</Label>
                      <Input value={editDoc.title} onChange={(e) => setEditDoc({ ...editDoc, title: e.target.value })} className="mt-1" />
                    </div>
                    <div>
                      <Label className="text-xs">Category</Label>
                      <Select value={editDoc.category} onValueChange={(v) => setEditDoc({ ...editDoc, category: v })}>
                        <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {CATEGORIES.map((c) => (
                            <SelectItem key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div>
                    <Label className="text-xs">Content</Label>
                    <Textarea
                      value={editDoc.content}
                      onChange={(e) => setEditDoc({ ...editDoc, content: e.target.value })}
                      rows={12}
                      className="mt-1 font-mono text-xs"
                    />
                    <p className="text-xs text-muted-foreground mt-1">{wordCount(editDoc.content)} words</p>
                  </div>
                  <div className="flex items-center justify-between">
                    <Button
                      variant="destructive"
                      size="sm"
                      className="gap-1"
                      onClick={() => {
                        if (confirm("Delete this document permanently?")) deleteMutation.mutate(doc.id);
                      }}
                    >
                      <Trash2 className="h-3 w-3" /> Delete
                    </Button>
                    <Button
                      size="sm"
                      className="gap-1"
                      onClick={() => updateMutation.mutate({ id: doc.id, ...editDoc })}
                      disabled={updateMutation.isPending}
                    >
                      {updateMutation.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
                      Save
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
