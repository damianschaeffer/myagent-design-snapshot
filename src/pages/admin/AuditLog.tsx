import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollText, Search, User, Bot, Settings, Pencil, Trash2, Plus, Eye, Loader2 } from "lucide-react";
import { useState } from "react";
import { formatDistanceToNow, format } from "date-fns";

const ACTION_ICONS: Record<string, typeof Pencil> = {
  create: Plus,
  update: Pencil,
  delete: Trash2,
  view: Eye,
  login: User,
  settings: Settings,
};

const ACTION_COLORS: Record<string, string> = {
  create: "text-emerald-500 bg-emerald-500/10",
  update: "text-blue-500 bg-blue-500/10",
  delete: "text-red-500 bg-red-500/10",
  view: "text-muted-foreground bg-muted/50",
  login: "text-violet-500 bg-violet-500/10",
  settings: "text-amber-500 bg-amber-500/10",
};

export default function AuditLog() {
  const [search, setSearch] = useState("");
  const [entityFilter, setEntityFilter] = useState("all");
  const [actionFilter, setActionFilter] = useState("all");

  const { data: logs, isLoading } = useQuery({
    queryKey: ["audit-log", entityFilter, actionFilter],
    queryFn: async () => {
      let query = supabase
        .from("audit_log")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200);

      if (entityFilter !== "all") query = query.eq("entity_type", entityFilter);
      if (actionFilter !== "all") query = query.eq("action", actionFilter);

      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    },
  });

  const filtered = logs?.filter((log) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (
      log.action?.toLowerCase().includes(s) ||
      log.entity_name?.toLowerCase().includes(s) ||
      log.user_email?.toLowerCase().includes(s) ||
      log.entity_type?.toLowerCase().includes(s)
    );
  });

  const entityTypes = [...new Set(logs?.map((l) => l.entity_type).filter(Boolean))];
  const actionTypes = [...new Set(logs?.map((l) => l.action).filter(Boolean))];

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Audit Log</h1>
        <p className="text-sm text-muted-foreground">System-wide activity trail</p>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search actions, users, entities..."
            className="pl-9"
          />
        </div>
        <Select value={entityFilter} onValueChange={setEntityFilter}>
          <SelectTrigger className="w-36"><SelectValue placeholder="Entity" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Entities</SelectItem>
            {entityTypes.map((t) => (
              <SelectItem key={t} value={t!}>{t}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={actionFilter} onValueChange={setActionFilter}>
          <SelectTrigger className="w-32"><SelectValue placeholder="Action" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Actions</SelectItem>
            {actionTypes.map((a) => (
              <SelectItem key={a} value={a!}>{a}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Log entries */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : !filtered?.length ? (
        <div className="text-center py-20 text-muted-foreground">
          <ScrollText className="h-10 w-10 mx-auto mb-3 opacity-30" />
          <p className="text-lg font-medium">No audit entries</p>
          <p className="text-sm mt-1">Actions will appear here as they happen.</p>
        </div>
      ) : (
        <div className="space-y-1">
          {filtered.map((log) => {
            const actionKey = log.action?.split("_")[0] || "view";
            const Icon = ACTION_ICONS[actionKey] || Eye;
            const colorClass = ACTION_COLORS[actionKey] || ACTION_COLORS.view;
            return (
              <div
                key={log.id}
                className="flex items-start gap-3 p-3 rounded-lg hover:bg-muted/30 transition-colors"
              >
                <div className={`mt-0.5 p-1.5 rounded-lg ${colorClass}`}>
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium">{log.action}</span>
                    {log.entity_type && (
                      <Badge variant="outline" className="text-[10px]">{log.entity_type}</Badge>
                    )}
                    {log.entity_name && (
                      <span className="text-xs text-muted-foreground">"{log.entity_name}"</span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-[11px] text-muted-foreground">
                    {log.user_email && <span>{log.user_email}</span>}
                    <span>{formatDistanceToNow(new Date(log.created_at), { addSuffix: true })}</span>
                    <span>{format(new Date(log.created_at), "MMM d, h:mm a")}</span>
                  </div>
                  {log.details && (
                    <details className="mt-1">
                      <summary className="text-[11px] text-primary cursor-pointer hover:underline">
                        Details
                      </summary>
                      <pre className="text-[10px] text-muted-foreground mt-1 p-2 rounded bg-muted/30 overflow-x-auto max-h-32">
                        {JSON.stringify(log.details, null, 2)}
                      </pre>
                    </details>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
