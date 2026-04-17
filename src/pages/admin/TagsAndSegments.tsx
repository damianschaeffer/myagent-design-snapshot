import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Tag, Filter, Trash2, Pencil, Loader2, Save, X, Hash } from "lucide-react";
import { toast } from "sonner";

const TAG_COLORS = [
  "#6366f1", "#ec4899", "#10b981", "#f59e0b", "#ef4444",
  "#8b5cf6", "#06b6d4", "#84cc16", "#f97316", "#64748b",
];

const TAG_CATEGORIES = ["general", "lifecycle", "industry", "source", "priority", "custom"];

interface TagRow {
  id: string;
  name: string;
  color: string;
  category: string;
  description: string | null;
}

interface SegmentRow {
  id: string;
  name: string;
  description: string | null;
  entity_type: string;
  filters: Array<{ field: string; operator: string; value: string }>;
  is_dynamic: boolean;
}

export default function TagsAndSegments() {
  const queryClient = useQueryClient();
  const [showTagDialog, setShowTagDialog] = useState(false);
  const [editingTag, setEditingTag] = useState<TagRow | null>(null);
  const [showSegmentDialog, setShowSegmentDialog] = useState(false);
  const [editingSegment, setEditingSegment] = useState<SegmentRow | null>(null);
  const [categoryFilter, setCategoryFilter] = useState("all");

  // Tags queries
  const { data: tags, isLoading: tagsLoading } = useQuery({
    queryKey: ["tags"],
    queryFn: async () => {
      const { data, error } = await supabase.from("tags").select("*").order("category").order("name");
      if (error) throw error;
      return data as TagRow[];
    },
  });

  const { data: entityTags } = useQuery({
    queryKey: ["entity-tags-counts"],
    queryFn: async () => {
      const { data, error } = await supabase.from("entity_tags").select("tag_id, entity_type");
      if (error) throw error;
      return data || [];
    },
  });

  // Segments query
  const { data: segments, isLoading: segmentsLoading } = useQuery({
    queryKey: ["saved-segments"],
    queryFn: async () => {
      const { data, error } = await supabase.from("saved_segments").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []).map((s: any) => ({ ...s, filters: Array.isArray(s.filters) ? s.filters : [] })) as SegmentRow[];
    },
  });

  // Tag mutations
  const saveTagMutation = useMutation({
    mutationFn: async (tag: Partial<TagRow>) => {
      if (tag.id) {
        const { error } = await supabase.from("tags").update({ name: tag.name, color: tag.color, category: tag.category, description: tag.description }).eq("id", tag.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("tags").insert({ name: tag.name!, color: tag.color, category: tag.category, description: tag.description });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tags"] });
      setShowTagDialog(false);
      setEditingTag(null);
      toast.success("Tag saved");
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteTagMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("tags").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tags"] });
      toast.success("Tag deleted");
    },
  });

  // Segment mutations
  const saveSegmentMutation = useMutation({
    mutationFn: async (seg: Partial<SegmentRow>) => {
      const payload = { name: seg.name, description: seg.description, entity_type: seg.entity_type, filters: seg.filters as any, is_dynamic: seg.is_dynamic };
      if (seg.id) {
        const { error } = await supabase.from("saved_segments").update(payload).eq("id", seg.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("saved_segments").insert(payload as any);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["saved-segments"] });
      setShowSegmentDialog(false);
      setEditingSegment(null);
      toast.success("Segment saved");
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteSegmentMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("saved_segments").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["saved-segments"] });
      toast.success("Segment deleted");
    },
  });

  const getTagUsageCount = (tagId: string) => entityTags?.filter((et) => et.tag_id === tagId).length || 0;

  const filteredTags = tags?.filter((t) => categoryFilter === "all" || t.category === categoryFilter);

  const openNewTag = () => {
    setEditingTag({ id: "", name: "", color: TAG_COLORS[0], category: "general", description: null });
    setShowTagDialog(true);
  };

  const openEditTag = (tag: TagRow) => {
    setEditingTag({ ...tag });
    setShowTagDialog(true);
  };

  const openNewSegment = () => {
    setEditingSegment({ id: "", name: "", description: null, entity_type: "contact", filters: [], is_dynamic: true });
    setShowSegmentDialog(true);
  };

  const addFilter = () => {
    if (!editingSegment) return;
    setEditingSegment({
      ...editingSegment,
      filters: [...editingSegment.filters, { field: "", operator: "equals", value: "" }],
    });
  };

  const updateFilter = (idx: number, key: string, val: string) => {
    if (!editingSegment) return;
    const updated = [...editingSegment.filters];
    (updated[idx] as any)[key] = val;
    setEditingSegment({ ...editingSegment, filters: updated });
  };

  const removeFilter = (idx: number) => {
    if (!editingSegment) return;
    setEditingSegment({ ...editingSegment, filters: editingSegment.filters.filter((_, i) => i !== idx) });
  };

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">Tags & Segments</h1>

      <Tabs defaultValue="tags">
        <TabsList>
          <TabsTrigger value="tags" className="gap-1.5"><Tag className="h-3.5 w-3.5" /> Tags</TabsTrigger>
          <TabsTrigger value="segments" className="gap-1.5"><Filter className="h-3.5 w-3.5" /> Smart Segments</TabsTrigger>
        </TabsList>

        {/* TAGS TAB */}
        <TabsContent value="tags" className="space-y-4 mt-4">
          <div className="flex items-center justify-between">
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {TAG_CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={openNewTag} className="gap-2"><Plus className="h-4 w-4" /> New Tag</Button>
          </div>

          {tagsLoading ? (
            <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
          ) : !filteredTags?.length ? (
            <div className="text-center py-12 text-muted-foreground">
              <Tag className="h-10 w-10 mx-auto mb-3 opacity-30" />
              <p>No tags yet. Create your first tag to start organizing.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {filteredTags.map((tag) => (
                <div
                  key={tag.id}
                  className="group flex items-center gap-2.5 p-3 rounded-xl border border-border/60 bg-card hover:border-primary/30 transition-all cursor-pointer"
                  onClick={() => openEditTag(tag)}
                >
                  <div className="w-3.5 h-3.5 rounded-full shrink-0" style={{ backgroundColor: tag.color }} />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{tag.name}</p>
                    <p className="text-[10px] text-muted-foreground">{tag.category} · {getTagUsageCount(tag.id)} used</p>
                  </div>
                  <Button
                    variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100"
                    onClick={(e) => { e.stopPropagation(); if (confirm("Delete tag?")) deleteTagMutation.mutate(tag.id); }}
                  >
                    <Trash2 className="h-3 w-3 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* SEGMENTS TAB */}
        <TabsContent value="segments" className="space-y-4 mt-4">
          <div className="flex justify-end">
            <Button onClick={openNewSegment} className="gap-2"><Plus className="h-4 w-4" /> New Segment</Button>
          </div>

          {segmentsLoading ? (
            <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
          ) : !segments?.length ? (
            <div className="text-center py-12 text-muted-foreground">
              <Filter className="h-10 w-10 mx-auto mb-3 opacity-30" />
              <p>No segments yet. Create smart lists to target specific groups.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {segments.map((seg) => (
                <div
                  key={seg.id}
                  className="group flex items-start gap-3 p-4 rounded-xl border border-border/60 bg-card hover:border-primary/30 transition-all cursor-pointer"
                  onClick={() => { setEditingSegment({ ...seg }); setShowSegmentDialog(true); }}
                >
                  <Hash className="h-4 w-4 mt-0.5 text-primary" />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">{seg.name}</span>
                      <Badge variant="outline" className="text-[10px]">{seg.entity_type}</Badge>
                      {seg.is_dynamic && <Badge variant="secondary" className="text-[10px]">Dynamic</Badge>}
                    </div>
                    {seg.description && <p className="text-xs text-muted-foreground mt-1">{seg.description}</p>}
                    <div className="flex gap-1.5 mt-2 flex-wrap">
                      {seg.filters.map((f: any, i: number) => (
                        <Badge key={i} variant="outline" className="text-[10px]">
                          {f.field} {f.operator} "{f.value}"
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <Button
                    variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100"
                    onClick={(e) => { e.stopPropagation(); if (confirm("Delete segment?")) deleteSegmentMutation.mutate(seg.id); }}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Tag Dialog */}
      <Dialog open={showTagDialog} onOpenChange={(o) => { if (!o) { setShowTagDialog(false); setEditingTag(null); } }}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editingTag?.id ? "Edit Tag" : "New Tag"}</DialogTitle></DialogHeader>
          {editingTag && (
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">Name</label>
                <Input value={editingTag.name} onChange={(e) => setEditingTag({ ...editingTag, name: e.target.value })} placeholder="VIP Client" />
              </div>
              <div>
                <label className="text-sm font-medium">Category</label>
                <Select value={editingTag.category} onValueChange={(v) => setEditingTag({ ...editingTag, category: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {TAG_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium">Color</label>
                <div className="flex gap-2 mt-1">
                  {TAG_COLORS.map((c) => (
                    <button
                      key={c}
                      className={`w-7 h-7 rounded-full border-2 transition-all ${editingTag.color === c ? "border-foreground scale-110" : "border-transparent"}`}
                      style={{ backgroundColor: c }}
                      onClick={() => setEditingTag({ ...editingTag, color: c })}
                    />
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium">Description</label>
                <Input value={editingTag.description || ""} onChange={(e) => setEditingTag({ ...editingTag, description: e.target.value })} placeholder="Optional description..." />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowTagDialog(false)}>Cancel</Button>
            <Button onClick={() => editingTag && saveTagMutation.mutate(editingTag)} disabled={!editingTag?.name.trim() || saveTagMutation.isPending}>
              {saveTagMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Segment Dialog */}
      <Dialog open={showSegmentDialog} onOpenChange={(o) => { if (!o) { setShowSegmentDialog(false); setEditingSegment(null); } }}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editingSegment?.id ? "Edit Segment" : "New Segment"}</DialogTitle></DialogHeader>
          {editingSegment && (
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">Name</label>
                <Input value={editingSegment.name} onChange={(e) => setEditingSegment({ ...editingSegment, name: e.target.value })} placeholder="Restaurant Owners in Texas" />
              </div>
              <div>
                <label className="text-sm font-medium">Description</label>
                <Textarea value={editingSegment.description || ""} onChange={(e) => setEditingSegment({ ...editingSegment, description: e.target.value })} placeholder="Contacts matching..." rows={2} />
              </div>
              <div>
                <label className="text-sm font-medium">Entity Type</label>
                <Select value={editingSegment.entity_type} onValueChange={(v) => setEditingSegment({ ...editingSegment, entity_type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="contact">Contacts</SelectItem>
                    <SelectItem value="lead">Leads</SelectItem>
                    <SelectItem value="deal">Deals</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium">Filters</label>
                  <Button variant="outline" size="sm" onClick={addFilter} className="gap-1 text-xs">
                    <Plus className="h-3 w-3" /> Add Filter
                  </Button>
                </div>
                {editingSegment.filters.length === 0 && (
                  <p className="text-xs text-muted-foreground">No filters — this segment will match all records.</p>
                )}
                <div className="space-y-2">
                  {editingSegment.filters.map((f, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <Input
                        value={f.field}
                        onChange={(e) => updateFilter(i, "field", e.target.value)}
                        placeholder="industry"
                        className="flex-1"
                      />
                      <Select value={f.operator} onValueChange={(v) => updateFilter(i, "operator", v)}>
                        <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="equals">equals</SelectItem>
                          <SelectItem value="contains">contains</SelectItem>
                          <SelectItem value="starts_with">starts with</SelectItem>
                          <SelectItem value="gt">greater than</SelectItem>
                          <SelectItem value="lt">less than</SelectItem>
                          <SelectItem value="is_empty">is empty</SelectItem>
                          <SelectItem value="is_not_empty">is not empty</SelectItem>
                        </SelectContent>
                      </Select>
                      <Input
                        value={f.value}
                        onChange={(e) => updateFilter(i, "value", e.target.value)}
                        placeholder="restaurant"
                        className="flex-1"
                      />
                      <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => removeFilter(i)}>
                        <X className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowSegmentDialog(false)}>Cancel</Button>
            <Button onClick={() => editingSegment && saveSegmentMutation.mutate(editingSegment)} disabled={!editingSegment?.name.trim() || saveSegmentMutation.isPending}>
              {saveSegmentMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Save Segment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
