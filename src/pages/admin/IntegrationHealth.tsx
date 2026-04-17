import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Wifi, WifiOff, RefreshCw, CheckCircle2, AlertTriangle, XCircle, Clock, Loader2, MessageSquare, Phone, Mail, CreditCard } from "lucide-react";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";

const PROVIDER_CONFIG: Record<string, { label: string; icon: typeof Phone; description: string }> = {
  bluebubbles: { label: "BlueBubbles", icon: MessageSquare, description: "iMessage delivery via AppleScript" },
  twilio: { label: "Twilio", icon: Phone, description: "SMS fallback & voice calls" },
  resend: { label: "Resend", icon: Mail, description: "Transactional email delivery" },
  stripe: { label: "Stripe", icon: CreditCard, description: "Payment processing & billing" },
};

const STATUS_CONFIG: Record<string, { icon: typeof CheckCircle2; color: string; bg: string; label: string }> = {
  healthy: { icon: CheckCircle2, color: "text-emerald-500", bg: "bg-emerald-500/10 border-emerald-500/20", label: "Healthy" },
  degraded: { icon: AlertTriangle, color: "text-amber-500", bg: "bg-amber-500/10 border-amber-500/20", label: "Degraded" },
  down: { icon: XCircle, color: "text-red-500", bg: "bg-red-500/10 border-red-500/20", label: "Down" },
  unknown: { icon: Clock, color: "text-muted-foreground", bg: "bg-muted/50 border-border", label: "Unknown" },
};

export default function IntegrationHealth() {
  const queryClient = useQueryClient();

  const { data: integrations, isLoading } = useQuery({
    queryKey: ["integration-health"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("integration_health")
        .select("*")
        .order("provider");
      if (error) throw error;
      return data || [];
    },
    refetchInterval: 30000,
  });

  // Check all integrations via edge function
  const checkAllMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("check-integration-health");
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["integration-health"] });
      const results = data?.results || {};
      const healthy = Object.values(results).filter((r: any) => r.status === 'healthy').length;
      const total = Object.keys(results).length;
      toast.success(`Health check complete: ${healthy}/${total} healthy`);
    },
    onError: (e) => {
      queryClient.invalidateQueries({ queryKey: ["integration-health"] });
      toast.error("Health check failed: " + e.message);
    },
  });

  // Check recent message delivery stats
  const { data: deliveryStats } = useQuery({
    queryKey: ["delivery-stats"],
    queryFn: async () => {
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

      const [smsResult, emailResult, callResult] = await Promise.all([
        supabase.from("message_delivery_logs").select("status", { count: "exact" }).gte("created_at", oneDayAgo),
        supabase.from("client_emails").select("status", { count: "exact" }).gte("created_at", oneDayAgo),
        supabase.from("calls").select("status", { count: "exact" }).gte("created_at", oneDayAgo),
      ]);

      return {
        sms: { total: smsResult.data?.length || 0, failed: smsResult.data?.filter((m: any) => m.status === "failed").length || 0 },
        email: { total: emailResult.data?.length || 0, failed: emailResult.data?.filter((e: any) => e.status === "failed").length || 0 },
        calls: { total: callResult.data?.length || 0, failed: callResult.data?.filter((c: any) => c.status === "failed").length || 0 },
      };
    },
  });

  const healthySummary = integrations?.filter((i) => i.status === "healthy").length || 0;
  const totalIntegrations = integrations?.length || 0;

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Integration Health</h1>
          <p className="text-sm text-muted-foreground">
            {healthySummary}/{totalIntegrations} integrations healthy
          </p>
        </div>
        <Button
          variant="outline"
          className="gap-2"
          onClick={() => checkAllMutation.mutate()}
          disabled={checkAllMutation.isPending}
        >
          <RefreshCw className={`h-4 w-4 ${checkAllMutation.isPending ? "animate-spin" : ""}`} />
          Check All
        </Button>
      </div>

      {/* Integration Cards */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {integrations?.map((integration) => {
            const provider = PROVIDER_CONFIG[integration.provider] || {
              label: integration.provider,
              icon: Wifi,
              description: "",
            };
            const status = STATUS_CONFIG[integration.status] || STATUS_CONFIG.unknown;
            const Icon = provider.icon;
            const StatusIcon = status.icon;

            return (
              <Card key={integration.id} className={`border ${status.bg}`}>
                <CardContent className="pt-5">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-muted/50">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold">{provider.label}</h3>
                        <Badge variant="outline" className={`text-[10px] ${status.color}`}>
                          <StatusIcon className="h-2.5 w-2.5 mr-1" />
                          {status.label}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{provider.description}</p>

                      <div className="mt-3 space-y-1 text-xs text-muted-foreground">
                        {integration.last_check_at && (
                          <p>Last check: {formatDistanceToNow(new Date(integration.last_check_at), { addSuffix: true })}</p>
                        )}
                        {integration.last_success_at && (
                          <p>Last success: {formatDistanceToNow(new Date(integration.last_success_at), { addSuffix: true })}</p>
                        )}
                        {integration.last_error && (
                          <p className="text-destructive">Error: {integration.last_error}</p>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* 24h Delivery Stats */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Last 24h Delivery Stats</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center p-3 rounded-lg bg-muted/30">
              <MessageSquare className="h-5 w-5 mx-auto mb-1 text-emerald-500" />
              <p className="text-lg font-bold">{deliveryStats?.sms.total || 0}</p>
              <p className="text-[11px] text-muted-foreground">SMS sent</p>
              {(deliveryStats?.sms.failed || 0) > 0 && (
                <Badge variant="destructive" className="text-[10px] mt-1">{deliveryStats?.sms.failed} failed</Badge>
              )}
            </div>
            <div className="text-center p-3 rounded-lg bg-muted/30">
              <Mail className="h-5 w-5 mx-auto mb-1 text-blue-500" />
              <p className="text-lg font-bold">{deliveryStats?.email.total || 0}</p>
              <p className="text-[11px] text-muted-foreground">Emails sent</p>
              {(deliveryStats?.email.failed || 0) > 0 && (
                <Badge variant="destructive" className="text-[10px] mt-1">{deliveryStats?.email.failed} failed</Badge>
              )}
            </div>
            <div className="text-center p-3 rounded-lg bg-muted/30">
              <Phone className="h-5 w-5 mx-auto mb-1 text-violet-500" />
              <p className="text-lg font-bold">{deliveryStats?.calls.total || 0}</p>
              <p className="text-[11px] text-muted-foreground">Calls</p>
              {(deliveryStats?.calls.failed || 0) > 0 && (
                <Badge variant="destructive" className="text-[10px] mt-1">{deliveryStats?.calls.failed} failed</Badge>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
