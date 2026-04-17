import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { CheckSquare, Clock, Bot, User, ArrowUpRight, Filter } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDistanceToNow } from "date-fns";
import { useState } from "react";
import { cn } from "@/lib/utils";

const STATUS_COLORS: Record<string, string> = {
  queue: "bg-yellow-500/15 text-yellow-600 border-yellow-500/30",
  in_progress: "bg-blue-500/15 text-blue-600 border-blue-500/30",
  waiting_on: "bg-orange-500/15 text-orange-600 border-orange-500/30",
  completed: "bg-green-500/15 text-green-600 border-green-500/30",
  done: "bg-green-500/15 text-green-600 border-green-500/30",
};

const TRIAGE_COLORS: Record<string, string> = {
  auto_resolve: "bg-green-500/15 text-green-600 border-green-500/30",
  needs_info: "bg-orange-500/15 text-orange-600 border-orange-500/30",
  route_to_human: "bg-red-500/15 text-red-600 border-red-500/30",
  in_progress: "bg-blue-500/15 text-blue-600 border-blue-500/30",
  stale_escalated: "bg-red-500/15 text-red-600 border-red-500/30",
};

const FILTER_OPTIONS = ["all", "queue", "in_progress", "waiting_on", "completed"] as const;

export default function AdminTasks() {
  const [filter, setFilter] = useState<string>("all");

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ["admin-tasks", filter],
    queryFn: async () => {
      let query = supabase
        .from("client_tasks")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);

      if (filter !== "all") {
        query = query.eq("status", filter);
      }

      const { data } = await query;
      return data || [];
    },
    refetchInterval: 15000,
  });

  const queueCount = tasks.filter((t: any) => t.status === "queue").length;

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <CheckSquare className="h-6 w-6 text-primary" /> Task Pipeline
          </h1>
          <p className="text-sm text-muted-foreground">Tasks created from conversations, triaged by Sophia.</p>
        </div>
        {queueCount > 0 && (
          <Badge className="bg-yellow-500/20 text-yellow-600 border-yellow-500/30">
            {queueCount} in queue
          </Badge>
        )}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 flex-wrap">
        <Filter className="h-4 w-4 text-muted-foreground" />
        {FILTER_OPTIONS.map((opt) => (
          <button
            key={opt}
            onClick={() => setFilter(opt)}
            className={cn(
              "px-3 py-1.5 rounded-full text-xs font-medium transition-colors border",
              filter === opt
                ? "bg-primary/10 text-primary border-primary/30"
                : "bg-muted/30 text-muted-foreground border-border hover:bg-muted/50"
            )}
          >
            {opt === "all" ? "All" : opt.replace("_", " ")}
          </button>
        ))}
      </div>

      {isLoading && (
        <p className="text-sm text-muted-foreground text-center py-8">Loading tasks…</p>
      )}

      {!isLoading && tasks.length === 0 && (
        <Card className="overflow-hidden border-border/50">
          <div className="h-1 bg-green-500" />
          <div className="p-8 text-center">
            <CheckSquare className="h-8 w-8 text-green-500 mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">No tasks found.</p>
          </div>
        </Card>
      )}

      {!isLoading && tasks.length > 0 && (
        <div className="space-y-2">
          {tasks.map((task: any) => (
            <Card key={task.id} className="p-4 border-border/50 hover:border-border transition-colors">
              <div className="flex items-start gap-3">
                <div className="flex-1 min-w-0">
                  {/* Title + badges row */}
                  <div className="flex items-center gap-2 flex-wrap mb-1.5">
                    <h3 className="text-sm font-medium">{task.title}</h3>
                    <Badge variant="outline" className={cn("text-[10px]", STATUS_COLORS[task.status] || "")}>
                      {task.status?.replace("_", " ")}
                    </Badge>
                    {task.owner && (
                      <Badge variant="outline" className="text-[10px] gap-1">
                        {task.owner === "agent" ? <Bot className="h-2.5 w-2.5" /> : <User className="h-2.5 w-2.5" />}
                        {task.owner}
                      </Badge>
                    )}
                    {task.source && (
                      <Badge variant="outline" className="text-[10px] text-muted-foreground">
                        {task.source}
                      </Badge>
                    )}
                  </div>

                  {/* Description */}
                  {task.description && (
                    <p className="text-xs text-muted-foreground mb-2">{task.description}</p>
                  )}

                  {/* Triage info row */}
                  {task.triaged_action && (
                    <div className="flex items-center gap-2 flex-wrap mb-1.5">
                      <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">Triage:</span>
                      <Badge variant="outline" className={cn("text-[10px]", TRIAGE_COLORS[task.triaged_action] || "")}>
                        <ArrowUpRight className="h-2.5 w-2.5 mr-0.5" />
                        {task.triaged_action.replace("_", " ")}
                      </Badge>
                      {task.triaged_by && (
                        <span className="text-[10px] text-muted-foreground">by {task.triaged_by}</span>
                      )}
                      {task.triaged_at && (
                        <span className="text-[10px] text-muted-foreground">
                          {formatDistanceToNow(new Date(task.triaged_at), { addSuffix: true })}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Outcome */}
                  {task.outcome && (
                    <p className="text-xs text-green-600/80 mt-1">
                      Outcome: {task.outcome}
                    </p>
                  )}

                  {/* Waiting on */}
                  {task.waiting_on && (
                    <p className="text-xs text-orange-600/80 mt-1">
                      Waiting on: {task.waiting_on}
                    </p>
                  )}
                </div>

                {/* Timestamp */}
                <span className="text-[10px] text-muted-foreground shrink-0 flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {formatDistanceToNow(new Date(task.created_at), { addSuffix: true })}
                </span>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}