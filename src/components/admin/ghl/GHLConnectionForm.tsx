import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, X, Loader2, Eye, EyeOff, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface GHLConnectionFormProps {
  agentId: string;
  integration: any;
}

export default function GHLConnectionForm({ agentId, integration }: GHLConnectionFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [apiKey, setApiKey] = useState(integration?.api_key || "");
  const [locationId, setLocationId] = useState(integration?.location_id || "");
  const [enabled, setEnabled] = useState(integration?.enabled || false);
  const [showApiKey, setShowApiKey] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<"idle" | "testing" | "success" | "error">("idle");
  const [locationInfo, setLocationInfo] = useState<any>(null);

  const testConnectionMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("test-ghl-connection", {
        body: { apiKey, locationId },
      });
      if (error) throw error;
      if (!data.success) throw new Error(data.error);
      return data;
    },
    onSuccess: (data) => {
      setConnectionStatus("success");
      setLocationInfo(data.location);
      toast({
        title: "Connection Successful",
        description: `Connected to ${data.location?.name || "GoHighLevel"}`,
      });
    },
    onError: (error: any) => {
      setConnectionStatus("error");
      toast({
        title: "Connection Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const saveIntegrationMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        agent_id: agentId,
        api_key: apiKey,
        location_id: locationId,
        enabled,
      };

      if (integration?.id) {
        const { error } = await supabase
          .from("ghl_integrations")
          .update(payload)
          .eq("id", integration.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("ghl_integrations")
          .insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ghl-integration", agentId] });
      toast({
        title: "Settings Saved",
        description: "GHL integration settings have been updated",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error Saving",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleTestConnection = () => {
    if (!apiKey || !locationId) {
      toast({
        title: "Missing Fields",
        description: "Please enter both API Key and Location ID",
        variant: "destructive",
      });
      return;
    }
    setConnectionStatus("testing");
    testConnectionMutation.mutate();
  };

  return (
    <Card className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Connection Settings</h2>
          <p className="text-sm text-muted-foreground">
            Configure your GoHighLevel API credentials
          </p>
        </div>
        <a 
          href="https://marketplace.gohighlevel.com/oauth/chooselocation" 
          target="_blank" 
          rel="noopener noreferrer"
          className="text-sm text-primary hover:underline flex items-center gap-1"
        >
          Get API Key
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="apiKey">API Key</Label>
          <div className="relative">
            <Input
              id="apiKey"
              type={showApiKey ? "text" : "password"}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Enter your GoHighLevel API key"
              className="pr-10"
            />
            <button
              type="button"
              onClick={() => setShowApiKey(!showApiKey)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <p className="text-xs text-muted-foreground">
            Your API key is stored securely and never exposed
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="locationId">Location ID</Label>
          <Input
            id="locationId"
            value={locationId}
            onChange={(e) => setLocationId(e.target.value)}
            placeholder="Enter your GHL Location ID"
          />
          <p className="text-xs text-muted-foreground">
            Find this in GHL Settings → Business Profile → Location ID
          </p>
        </div>

        <div className="flex items-center gap-4">
          <Button 
            onClick={handleTestConnection}
            variant="outline"
            disabled={testConnectionMutation.isPending || !apiKey || !locationId}
          >
            {testConnectionMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Testing...
              </>
            ) : (
              "Test Connection"
            )}
          </Button>

          {connectionStatus === "success" && (
            <Badge variant="default" className="bg-green-500">
              <Check className="h-3 w-3 mr-1" />
              Connected to {locationInfo?.name}
            </Badge>
          )}
          {connectionStatus === "error" && (
            <Badge variant="destructive">
              <X className="h-3 w-3 mr-1" />
              Connection Failed
            </Badge>
          )}
        </div>
      </div>

      <div className="border-t pt-4">
        <div className="flex items-center justify-between">
          <div>
            <Label htmlFor="enabled">Enable Integration</Label>
            <p className="text-sm text-muted-foreground">
              Automatically sync contacts after each call
            </p>
          </div>
          <Switch
            id="enabled"
            checked={enabled}
            onCheckedChange={setEnabled}
          />
        </div>
      </div>

      <div className="flex justify-end gap-3">
        <Button
          onClick={() => saveIntegrationMutation.mutate()}
          disabled={saveIntegrationMutation.isPending}
        >
          {saveIntegrationMutation.isPending ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Saving...
            </>
          ) : (
            "Save Settings"
          )}
        </Button>
      </div>
    </Card>
  );
}
