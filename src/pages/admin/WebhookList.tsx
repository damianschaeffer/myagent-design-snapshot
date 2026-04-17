import { RefreshCw, Trash2, AlertCircle } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

const WebhookList = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [webhookToDelete, setWebhookToDelete] = useState<string | null>(null);
  const [selectedPayload, setSelectedPayload] = useState<object | null>(null);
  const [payloadDialogOpen, setPayloadDialogOpen] = useState(false);

  const { data: webhooks = [], isLoading } = useQuery({
    queryKey: ["failed-webhooks"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("failed_webhooks")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data;
    },
  });

  const retryMutation = useMutation({
    mutationFn: async (webhookId: string) => {
      const { data, error } = await supabase.functions.invoke("ghl-webhook", {
        body: { action: "retry", webhookId },
      });

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["failed-webhooks"] });
      toast({
        title: data.success ? "Retry Successful" : "Retry Failed",
        description: data.success
          ? "Webhook was successfully retried and removed from failed list."
          : data.error || "Failed to retry webhook.",
        variant: data.success ? "default" : "destructive",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to retry webhook: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  const retryAllMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke(
        "retry-failed-webhooks"
      );

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["failed-webhooks"] });
      toast({
        title: "Batch Retry Complete",
        description: `Processed: ${data.processed}, Succeeded: ${data.succeeded}, Failed: ${data.failed}`,
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to retry webhooks: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("failed_webhooks")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["failed-webhooks"] });
      toast({
        title: "Webhook Deleted",
        description: "Failed webhook entry has been removed.",
      });
      setDeleteDialogOpen(false);
      setWebhookToDelete(null);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete webhook entry.",
        variant: "destructive",
      });
    },
  });

  const handleDeleteClick = (id: string) => {
    setWebhookToDelete(id);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (webhookToDelete) {
      deleteMutation.mutate(webhookToDelete);
    }
  };

  const handleViewPayload = (payload: object) => {
    setSelectedPayload(payload);
    setPayloadDialogOpen(true);
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "Never";
    return format(new Date(dateString), "MMM d, yyyy HH:mm:ss");
  };

  if (isLoading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <p className="text-muted-foreground">Loading webhooks...</p>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">Failed Webhooks</h1>
          <p className="text-muted-foreground">
            Monitor and retry failed webhook deliveries
          </p>
        </div>
        <Button
          onClick={() => retryAllMutation.mutate()}
          disabled={retryAllMutation.isPending || webhooks.length === 0}
          className="btn-gradient"
        >
          <RefreshCw
            className={`mr-2 h-4 w-4 ${retryAllMutation.isPending ? "animate-spin" : ""}`}
          />
          Retry All
        </Button>
      </div>

      {webhooks.length === 0 ? (
        <Card className="glass-card p-12 text-center">
          <AlertCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-semibold mb-2">No Failed Webhooks</h3>
          <p className="text-muted-foreground">
            All webhook deliveries have been successful. Check back later if
            issues arise.
          </p>
        </Card>
      ) : (
        <Card className="glass-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Destination</TableHead>
                <TableHead>Payload</TableHead>
                <TableHead>Error</TableHead>
                <TableHead className="text-center">Retries</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Last Retry</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {webhooks.map((webhook) => (
                <TableRow key={webhook.id}>
                  <TableCell>
                    <Badge variant="outline">{webhook.destination}</Badge>
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleViewPayload(webhook.payload as object)}
                      className="text-xs"
                    >
                      View JSON
                    </Button>
                  </TableCell>
                  <TableCell className="max-w-[200px]">
                    <span className="text-sm text-destructive truncate block">
                      {webhook.error_message || "Unknown error"}
                    </span>
                    {webhook.status_code && (
                      <Badge variant="destructive" className="mt-1">
                        {webhook.status_code}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge
                      variant={
                        (webhook.retry_count || 0) >= 5
                          ? "destructive"
                          : "secondary"
                      }
                    >
                      {webhook.retry_count || 0}/5
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {formatDate(webhook.created_at)}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {formatDate(webhook.last_retry_at)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => retryMutation.mutate(webhook.id)}
                        disabled={
                          retryMutation.isPending ||
                          (webhook.retry_count || 0) >= 5
                        }
                      >
                        <RefreshCw
                          className={`h-4 w-4 ${retryMutation.isPending ? "animate-spin" : ""}`}
                        />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteClick(webhook.id)}
                        className="hover:bg-destructive hover:text-destructive-foreground"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Failed Webhook?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove this failed webhook entry. The
              original request will not be retried.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-destructive hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Payload View Dialog */}
      <Dialog open={payloadDialogOpen} onOpenChange={setPayloadDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>Webhook Payload</DialogTitle>
          </DialogHeader>
          <pre className="bg-muted p-4 rounded-lg overflow-auto text-sm">
            {JSON.stringify(selectedPayload, null, 2)}
          </pre>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default WebhookList;
