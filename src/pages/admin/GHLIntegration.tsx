import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Plug, Map, GitBranch, Tag, History, Check, X, RefreshCw, Loader2, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import GHLConnectionForm from "@/components/admin/ghl/GHLConnectionForm";
import GHLFieldMapper from "@/components/admin/ghl/GHLFieldMapper";
import GHLPipelineRules from "@/components/admin/ghl/GHLPipelineRules";
import GHLTagRules from "@/components/admin/ghl/GHLTagRules";
import GHLSyncLogs from "@/components/admin/ghl/GHLSyncLogs";

export default function GHLIntegration() {
  const { agentId } = useParams();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch agent details
  const { data: agent } = useQuery({
    queryKey: ["agent", agentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("agents")
        .select("*")
        .eq("id", agentId)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!agentId,
  });

  // Fetch GHL integration
  const { data: integration, isLoading } = useQuery({
    queryKey: ["ghl-integration", agentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("ghl_integrations")
        .select("*")
        .eq("agent_id", agentId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!agentId,
  });

  // Fetch context fields for mapping
  const { data: contextFields } = useQuery({
    queryKey: ["context-fields", agentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("context_fields")
        .select("*")
        .eq("agent_id", agentId)
        .order("display_order");
      if (error) throw error;
      return data || [];
    },
    enabled: !!agentId,
  });

  if (isLoading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-6 lg:p-8">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Link to={`/admin/agents/${agentId}`}>
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <img 
              src="https://images.leadconnectorhq.com/image/f_webp/q_80/r_1200/u_https://assets.cdn.filesafe.space/46hdFOzJRVG1TH9RZgsH/media/6216c7bc3f2ba40ef0c5e8fd.png"
              alt="GoHighLevel"
              className="h-8"
            />
            GoHighLevel Integration
          </h1>
          <p className="text-muted-foreground">
            {agent?.name ? `Configure CRM sync for ${agent.name}` : 'Configure CRM sync'}
          </p>
        </div>
        {integration?.enabled && (
          <Badge variant="default" className="bg-green-500">
            <Check className="h-3 w-3 mr-1" />
            Connected
          </Badge>
        )}
      </div>

      <Tabs defaultValue="connection" className="space-y-6">
        <TabsList className="grid grid-cols-5 w-full max-w-2xl">
          <TabsTrigger value="connection" className="flex items-center gap-2">
            <Plug className="h-4 w-4" />
            <span className="hidden sm:inline">Connection</span>
          </TabsTrigger>
          <TabsTrigger value="mapping" className="flex items-center gap-2">
            <Map className="h-4 w-4" />
            <span className="hidden sm:inline">Mapping</span>
          </TabsTrigger>
          <TabsTrigger value="pipeline" className="flex items-center gap-2">
            <GitBranch className="h-4 w-4" />
            <span className="hidden sm:inline">Pipeline</span>
          </TabsTrigger>
          <TabsTrigger value="tags" className="flex items-center gap-2">
            <Tag className="h-4 w-4" />
            <span className="hidden sm:inline">Tags</span>
          </TabsTrigger>
          <TabsTrigger value="logs" className="flex items-center gap-2">
            <History className="h-4 w-4" />
            <span className="hidden sm:inline">Logs</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="connection">
          <GHLConnectionForm 
            agentId={agentId!} 
            integration={integration} 
          />
        </TabsContent>

        <TabsContent value="mapping">
          <GHLFieldMapper
            agentId={agentId!}
            integration={integration}
            contextFields={contextFields || []}
          />
        </TabsContent>

        <TabsContent value="pipeline">
          <GHLPipelineRules
            agentId={agentId!}
            integration={integration}
          />
        </TabsContent>

        <TabsContent value="tags">
          <GHLTagRules
            agentId={agentId!}
            integration={integration}
          />
        </TabsContent>

        <TabsContent value="logs">
          <GHLSyncLogs agentId={agentId!} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
