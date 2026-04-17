import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { CheckCircle2, Send, Loader2 } from "lucide-react";

interface EscalationResolveDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  escalation: {
    id: string;
    original_message?: string;
    client_profiles?: { contact_name?: string; business_name?: string } | null;
    conversation_context?: any;
  };
  aiDraft: string | null;
}

export default function EscalationResolveDialog({
  open,
  onOpenChange,
  escalation,
  aiDraft,
}: EscalationResolveDialogProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [resolutionText, setResolutionText] = useState(aiDraft || "");
  const [sendToClient, setSendToClient] = useState(true);
  const [createTask, setCreateTask] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");

  const clientName =
    escalation.client_profiles?.contact_name ||
    escalation.client_profiles?.business_name ||
    "Unknown Client";

  const resolveMutation = useMutation({
    mutationFn: async (sendMessage: boolean) => {
      const body: Record<string, any> = {
        escalation_id: escalation.id,
        resolution_text: resolutionText,
        send_to_client: sendMessage,
        resolved_by: user?.email || "admin",
      };

      if (createTask && taskTitle.trim()) {
        body.create_task = {
          title: taskTitle.trim(),
          description: escalation.original_message?.substring(0, 200) || "",
          priority: 2,
        };
      }

      const { data, error } = await supabase.functions.invoke(
        "escalation-resolve",
        { body }
      );

      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || "Resolution failed");
      return data;
    },
    onSuccess: (data, sendMessage) => {
      queryClient.invalidateQueries({ queryKey: ["escalations-page"] });
      queryClient.invalidateQueries({ queryKey: ["pending-escalation-count"] });
      toast({
        title: "Escalation resolved",
        description: sendMessage
          ? "Response sent to client via iMessage"
          : "Resolved without sending a response",
      });
      onOpenChange(false);
    },
    onError: (err: any) => {
      toast({
        title: "Failed to resolve",
        description: err.message || "Something went wrong",
        variant: "destructive",
      });
    },
  });

  // Reset form when dialog opens
  const handleOpenChange = (isOpen: boolean) => {
    if (isOpen) {
      setResolutionText(aiDraft || "");
      setSendToClient(true);
      setCreateTask(false);
      setTaskTitle("");
    }
    onOpenChange(isOpen);
  };

  const isPending = resolveMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Resolve Escalation</DialogTitle>
          <DialogDescription>
            Respond to {clientName}'s message and resolve this escalation.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* Original message preview */}
          <div className="rounded-md bg-muted/50 p-3 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">{clientName}:</span>{" "}
            {escalation.original_message?.substring(0, 200)}
            {(escalation.original_message?.length || 0) > 200 ? "…" : ""}
          </div>

          {/* Resolution text */}
          <div className="space-y-2">
            <Label htmlFor="resolution">Your response</Label>
            <Textarea
              id="resolution"
              value={resolutionText}
              onChange={(e) => setResolutionText(e.target.value)}
              placeholder="Type your response to the client…"
              rows={4}
              className="resize-none"
            />
          </div>

          {/* Send toggle */}
          <div className="flex items-center justify-between rounded-md border border-border/50 p-3">
            <div>
              <p className="text-sm font-medium">Send via iMessage</p>
              <p className="text-xs text-muted-foreground">
                Deliver this response directly to the client
              </p>
            </div>
            <Switch checked={sendToClient} onCheckedChange={setSendToClient} />
          </div>

          {/* Task toggle */}
          <div className="space-y-2">
            <div className="flex items-center justify-between rounded-md border border-border/50 p-3">
              <div>
                <p className="text-sm font-medium">Create follow-up task</p>
                <p className="text-xs text-muted-foreground">
                  Track a to-do related to this escalation
                </p>
              </div>
              <Switch checked={createTask} onCheckedChange={setCreateTask} />
            </div>
            {createTask && (
              <Input
                placeholder="Task title, e.g. Follow up on referral pricing"
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
              />
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between pt-2">
            <Button
              variant="ghost"
              size="sm"
              className="text-xs text-muted-foreground"
              onClick={() => resolveMutation.mutate(false)}
              disabled={isPending}
            >
              Resolve without responding
            </Button>
            <Button
              onClick={() => resolveMutation.mutate(sendToClient)}
              disabled={isPending || (!resolutionText.trim() && sendToClient)}
              className="gap-2"
            >
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : sendToClient ? (
                <Send className="h-4 w-4" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              {sendToClient ? "Send & Resolve" : "Resolve"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
