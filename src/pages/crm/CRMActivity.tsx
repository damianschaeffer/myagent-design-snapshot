import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Activity, Phone, Mail, Calendar, FileText, MessageSquare, DollarSign } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

const typeIcon: Record<string, any> = {
  call: Phone, email: Mail, meeting: Calendar, note: FileText,
  message: MessageSquare, deal_update: DollarSign,
};

const typeColor: Record<string, string> = {
  call: "bg-green-500/20 text-green-400",
  email: "bg-blue-500/20 text-blue-400",
  meeting: "bg-purple-500/20 text-purple-400",
  note: "bg-yellow-500/20 text-yellow-400",
  message: "bg-cyan-500/20 text-cyan-400",
  deal_update: "bg-orange-500/20 text-orange-400",
};

export default function CRMActivity() {
  const { data: activities = [], isLoading } = useQuery({
    queryKey: ["crm-activity-feed"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("activities")
        .select("*, leads(first_name, last_name, business_name), deals(title)")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data || [];
    },
    refetchInterval: 15000,
  });

  return (
    <div className="p-4 md:p-6 space-y-4 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold">Activity Feed</h1>
        <p className="text-sm text-muted-foreground">All agent and CRM activity in one stream</p>
      </div>

      <div className="relative">
        {/* Timeline line */}
        <div className="absolute left-5 top-0 bottom-0 w-px bg-border/50" />

        <div className="space-y-3">
          {isLoading && <p className="text-muted-foreground text-center py-8 ml-12">Loading activity...</p>}
          {!isLoading && activities.length === 0 && (
            <Card className="p-8 text-center border-border/50 ml-12">
              <Activity className="h-8 w-8 mx-auto mb-2 opacity-40" />
              <p className="text-muted-foreground">No activity yet. Actions will stream here in real-time.</p>
            </Card>
          )}
          {activities.map((act: any) => {
            const Icon = typeIcon[act.activity_type] || Activity;
            const color = typeColor[act.activity_type] || "bg-muted text-muted-foreground";
            return (
              <div key={act.id} className="flex items-start gap-3 relative">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 z-10 ${color}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <Card className="flex-1 p-3 border-border/30">
                  <div className="flex items-start justify-between mb-1">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium">{act.subject || act.activity_type}</p>
                        <Badge variant="outline" className="text-[10px]">{act.activity_type}</Badge>
                        {act.channel && <Badge variant="outline" className="text-[10px]">{act.channel}</Badge>}
                      </div>
                      {act.leads && (
                        <p className="text-xs text-muted-foreground">
                          {(act.leads as any).first_name} {(act.leads as any).last_name} • {(act.leads as any).business_name}
                        </p>
                      )}
                      {act.deals && <p className="text-xs text-muted-foreground">Deal: {(act.deals as any).title}</p>}
                    </div>
                    <span className="text-[10px] text-muted-foreground shrink-0">
                      {format(new Date(act.created_at), "MMM d, h:mm a")}
                    </span>
                  </div>
                  {act.body && <p className="text-xs text-muted-foreground mt-1">{act.body}</p>}
                </Card>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
