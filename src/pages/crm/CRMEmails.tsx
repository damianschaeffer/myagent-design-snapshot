import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Mail, Send, FileText, Inbox, ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { format } from "date-fns";

export default function CRMEmails() {
  const { data: emails = [], isLoading } = useQuery({
    queryKey: ["crm-emails"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("client_emails")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data || [];
    },
    refetchInterval: 30000,
  });

  const sent = emails.filter((e: any) => e.status === "sent");
  const drafts = emails.filter((e: any) => e.status === "draft");
  const received = emails.filter((e: any) => e.direction === "inbound");

  const EmailRow = ({ email }: { email: any }) => (
    <div className="flex items-start gap-3 p-3 rounded-lg hover:bg-muted/30 transition-colors border-b border-border/20 last:border-0">
      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs shrink-0">
        {email.direction === "outbound" ? <Send className="h-3 w-3" /> : <Inbox className="h-3 w-3" />}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <p className="text-sm font-medium truncate">{email.subject || "(No subject)"}</p>
          <Badge variant="outline" className="text-[10px] shrink-0">{email.status}</Badge>
        </div>
        <p className="text-xs text-muted-foreground truncate">
          {email.direction === "outbound"
            ? `To: ${email.recipient_name || email.recipient_email || "—"}`
            : `From: ${email.sender_name || email.sender_email || "—"}`}
        </p>
        {email.body_preview && (
          <p className="text-xs text-muted-foreground/70 truncate mt-0.5">{email.body_preview}</p>
        )}
      </div>
      <span className="text-[10px] text-muted-foreground shrink-0">
        {format(new Date(email.created_at), "MMM d")}
      </span>
    </div>
  );

  return (
    <div className="p-4 md:p-6 space-y-4 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold">Emails</h1>
        <p className="text-sm text-muted-foreground">{emails.length} total emails</p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Card className="p-3 border-border/50 text-center">
          <Send className="h-5 w-5 text-blue-400 mx-auto mb-1" />
          <p className="text-xl font-bold">{sent.length}</p>
          <p className="text-xs text-muted-foreground">Sent</p>
        </Card>
        <Card className="p-3 border-border/50 text-center">
          <FileText className="h-5 w-5 text-yellow-400 mx-auto mb-1" />
          <p className="text-xl font-bold">{drafts.length}</p>
          <p className="text-xs text-muted-foreground">Drafts</p>
        </Card>
        <Card className="p-3 border-border/50 text-center">
          <Inbox className="h-5 w-5 text-green-400 mx-auto mb-1" />
          <p className="text-xl font-bold">{received.length}</p>
          <p className="text-xs text-muted-foreground">Received</p>
        </Card>
      </div>

      <Card className="border-border/50">
        <Tabs defaultValue="all">
          <TabsList className="w-full border-b border-border/30 rounded-none bg-transparent px-3 pt-2">
            <TabsTrigger value="all">All ({emails.length})</TabsTrigger>
            <TabsTrigger value="sent">Sent ({sent.length})</TabsTrigger>
            <TabsTrigger value="drafts">Drafts ({drafts.length})</TabsTrigger>
          </TabsList>
          <TabsContent value="all" className="m-0">
            {emails.length === 0 && <p className="text-xs text-muted-foreground text-center py-8">No emails yet.</p>}
            {emails.map((e: any) => <EmailRow key={e.id} email={e} />)}
          </TabsContent>
          <TabsContent value="sent" className="m-0">
            {sent.length === 0 && <p className="text-xs text-muted-foreground text-center py-8">No sent emails.</p>}
            {sent.map((e: any) => <EmailRow key={e.id} email={e} />)}
          </TabsContent>
          <TabsContent value="drafts" className="m-0">
            {drafts.length === 0 && <p className="text-xs text-muted-foreground text-center py-8">No drafts.</p>}
            {drafts.map((e: any) => <EmailRow key={e.id} email={e} />)}
          </TabsContent>
        </Tabs>
      </Card>
    </div>
  );
}
