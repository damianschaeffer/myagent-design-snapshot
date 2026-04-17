import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Link2, Loader2, Check, AlertCircle, Globe, Layers, Calendar } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

interface KnowledgeUrlScraperProps {
  agentId: string;
  onSuccess: () => void;
}

type ScrapeMode = 'single' | 'crawl' | 'map';

const KnowledgeUrlScraper = ({ agentId, onSuccess }: KnowledgeUrlScraperProps) => {
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("general");
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);
  
  // Advanced options
  const [mode, setMode] = useState<ScrapeMode>('single');
  const [maxPages, setMaxPages] = useState("20");
  const [maxDepth, setMaxDepth] = useState("3");
  const [includePaths, setIncludePaths] = useState("");
  const [excludePaths, setExcludePaths] = useState("/admin,/api,/login,/auth");
  const [scrapeFrequency, setScrapeFrequency] = useState("manual");

  const handleScrape = async () => {
    if (!url.trim()) {
      toast({ title: "Error", description: "Please enter a URL", variant: "destructive" });
      return;
    }

    // Basic URL validation
    try {
      new URL(url.startsWith('http') ? url : `https://${url}`);
    } catch {
      toast({ title: "Error", description: "Please enter a valid URL", variant: "destructive" });
      return;
    }

    setIsLoading(true);
    setResult(null);

    try {
      const crawlOptions = mode !== 'single' ? {
        max_pages: parseInt(maxPages) || 20,
        max_depth: parseInt(maxDepth) || 3,
        include_paths: includePaths.trim() ? includePaths.split(',').map(p => p.trim()) : undefined,
        exclude_paths: excludePaths.trim() ? excludePaths.split(',').map(p => p.trim()) : undefined,
      } : undefined;

      const { data, error } = await supabase.functions.invoke("firecrawl-scrape", {
        body: {
          url,
          agent_id: agentId,
          title: title.trim() || undefined,
          category,
          is_shared: false,
          mode,
          crawl_options: crawlOptions,
          scrape_frequency: scrapeFrequency,
        },
      });

      if (error) throw error;

      if (data.success) {
        const message = mode === 'single' 
          ? `${data.results?.[0]?.action === "updated" ? "Updated" : "Created"} "${data.results?.[0]?.title}" (${data.results?.[0]?.word_count} words)`
          : `Processed ${data.processed} of ${data.total_pages} pages`;

        setResult({ success: true, message });

        toast({
          title: "Scrape Complete",
          description: message,
        });

        // Reset form
        setUrl("");
        setTitle("");
        onSuccess();
        
        // Close dialog after short delay
        setTimeout(() => {
          setIsOpen(false);
          setResult(null);
        }, 2000);
      } else {
        throw new Error(data.error || 'Scrape failed');
      }

    } catch (error) {
      console.error("Scrape error:", error);
      const message = error instanceof Error ? error.message : "Failed to scrape URL";
      setResult({ success: false, message });
      toast({ title: "Scrape Failed", description: message, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="h-6 text-xs px-2 gap-1">
          <Link2 className="h-3 w-3" />
          URL
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Globe className="h-5 w-5" />
            Scrape Website
            <Badge variant="secondary" className="ml-2 text-xs">Powered by Firecrawl</Badge>
          </DialogTitle>
        </DialogHeader>
        
        <Tabs value={mode} onValueChange={(v) => setMode(v as ScrapeMode)} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="single" className="text-xs">
              <Link2 className="h-3 w-3 mr-1" />
              Single Page
            </TabsTrigger>
            <TabsTrigger value="crawl" className="text-xs">
              <Layers className="h-3 w-3 mr-1" />
              Crawl Site
            </TabsTrigger>
            <TabsTrigger value="map" className="text-xs">
              <Globe className="h-3 w-3 mr-1" />
              Map & Scrape
            </TabsTrigger>
          </TabsList>

          <div className="mt-4 space-y-4">
            <div>
              <Label className="text-sm font-medium">Website URL</Label>
              <Input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com"
                className="mt-1"
                disabled={isLoading}
              />
              <p className="text-xs text-muted-foreground mt-1">
                {mode === 'single' && "Scrapes this single page with full JavaScript rendering"}
                {mode === 'crawl' && "Recursively crawls from this URL following links"}
                {mode === 'map' && "Discovers all URLs on the site, then scrapes each"}
              </p>
            </div>

            <TabsContent value="single" className="mt-0 space-y-4">
              <div>
                <Label className="text-sm font-medium">Custom Title (Optional)</Label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="AI will generate title if empty"
                  className="mt-1"
                  disabled={isLoading}
                />
              </div>
            </TabsContent>

            <TabsContent value="crawl" className="mt-0 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-sm font-medium">Max Pages</Label>
                  <Input
                    type="number"
                    value={maxPages}
                    onChange={(e) => setMaxPages(e.target.value)}
                    placeholder="20"
                    className="mt-1"
                    disabled={isLoading}
                    min="1"
                    max="100"
                  />
                </div>
                <div>
                  <Label className="text-sm font-medium">Max Depth</Label>
                  <Input
                    type="number"
                    value={maxDepth}
                    onChange={(e) => setMaxDepth(e.target.value)}
                    placeholder="3"
                    className="mt-1"
                    disabled={isLoading}
                    min="1"
                    max="10"
                  />
                </div>
              </div>
              <div>
                <Label className="text-sm font-medium">Exclude Paths (comma-separated)</Label>
                <Input
                  value={excludePaths}
                  onChange={(e) => setExcludePaths(e.target.value)}
                  placeholder="/admin, /api, /login"
                  className="mt-1"
                  disabled={isLoading}
                />
              </div>
            </TabsContent>

            <TabsContent value="map" className="mt-0 space-y-4">
              <div>
                <Label className="text-sm font-medium">Max Pages to Scrape</Label>
                <Input
                  type="number"
                  value={maxPages}
                  onChange={(e) => setMaxPages(e.target.value)}
                  placeholder="50"
                  className="mt-1"
                  disabled={isLoading}
                  min="1"
                  max="100"
                />
              </div>
              <div>
                <Label className="text-sm font-medium">Include Paths (comma-separated, optional)</Label>
                <Input
                  value={includePaths}
                  onChange={(e) => setIncludePaths(e.target.value)}
                  placeholder="/docs, /blog, /products"
                  className="mt-1"
                  disabled={isLoading}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Leave empty to scrape all discovered pages
                </p>
              </div>
              <div>
                <Label className="text-sm font-medium">Exclude Paths (comma-separated)</Label>
                <Input
                  value={excludePaths}
                  onChange={(e) => setExcludePaths(e.target.value)}
                  placeholder="/admin, /api, /login"
                  className="mt-1"
                  disabled={isLoading}
                />
              </div>
            </TabsContent>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-sm font-medium">Category</Label>
                <Select value={category} onValueChange={setCategory} disabled={isLoading}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="general">General</SelectItem>
                    <SelectItem value="faq">FAQ</SelectItem>
                    <SelectItem value="product">Product</SelectItem>
                    <SelectItem value="process">Process</SelectItem>
                    <SelectItem value="objection">Objection Handling</SelectItem>
                    <SelectItem value="preference">Customer Preference</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm font-medium flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  Auto-Refresh
                </Label>
                <Select value={scrapeFrequency} onValueChange={setScrapeFrequency} disabled={isLoading}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="manual">Manual Only</SelectItem>
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {result && (
              <div className={`p-3 rounded-lg flex items-start gap-2 ${result.success ? "bg-green-500/10 text-green-600" : "bg-red-500/10 text-red-600"}`}>
                {result.success ? <Check className="h-4 w-4 mt-0.5" /> : <AlertCircle className="h-4 w-4 mt-0.5" />}
                <span className="text-sm">{result.message}</span>
              </div>
            )}
          </div>
        </Tabs>

        <DialogFooter>
          <Button variant="outline" onClick={() => setIsOpen(false)} disabled={isLoading}>
            Cancel
          </Button>
          <Button onClick={handleScrape} disabled={isLoading || !url.trim()}>
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                {mode === 'single' ? 'Scraping...' : 'Crawling...'}
              </>
            ) : (
              <>
                {mode === 'single' ? <Link2 className="h-4 w-4 mr-2" /> : <Layers className="h-4 w-4 mr-2" />}
                {mode === 'single' ? 'Scrape Page' : mode === 'crawl' ? 'Start Crawl' : 'Map & Scrape'}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default KnowledgeUrlScraper;
