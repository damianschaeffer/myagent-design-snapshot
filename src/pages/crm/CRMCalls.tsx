import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Phone, PhoneIncoming, PhoneOutgoing, Clock, Headphones, MessageSquare,
  ChevronDown, ChevronUp
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { getAgentBubbleStyle, getUserBubbleStyle } from "@/config/cardsUnified";
import { CallRecordingPlayer } from "@/components/call-handling/CallRecordingPlayer";

export default function CRMCalls() {
  const [expandedTranscript, setExpandedTranscript] = useState<string | null>(null);
  const [expandedAudio, setExpandedAudio] = useState<string | null>(null);

  const { data: calls = [], isLoading } = useQuery({
    queryKey: ["crm-calls"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("calls")
        .select("*, agents(name, avatar_url, primary_color)")
        .order("started_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data || [];
    },
    refetchInterval: 15000,
  });

  const statusColor: Record<string, string> = {
    completed: "bg-green-500/20 text-green-500",
    "in-progress": "bg-blue-500/20 text-blue-500",
    missed: "bg-red-500/20 text-red-500",
    voicemail: "bg-yellow-500/20 text-yellow-500",
    forwarded: "bg-purple-500/20 text-purple-500",
  };

  const topBarColor: Record<string, string> = {
    completed: "bg-green-500",
    "in-progress": "bg-blue-500",
    missed: "bg-red-500",
    voicemail: "bg-yellow-500",
    forwarded: "bg-purple-500",
  };

  return (
    <div className="p-4 md:p-6 space-y-4 max-w-5xl mx-auto">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Call Log</h1>
          <p className="text-sm text-muted-foreground">{calls.length} calls recorded</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => window.open('/call-handling?live=1', '_blank', 'noopener,noreferrer')}
        >
          Shadow Live View
        </Button>
      </div>

      {isLoading && <p className="text-muted-foreground text-center py-8">Loading calls…</p>}

      {!isLoading && calls.length === 0 && (
        <Card className="p-8 text-center border-border/50">
          <Phone className="h-8 w-8 mx-auto mb-2 opacity-40" />
          <p className="text-muted-foreground">No calls recorded yet. Make a test call to see data populate here.</p>
        </Card>
      )}

      <div className="space-y-3">
        {calls.map((call: any) => (
          <Card key={call.id} className="overflow-hidden border-border/50 shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-lg)] transition-all">
            <div className={`h-1 ${topBarColor[call.status] || 'bg-muted'}`} />
            <div className="p-4">
              {/* Header row */}
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center ${statusColor[call.status] || 'bg-muted'}`}>
                    {call.direction === "inbound" ? <PhoneIncoming className="h-4 w-4" /> : <PhoneOutgoing className="h-4 w-4" />}
                  </div>
                  <div>
                    <p className="text-sm font-medium">
                      {call.caller_name || "Unknown Caller"}
                      <span className="text-muted-foreground font-normal"> · {call.caller_phone || "—"}</span>
                    </p>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span>{format(new Date(call.started_at), "MMM d, yyyy · h:mm a")}</span>
                      {(call.agents as any)?.name && <span>Agent: {(call.agents as any).name}</span>}
                      {call.duration_seconds != null && (
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {Math.floor(call.duration_seconds / 60)}:{(call.duration_seconds % 60).toString().padStart(2, "0")}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className={`text-[10px] ${statusColor[call.status] || ''}`}>
                    {call.status}
                  </Badge>
                  {call.recording_url && (
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setExpandedAudio(expandedAudio === call.id ? null : call.id)}>
                      <Headphones className={`h-3 w-3 ${expandedAudio === call.id ? 'text-primary' : ''}`} />
                    </Button>
                  )}
                </div>
              </div>

              {/* Inline Recording Player */}
              {expandedAudio === call.id && call.recording_url && (
                <div className="mb-3">
                  <CallRecordingPlayer
                    src={`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/recording-proxy?url=${encodeURIComponent(call.recording_url)}`}
                    transcript={Array.isArray(call.transcript) ? call.transcript : undefined}
                    callStartedAt={call.started_at}
                    agentColor={(call.agents as any)?.primary_color || '#3B82F6'}
                  />
                </div>
              )}

              {/* AI Summary */}
              {call.ai_summary && (
                <div className="bg-muted/30 rounded-lg p-3 mb-2">
                  <p className="text-xs font-medium text-muted-foreground mb-1">AI Summary</p>
                  <p className="text-sm">{call.ai_summary}</p>
                </div>
              )}

              {/* Captured Data */}
              {call.captured_data && Object.keys(call.captured_data).length > 0 && (
                <div className="flex flex-wrap gap-2 mb-2">
                  {Object.entries(call.captured_data).map(([key, val]) => (
                    <Badge key={key} variant="outline" className="text-[10px]">
                      <span className="capitalize">{key.replace(/_/g, ' ')}</span>: {String(val)}
                    </Badge>
                  ))}
                </div>
              )}

              {/* Transcript toggle */}
              {call.transcript && (
                <div>
                  <button
                    onClick={() => setExpandedTranscript(expandedTranscript === call.id ? null : call.id)}
                    className="flex items-center gap-1 text-xs text-primary hover:underline"
                  >
                    <MessageSquare className="h-3 w-3" />
                    {expandedTranscript === call.id ? "Hide" : "View"} Transcript
                    {expandedTranscript === call.id ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                  </button>
                  {expandedTranscript === call.id && (
                    <div className="mt-2 bg-muted/20 rounded-lg p-3 max-h-80 overflow-y-auto space-y-2">
                      {Array.isArray(call.transcript) ? (
                        call.transcript.map((turn: any, i: number) => {
                          const normalizedRole = String(turn.role || '').toLowerCase();
                          const isAgentTurn = ['agent', 'model', 'assistant', 'ai', 'bot'].includes(normalizedRole);
                          const transcriptText = String(turn.text || turn.content || JSON.stringify(turn)).replace(/\*\*/g, '').trim();
                          const agentData = (call.agents as any);
                          const agentName = agentData?.name || 'Agent';
                          const agentAvatar = agentData?.avatar_url;
                          const agentColor = agentData?.primary_color || '#3B82F6';

                          return (
                            <div key={i} className={`flex gap-2 ${isAgentTurn ? 'flex-row' : 'flex-row-reverse'}`}>
                              {/* Avatar */}
                              {isAgentTurn ? (
                                agentAvatar ? (
                                  <img src={agentAvatar} alt={agentName} className="w-6 h-6 rounded-full object-cover flex-shrink-0" />
                                ) : (
                                  <div className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: agentColor }}>
                                    <span className="text-white text-[9px] font-semibold">{agentName[0]}</span>
                                  </div>
                                )
                              ) : (
                                <div className="w-6 h-6 rounded-full bg-muted-foreground/60 flex items-center justify-center flex-shrink-0">
                                  <span className="text-white text-[9px] font-semibold">{(call.caller_name || 'C')[0]}</span>
                                </div>
                              )}
                              {/* Bubble */}
                              <div className={`max-w-[80%] rounded-xl px-3 py-2 shadow-sm text-xs ${
                                isAgentTurn ? 'rounded-tl-sm border' : 'rounded-tr-sm bg-muted border border-border/60'
                              }`}
                                style={isAgentTurn ? getAgentBubbleStyle(agentColor) : getUserBubbleStyle(agentColor)}
                              >
                                <p className="font-medium text-[10px] text-muted-foreground mb-0.5">
                                  {isAgentTurn ? agentName : (call.caller_name || 'Caller')}
                                </p>
                                <p>{transcriptText || '—'}</p>
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <p className="text-xs text-muted-foreground whitespace-pre-wrap">
                          {typeof call.transcript === 'string' ? call.transcript : JSON.stringify(call.transcript, null, 2)}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
