import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Loader2, Package, Star, FlaskConical, Globe, Lock, Tag,
} from "lucide-react";
import { toast } from "sonner";

const PRICE_TIERS = ["free", "starter", "pro", "enterprise"];

const INDUSTRY_TAGS = [
  "Insurance", "Real Estate", "Healthcare", "Legal", "Finance",
  "SaaS", "E-commerce", "Automotive", "Home Services", "General",
];

export default function TemplateMarketplace() {
  const queryClient = useQueryClient();
  const [showPackage, setShowPackage] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<any>(null);
  const [packageName, setPackageName] = useState("");
  const [packageDesc, setPackageDesc] = useState("");
  const [packageTags, setPackageTags] = useState<string[]>([]);
  const [packagePrice, setPackagePrice] = useState("free");

  // All template packages
  const { data: packages = [], isLoading } = useQuery({
    queryKey: ["template-packages"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("call_template_packages")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    refetchInterval: 30000,
  });

  // Templates eligible for packaging (score >= 85 AND 20+ runs)
  const { data: eligibleTemplates = [] } = useQuery({
    queryKey: ["eligible-templates"],
    queryFn: async () => {
      const { data: templates, error } = await (supabase as any)
        .from("call_templates")
        .select("*")
        .gte("quality_score", 85)
        .eq("status", "active");
      if (error) throw error;
      if (!templates?.length) return [];

      // Count test runs per slug
      const { data: runs } = await (supabase as any)
        .from("call_test_runs")
        .select("template_slug");

      const runCounts: Record<string, number> = {};
      (runs || []).forEach((r: any) => {
        runCounts[r.template_slug] = (runCounts[r.template_slug] || 0) + 1;
      });

      return templates.filter((t: any) => (runCounts[t.slug] || 0) >= 20);
    },
  });

  const publishMutation = useMutation({
    mutationFn: async (pkg: { id: string; is_published: boolean }) => {
      const { error } = await (supabase as any)
        .from("call_template_packages")
        .update({ is_published: pkg.is_published, updated_at: new Date().toISOString() })
        .eq("id", pkg.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["template-packages"] });
      toast.success("Package updated");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const createPackageMutation = useMutation({
    mutationFn: async () => {
      const { error } = await (supabase as any)
        .from("call_template_packages")
        .insert({
          template_slug: selectedTemplate.slug,
          name: packageName,
          description: packageDesc,
          industry_tags: packageTags,
          price_tier: packagePrice,
          is_published: false,
          quality_score: selectedTemplate.quality_score,
        });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["template-packages"] });
      setShowPackage(false);
      resetForm();
      toast.success("Template packaged successfully");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const resetForm = () => {
    setSelectedTemplate(null);
    setPackageName("");
    setPackageDesc("");
    setPackageTags([]);
    setPackagePrice("free");
  };

  const toggleTag = (tag: string) => {
    setPackageTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Template Marketplace</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Package and distribute proven call templates
          </p>
        </div>
      </div>

      {/* Eligible Templates for Packaging */}
      {eligibleTemplates.length > 0 && (
        <Card className="p-5 border-slate-700/60 bg-slate-900/50">
          <h3 className="font-semibold mb-3">Eligible for Packaging</h3>
          <p className="text-xs text-muted-foreground mb-4">
            Templates with quality score 85+ and 20+ test runs
          </p>
          <div className="space-y-2">
            {eligibleTemplates.map((tpl: any) => (
              <div
                key={tpl.id}
                className="flex items-center justify-between p-3 rounded-lg border border-slate-700/60 bg-slate-800/30"
              >
                <div className="flex items-center gap-3">
                  <Package className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <span className="font-medium text-sm">{tpl.name}</span>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Star className="h-3 w-3 text-yellow-500" />
                        {tpl.quality_score}%
                      </span>
                    </div>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-1"
                  onClick={() => {
                    setSelectedTemplate(tpl);
                    setPackageName(tpl.name);
                    setShowPackage(true);
                  }}
                >
                  <Package className="h-3.5 w-3.5" /> Package
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Published / Unpublished Packages */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : packages.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <Package className="h-10 w-10 mx-auto mb-3 opacity-40" />
          <p className="text-lg font-medium">No template packages yet</p>
          <p className="text-sm mt-1">Package eligible templates to make them available in the marketplace.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {packages.map((pkg: any) => (
            <Card key={pkg.id} className="p-5 border-slate-700/60 bg-slate-900/50">
              <div className="flex items-start justify-between">
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-lg">{pkg.name}</h3>
                    {pkg.is_published ? (
                      <Badge variant="outline" className="text-xs bg-green-500/10 text-green-400 border-green-500/20">
                        <Globe className="h-3 w-3 mr-1" /> Published
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-xs bg-slate-500/10 text-slate-400 border-slate-500/20">
                        <Lock className="h-3 w-3 mr-1" /> Unpublished
                      </Badge>
                    )}
                    <Badge variant="outline" className="text-xs">{pkg.price_tier}</Badge>
                  </div>
                  {pkg.description && (
                    <p className="text-sm text-muted-foreground">{pkg.description}</p>
                  )}
                  <div className="flex items-center gap-2 flex-wrap mt-2">
                    {(pkg.industry_tags || []).map((tag: string) => (
                      <Badge key={tag} variant="secondary" className="text-xs gap-1">
                        <Tag className="h-3 w-3" /> {tag}
                      </Badge>
                    ))}
                  </div>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground pt-1">
                    <span>Template: {pkg.template_slug}</span>
                    {pkg.quality_score != null && (
                      <span className="flex items-center gap-1">
                        <Star className="h-3 w-3 text-yellow-500" />
                        {pkg.quality_score}%
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs text-muted-foreground">
                    {pkg.is_published ? "Published" : "Draft"}
                  </span>
                  <Switch
                    checked={pkg.is_published ?? false}
                    onCheckedChange={(checked) =>
                      publishMutation.mutate({ id: pkg.id, is_published: checked })
                    }
                  />
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Package Template Dialog */}
      <Dialog open={showPackage} onOpenChange={(open) => { if (!open) { setShowPackage(false); resetForm(); } }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Package Template</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Package Name</label>
              <Input
                value={packageName}
                onChange={(e) => setPackageName(e.target.value)}
                placeholder="Insurance Qualifier Pro"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Description</label>
              <Textarea
                value={packageDesc}
                onChange={(e) => setPackageDesc(e.target.value)}
                placeholder="A high-converting insurance qualification call template..."
                rows={3}
              />
            </div>
            <div>
              <label className="text-sm font-medium">Industry Tags</label>
              <div className="flex flex-wrap gap-2 mt-2">
                {INDUSTRY_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                      packageTags.includes(tag)
                        ? "bg-primary/20 text-primary border-primary/40"
                        : "bg-slate-800/50 text-muted-foreground border-slate-700 hover:border-slate-500"
                    }`}
                    onClick={() => toggleTag(tag)}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-sm font-medium">Price Tier</label>
              <Select value={packagePrice} onValueChange={setPackagePrice}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PRICE_TIERS.map((tier) => (
                    <SelectItem key={tier} value={tier}>
                      {tier.charAt(0).toUpperCase() + tier.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setShowPackage(false); resetForm(); }}>Cancel</Button>
            <Button
              onClick={() => createPackageMutation.mutate()}
              disabled={!packageName.trim() || createPackageMutation.isPending}
            >
              {createPackageMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Package Template
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
