import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { RefreshCw, Check, X, Clock, Loader2, Download, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";

interface GHLSyncLogsProps {
  agentId: string;
}

export default function GHLSyncLogs({ agentId }: GHLSyncLogsProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [expandedLog, setExpandedLog] = useState<string | null>(null);

  const { data: logs, isLoading, refetch } = useQuery({
    queryKey: ["ghl-sync-logs", agentId, statusFilter],
    queryFn: async () => {
      let query = supabase
        .from("ghl_sync_logs")
        .select("*")
        .eq("agent_id", agentId)
        .order("created_at", { ascending: false })
        .limit(50);

      if (statusFilter !== "all") {
        query = query.eq("status", statusFilter);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    },
  });

  const retryMutation = useMutation({
    mutationFn: async (logId: string) => {
      const log = logs?.find(l => l.id === logId);
      if (!log) throw new Error("Log not found");

      const payload = log.request_payload as any;
      // Re-trigger the sync
      const { error } = await supabase.functions.invoke("sync-to-ghl", {
        body: {
          conversationId: log.conversation_id,
          agentId: log.agent_id,
          contactData: payload?.contactData || {},
          callAnalysis: payload?.callAnalysis,
        },
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ghl-sync-logs", agentId] });
      toast({
        title: "Sync Retried",
        description: "The sync has been re-attempted",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Retry Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "success":
        return <Badge variant="default" className="bg-green-500"><Check className="h-3 w-3 mr-1" />Success</Badge>;
      case "failed":
        return <Badge variant="destructive"><X className="h-3 w-3 mr-1" />Failed</Badge>;
      case "pending":
        return <Badge variant="secondary"><Clock className="h-3 w-3 mr-1" />Pending</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const exportLogs = () => {
    if (!logs?.length) return;
    
    const csv = [
      ["Date", "Status", "Sync Type", "Contact GHL ID", "Error"].join(","),
      ...logs.map(log => [
        format(new Date(log.created_at), "yyyy-MM-dd HH:mm:ss"),
        log.status,
        log.sync_type,
        log.contact_ghl_id || "",
        log.error_message || "",
      ].map(v => `"${v}"`).join(","))
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ghl-sync-logs-${format(new Date(), "yyyy-MM-dd")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Card className="p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-lg font-semibold">Sync History</h2>
          <p className="text-sm text-muted-foreground">
            View recent GHL synchronization activity
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-32">
              <SelectValue placeholder="Filter" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="success">Success</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="icon" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4" />
          </Button>
          <Button variant="outline" onClick={exportLogs} disabled={!logs?.length}>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : logs?.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground border border-dashed rounded-lg">
          <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p>No sync logs yet</p>
          <p className="text-xs">Logs will appear here after calls are synced to GHL</p>
        </div>
      ) : (
        <div className="space-y-2">
          {logs?.map((log) => (
            <div key={log.id} className="border rounded-lg overflow-hidden">
              <div 
                className="p-3 flex items-center justify-between cursor-pointer hover:bg-muted/30"
                onClick={() => setExpandedLog(expandedLog === log.id ? null : log.id)}
              >
                <div className="flex items-center gap-3">
                  {getStatusBadge(log.status)}
                  <span className="text-sm font-medium">{log.sync_type}</span>
                  <span className="text-sm text-muted-foreground">
                    {format(new Date(log.created_at), "MMM d, yyyy HH:mm")}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {log.status === "failed" && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        retryMutation.mutate(log.id);
                      }}
                      disabled={retryMutation.isPending}
                    >
                      <RefreshCw className="h-3 w-3 mr-1" />
                      Retry
                    </Button>
                  )}
                  {expandedLog === log.id ? (
                    <ChevronUp className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  )}
                </div>
              </div>
              
              {expandedLog === log.id && (
                <div className="p-3 bg-muted/20 border-t space-y-2">
                  {log.contact_ghl_id && (
                    <div className="text-sm">
                      <span className="text-muted-foreground">GHL Contact ID:</span>{" "}
                      <code className="bg-muted px-1 rounded">{log.contact_ghl_id}</code>
                    </div>
                  )}
                  {log.error_message && (
                    <div className="text-sm">
                      <span className="text-muted-foreground">Error:</span>{" "}
                      <span className="text-destructive">{log.error_message}</span>
                    </div>
                  )}
                  {log.request_payload && (
                    <details className="text-sm">
                      <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
                        Request Payload
                      </summary>
                      <pre className="mt-2 p-2 bg-muted rounded text-xs overflow-auto max-h-48">
                        {JSON.stringify(log.request_payload, null, 2)}
                      </pre>
                    </details>
                  )}
                  {log.response_payload && (
                    <details className="text-sm">
                      <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
                        Response Payload
                      </summary>
                      <pre className="mt-2 p-2 bg-muted rounded text-xs overflow-auto max-h-48">
                        {JSON.stringify(log.response_payload, null, 2)}
                      </pre>
                    </details>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
