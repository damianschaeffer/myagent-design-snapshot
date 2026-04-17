import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  ArrowLeft, Building, Mail, Phone, Globe, MapPin, Calendar,
  Handshake, DollarSign, Clock, Star, MessageSquare, PhoneIncoming,
  PhoneOutgoing, Play, ChevronDown, ChevronUp, User, CreditCard, MessageCircle,
  Heart, Brain, Shield, Activity, Sparkles, Target, TrendingUp, BarChart3
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Progress } from "@/components/ui/progress";
import { format, formatDistanceToNow } from "date-fns";
import { VoiceMemoPlayer } from "@/components/chat/VoiceMemoPlayer";

export default function CRMContactDetail() {
  const { contactId } = useParams();
  const navigate = useNavigate();
  const [expandedTranscript, setExpandedTranscript] = useState<string | null>(null);

  // Profile
  const { data: profile, isLoading } = useQuery({
    queryKey: ["crm-contact", contactId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("client_profiles")
        .select("*")
        .eq("id", contactId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!contactId,
  });

  // Calls for this contact
  const { data: calls = [] } = useQuery({
    queryKey: ["crm-contact-calls", contactId, profile?.contact_phone],
    queryFn: async () => {
      if (!profile?.contact_phone) return [];
      const { data } = await supabase
        .from("calls")
        .select("*, agents(name)")
        .eq("caller_phone", profile.contact_phone)
        .order("started_at", { ascending: false })
        .limit(50);
      return data || [];
    },
    enabled: !!profile?.contact_phone,
  });

  // Deals linked via leads
  const { data: deals = [] } = useQuery({
    queryKey: ["crm-contact-deals", contactId],
    queryFn: async () => {
      const { data } = await supabase
        .from("deals")
        .select("*, leads(first_name, last_name)")
        .eq("client_profile_id", contactId)
        .order("updated_at", { ascending: false });
      return data || [];
    },
    enabled: !!contactId,
  });

  // Activities
  const { data: activities = [] } = useQuery({
    queryKey: ["crm-contact-activities", contactId],
    queryFn: async () => {
      const { data } = await supabase
        .from("activities")
        .select("*")
        .eq("client_profile_id", contactId)
        .order("created_at", { ascending: false })
        .limit(50);
      return data || [];
    },
    enabled: !!contactId,
  });

  // Emails
  const { data: emails = [] } = useQuery({
    queryKey: ["crm-contact-emails", contactId],
    queryFn: async () => {
      const { data } = await supabase
        .from("client_emails")
        .select("*")
        .eq("client_profile_id", contactId)
        .order("created_at", { ascending: false })
        .limit(50);
      return data || [];
    },
    enabled: !!contactId,
  });

  // Appointments
  const { data: appointments = [] } = useQuery({
    queryKey: ["crm-contact-appointments", contactId],
    queryFn: async () => {
      const { data } = await supabase
        .from("appointments")
        .select("*")
        .eq("client_profile_id", contactId)
        .order("start_time", { ascending: false })
        .limit(20);
      return data || [];
    },
    enabled: !!contactId,
  });

  // Soul document
  const { data: soulDoc } = useQuery({
    queryKey: ["crm-contact-soul", contactId],
    queryFn: async () => {
      const { data } = await supabase
        .from("client_soul_documents")
        .select("*")
        .eq("client_profile_id", contactId)
        .maybeSingle();
      return data;
    },
    enabled: !!contactId,
  });

  // BB Conversation Messages
  const { data: bbMessages = [] } = useQuery({
    queryKey: ["crm-contact-messages", contactId],
    queryFn: async () => {
      // Find bb_contact for this client_profile
      const { data: bbContact } = await supabase
        .from("bb_contacts")
        .select("phone")
        .eq("client_profile_id", contactId)
        .maybeSingle();
      if (!bbContact?.phone) return [];
      const { data } = await supabase
        .from("bb_conversation_messages")
        .select("*")
        .eq("client_profile_id", contactId)
        .order("created_at", { ascending: true })
        .limit(200);
      return data || [];
    },
    enabled: !!contactId,
  });
  const statusColor: Record<string, string> = {
    completed: "bg-green-500/20 text-green-500",
    "in-progress": "bg-blue-500/20 text-blue-500",
    missed: "bg-red-500/20 text-red-500",
    voicemail: "bg-yellow-500/20 text-yellow-500",
  };

  const tierColor: Record<string, string> = {
    starter: "bg-blue-500/20 text-blue-500 border-blue-500/30",
    foundation: "bg-cyan-500/20 text-cyan-500 border-cyan-500/30",
    essential: "bg-purple-500/20 text-purple-500 border-purple-500/30",
    growth: "bg-orange-500/20 text-orange-500 border-orange-500/30",
    pro: "bg-yellow-500/20 text-yellow-500 border-yellow-500/30",
    enterprise: "bg-red-500/20 text-red-500 border-red-500/30",
  };

  if (isLoading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <div className="animate-pulse text-muted-foreground">Loading contact…</div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="p-6 text-center">
        <p className="text-muted-foreground">Contact not found.</p>
        <Button variant="outline" className="mt-4" onClick={() => navigate("/admin/contacts")}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to Contacts
        </Button>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-6">
      {/* Back + Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate("/admin/contacts")} className="shrink-0">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex items-center gap-4 flex-1 min-w-0">
          <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-lg shrink-0">
            {profile.contact_name?.charAt(0) || profile.business_name?.charAt(0) || "?"}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold truncate">{profile.contact_name || "Unnamed Contact"}</h1>
            <p className="text-sm text-muted-foreground">{profile.contact_email}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {profile.current_tier && (
              <Badge variant="outline" className={`${tierColor[profile.current_tier] || ""}`}>
                <CreditCard className="h-3 w-3 mr-1" />
                {profile.current_tier}
              </Badge>
            )}
            {profile.trial_status && (
              <Badge variant="outline" className="text-xs">
                {profile.trial_status}
              </Badge>
            )}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left sidebar - Contact Info (HubSpot-style properties) */}
        <div className="space-y-4">
          <Card className="overflow-hidden border-border/50 shadow-[var(--shadow-card)]">
            <div className="h-1 bg-gradient-to-r from-primary to-accent" />
            <div className="p-4 space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Contact Information</h3>
              <div className="space-y-2.5 text-sm">
                {profile.business_name && (
                  <div className="flex items-center gap-2.5">
                    <Building className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span className="font-medium">{profile.business_name}</span>
                  </div>
                )}
                {profile.contact_phone && (
                  <div className="flex items-center gap-2.5">
                    <Phone className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <a href={`tel:${profile.contact_phone}`} className="hover:underline">{profile.contact_phone}</a>
                  </div>
                )}
                {profile.contact_email && (
                  <div className="flex items-center gap-2.5">
                    <Mail className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <a href={`mailto:${profile.contact_email}`} className="text-primary hover:underline truncate">{profile.contact_email}</a>
                  </div>
                )}
                {profile.industry && (
                  <div className="flex items-center gap-2.5">
                    <Building className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span>{profile.industry}</span>
                  </div>
                )}
                {profile.location && (
                  <div className="flex items-center gap-2.5">
                    <MapPin className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span>{profile.location}</span>
                  </div>
                )}
                {profile.website_url && (
                  <div className="flex items-center gap-2.5">
                    <Globe className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <a href={profile.website_url} target="_blank" rel="noreferrer" className="text-primary hover:underline truncate">{profile.website_url}</a>
                  </div>
                )}
              </div>
            </div>
          </Card>

          {/* Quick Stats */}
          <Card className="overflow-hidden border-border/50 shadow-[var(--shadow-card)]">
            <div className="h-1 bg-gradient-to-r from-cyan-500 to-blue-500" />
            <div className="p-4 space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Relationship Summary</h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="text-center p-2 rounded-lg bg-muted/30">
                  <p className="text-lg font-bold">{calls.length}</p>
                  <p className="text-[10px] text-muted-foreground">Calls</p>
                </div>
                <div className="text-center p-2 rounded-lg bg-muted/30">
                  <p className="text-lg font-bold">{deals.length}</p>
                  <p className="text-[10px] text-muted-foreground">Deals</p>
                </div>
                <div className="text-center p-2 rounded-lg bg-muted/30">
                  <p className="text-lg font-bold">{emails.length}</p>
                  <p className="text-[10px] text-muted-foreground">Emails</p>
                </div>
                <div className="text-center p-2 rounded-lg bg-muted/30">
                  <p className="text-lg font-bold">{appointments.length}</p>
                  <p className="text-[10px] text-muted-foreground">Meetings</p>
                </div>
              </div>
              {soulDoc && (
                <div className="pt-2 border-t border-border/30">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Relationship Phase</span>
                    <Badge variant="outline" className="text-[10px]">{soulDoc.relationship_phase || "new"}</Badge>
                  </div>
                  {soulDoc.completion_score != null && (
                    <div className="flex items-center justify-between text-xs mt-1">
                      <span className="text-muted-foreground">Completion</span>
                      <span className="font-medium">{soulDoc.completion_score}%</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </Card>

          {/* Lifecycle */}
          <Card className="overflow-hidden border-border/50 shadow-[var(--shadow-card)]">
            <div className="h-1 bg-gradient-to-r from-green-500 to-emerald-500" />
            <div className="p-4 space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Lifecycle</h3>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Created</span>
                  <span>{format(new Date(profile.created_at), "MMM d, yyyy")}</span>
                </div>
                {profile.trial_started_at && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Trial Started</span>
                    <span>{format(new Date(profile.trial_started_at), "MMM d, yyyy")}</span>
                  </div>
                )}
                {profile.trial_end_date && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Trial Ends</span>
                    <span>{format(new Date(profile.trial_end_date), "MMM d, yyyy")}</span>
                  </div>
                )}
                {profile.onboarding_phase && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Onboarding</span>
                    <Badge variant="outline" className="text-[10px]">{profile.onboarding_phase}</Badge>
                  </div>
                )}
              </div>
            </div>
          </Card>
        </div>

        {/* Right main content area — tabbed */}
        <div className="lg:col-span-2">
          <Tabs defaultValue="calls" className="w-full">
            <TabsList className="w-full justify-start border-b border-border/30 rounded-none bg-transparent px-0 mb-4 gap-1">
              <TabsTrigger value="calls" className="data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none">
                <Phone className="h-3 w-3 mr-1.5" /> Calls ({calls.length})
              </TabsTrigger>
              <TabsTrigger value="deals" className="data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none">
                <Handshake className="h-3 w-3 mr-1.5" /> Deals ({deals.length})
              </TabsTrigger>
              <TabsTrigger value="emails" className="data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none">
                <Mail className="h-3 w-3 mr-1.5" /> Emails ({emails.length})
              </TabsTrigger>
              <TabsTrigger value="activity" className="data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none">
                <MessageSquare className="h-3 w-3 mr-1.5" /> Activity ({activities.length})
              </TabsTrigger>
              <TabsTrigger value="messages" className="data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none">
                <MessageCircle className="h-3 w-3 mr-1.5" /> Messages ({bbMessages.length})
              </TabsTrigger>
              <TabsTrigger value="soul" className="data-[state=active]:border-b-2 data-[state=active]:border-red-500 rounded-none">
                <Heart className="h-3 w-3 mr-1.5 text-red-500" /> <span className="text-red-500">My</span>Soul
              </TabsTrigger>
              <TabsTrigger value="intelligence" className="data-[state=active]:border-b-2 data-[state=active]:border-amber-500 rounded-none">
                <Brain className="h-3 w-3 mr-1.5 text-amber-500" /> <span className="text-amber-500">My</span>Intelligence
              </TabsTrigger>
            </TabsList>

            {/* Calls + Transcripts */}
            <TabsContent value="calls" className="space-y-3 mt-0">
              {calls.length === 0 && (
                <Card className="p-8 text-center border-border/50">
                  <Phone className="h-8 w-8 mx-auto mb-2 opacity-40" />
                  <p className="text-sm text-muted-foreground">No calls recorded for this contact yet.</p>
                </Card>
              )}
              {calls.map((call: any) => (
                <Card key={call.id} className="overflow-hidden border-border/50 shadow-[var(--shadow-card)]">
                  <div className={`h-1 ${call.status === 'completed' ? 'bg-green-500' : call.status === 'missed' ? 'bg-red-500' : 'bg-blue-500'}`} />
                  <div className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${statusColor[call.status] || 'bg-muted'}`}>
                          {call.direction === "inbound" ? <PhoneIncoming className="h-3.5 w-3.5" /> : <PhoneOutgoing className="h-3.5 w-3.5" />}
                        </div>
                        <div>
                          <p className="text-sm font-medium">
                            {call.direction === "inbound" ? "Inbound Call" : "Outbound Call"}
                            {(call.agents as any)?.name && <span className="text-muted-foreground"> · {(call.agents as any).name}</span>}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {format(new Date(call.started_at), "MMM d, yyyy · h:mm a")}
                            {call.duration_seconds && (
                              <span className="ml-2">
                                <Clock className="h-3 w-3 inline mr-0.5" />
                                {Math.floor(call.duration_seconds / 60)}:{(call.duration_seconds % 60).toString().padStart(2, "0")}
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className={`text-[10px] ${statusColor[call.status] || ''}`}>
                          {call.status}
                        </Badge>
                        {call.recording_url && (
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => window.open(call.recording_url)}>
                            <Play className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    </div>

                    {call.ai_summary && (
                      <div className="bg-muted/30 rounded-lg p-3 mb-2">
                        <p className="text-xs font-medium text-muted-foreground mb-1">AI Summary</p>
                        <p className="text-sm">{call.ai_summary}</p>
                      </div>
                    )}

                    {/* Transcript */}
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

                                return (
                                  <div key={i} className={`flex ${isAgentTurn ? '' : 'justify-end'}`}>
                                    <div className={`max-w-[80%] rounded-lg p-2 text-xs ${
                                      isAgentTurn
                                        ? 'bg-primary/10 text-foreground'
                                        : 'bg-muted text-foreground'
                                    }`}>
                                      <p className="font-medium text-[10px] text-muted-foreground mb-0.5">
                                        {isAgentTurn ? '🤖 Agent' : '👤 Caller'}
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

                    {/* Captured Data */}
                    {call.captured_data && Object.keys(call.captured_data).length > 0 && (
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        {Object.entries(call.captured_data).map(([key, val]) => (
                          <div key={key} className="text-xs">
                            <span className="text-muted-foreground capitalize">{key.replace(/_/g, ' ')}:</span>{' '}
                            <span className="font-medium">{String(val)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </Card>
              ))}
            </TabsContent>

            {/* Deals */}
            <TabsContent value="deals" className="space-y-3 mt-0">
              {deals.length === 0 && (
                <Card className="p-8 text-center border-border/50">
                  <Handshake className="h-8 w-8 mx-auto mb-2 opacity-40" />
                  <p className="text-sm text-muted-foreground">No deals associated with this contact.</p>
                </Card>
              )}
              {deals.map((deal: any) => {
                const stageColors: Record<string, string> = {
                  new: "bg-blue-500", qualified: "bg-cyan-500", proposal: "bg-yellow-500",
                  negotiation: "bg-orange-500", won: "bg-green-500", lost: "bg-red-500",
                };
                return (
                  <Card key={deal.id} className="overflow-hidden border-border/50 shadow-[var(--shadow-card)]">
                    <div className={`h-1 ${stageColors[deal.stage] || 'bg-muted'}`} />
                    <div className="p-4 flex items-center justify-between">
                      <div>
                        <p className="font-medium">{deal.title}</p>
                        <p className="text-xs text-muted-foreground">
                          Updated {format(new Date(deal.updated_at), "MMM d, yyyy")}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className="text-xs">{deal.stage}</Badge>
                        {deal.value && (
                          <span className="text-sm font-bold text-green-500 flex items-center gap-1">
                            <DollarSign className="h-3.5 w-3.5" />{deal.value.toLocaleString()}
                          </span>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </TabsContent>

            {/* Emails */}
            <TabsContent value="emails" className="space-y-3 mt-0">
              {emails.length === 0 && (
                <Card className="p-8 text-center border-border/50">
                  <Mail className="h-8 w-8 mx-auto mb-2 opacity-40" />
                  <p className="text-sm text-muted-foreground">No emails for this contact.</p>
                </Card>
              )}
              {emails.map((email: any) => (
                <Card key={email.id} className="overflow-hidden border-border/50 shadow-[var(--shadow-card)]">
                  <div className={`h-1 ${email.direction === 'outbound' ? 'bg-blue-500' : 'bg-green-500'}`} />
                  <div className="p-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm font-medium">{email.subject || "(No subject)"}</p>
                        <p className="text-xs text-muted-foreground">
                          {email.direction === "outbound" ? `To: ${email.recipient_email}` : `From: ${email.sender_email}`}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-[10px]">{email.status}</Badge>
                        <span className="text-[10px] text-muted-foreground">{format(new Date(email.created_at), "MMM d")}</span>
                      </div>
                    </div>
                    {email.body_preview && (
                      <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{email.body_preview}</p>
                    )}
                  </div>
                </Card>
              ))}
            </TabsContent>

            {/* Activity */}
            <TabsContent value="activity" className="space-y-3 mt-0">
              {activities.length === 0 && (
                <Card className="p-8 text-center border-border/50">
                  <MessageSquare className="h-8 w-8 mx-auto mb-2 opacity-40" />
                  <p className="text-sm text-muted-foreground">No activity recorded for this contact.</p>
                </Card>
              )}
              {activities.map((act: any) => (
                <Card key={act.id} className="overflow-hidden border-border/50 shadow-[var(--shadow-card)]">
                  <div className="h-1 bg-muted" />
                  <div className="p-3 flex items-start gap-3">
                    <div className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium">{act.subject || act.activity_type}</p>
                        <Badge variant="outline" className="text-[10px]">{act.activity_type}</Badge>
                      </div>
                      {act.body && <p className="text-xs text-muted-foreground mt-1">{act.body}</p>}
                    </div>
                    <span className="text-[10px] text-muted-foreground shrink-0">
                      {format(new Date(act.created_at), "MMM d, h:mm a")}
                    </span>
                  </div>
                </Card>
              ))}
            </TabsContent>

            {/* Messages (BB Conversation) */}
            <TabsContent value="messages" className="mt-0">
              {bbMessages.length === 0 ? (
                <Card className="p-8 text-center border-border/50">
                  <MessageCircle className="h-8 w-8 mx-auto mb-2 opacity-40" />
                  <p className="text-sm text-muted-foreground">No messages for this contact.</p>
                </Card>
              ) : (
                <Card className="overflow-hidden border-border/50 shadow-[var(--shadow-card)]">
                  <div className="h-1 bg-gradient-to-r from-green-500 to-emerald-500" />
                  <div className="p-4 space-y-3 max-h-[600px] overflow-y-auto">
                    {bbMessages.map((msg: any) => {
                      const isAgent = msg.role === 'assistant' || msg.role === 'system';
                      const meta = msg.metadata as Record<string, any> | null;
                      const attachments: any[] = meta?.attachments || [];
                      const audioExts = ['.m4a', '.caf', '.mp3', '.wav', '.aac', '.ogg'];
                      const audioAttachments = attachments.filter((a: any) => {
                        const name = (a.transferName || a.name || a.url || '').toLowerCase();
                        const mime = (a.mimeType || a.mime || '').toLowerCase();
                        return audioExts.some(ext => name.endsWith(ext)) || mime.startsWith('audio/');
                      });
                      const hasAudio = audioAttachments.length > 0;

                      return (
                        <div key={msg.id} className={`flex ${isAgent ? 'justify-start' : 'justify-end'}`}>
                          <div className="max-w-[85%] space-y-1.5">
                            {/* Text content */}
                            {msg.content && !hasAudio && (
                              <div
                                className={`rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                                  isAgent
                                    ? 'bg-muted/60 text-foreground rounded-bl-md'
                                    : 'bg-primary text-primary-foreground rounded-br-md'
                                }`}
                              >
                                {msg.content}
                              </div>
                            )}

                            {/* Audio attachments as voice memo players */}
                            {audioAttachments.map((att: any, idx: number) => (
                              <VoiceMemoPlayer
                                key={idx}
                                src={att.url || att.file_url || ''}
                                variant={isAgent ? 'received' : 'sent'}
                              />
                            ))}

                            {/* Text alongside audio */}
                            {msg.content && hasAudio && (
                              <div
                                className={`rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                                  isAgent
                                    ? 'bg-muted/60 text-foreground rounded-bl-md'
                                    : 'bg-primary text-primary-foreground rounded-br-md'
                                }`}
                              >
                                {msg.content}
                              </div>
                            )}

                            {/* Non-audio attachments as download links */}
                            {attachments.filter((a: any) => !audioAttachments.includes(a)).map((att: any, idx: number) => (
                              <a
                                key={`file-${idx}`}
                                href={att.url || att.file_url || '#'}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[10px] text-primary hover:underline block"
                              >
                                📎 {att.transferName || att.name || 'Attachment'}
                              </a>
                            ))}

                            <p className={`text-[10px] ${isAgent ? 'text-muted-foreground' : 'text-primary-foreground/60 text-right'}`}>
                              {format(new Date(msg.created_at), "MMM d, h:mm a")}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              )}
            </TabsContent>
            {/* MySoul Tab */}
            <TabsContent value="soul" className="mt-0">
              {!soulDoc ? (
                <Card className="p-8 text-center border-border/50">
                  <Heart className="h-8 w-8 mx-auto mb-2 text-red-500/40" />
                  <p className="text-sm text-muted-foreground">Soul document hasn't been generated yet.</p>
                  <p className="text-xs text-muted-foreground mt-1">It will be created automatically as conversations happen.</p>
                </Card>
              ) : (() => {
                const doc = (soulDoc as any).document as Record<string, any> | null;
                const identity = doc?.identity || {};
                const calibration = doc?.agent_calibration || {};
                const commitments = doc?.open_commitments || [];

                return (
                  <Card className="overflow-hidden border-border/50 shadow-[var(--shadow-card)]">
                    <div className="h-1 bg-gradient-to-r from-red-500 to-red-600" />
                    <div className="p-4">
                      <div className="flex items-center gap-2 mb-4">
                        <div className="w-7 h-7 rounded-lg bg-red-500/10 flex items-center justify-center">
                          <Heart className="h-4 w-4 text-red-500" />
                        </div>
                        <h3 className="text-sm font-bold"><span className="text-red-500">My</span>Soul</h3>
                      </div>
                      <Accordion type="multiple" className="w-full space-y-1">
                        {/* Soul Essence */}
                        <AccordionItem value="essence" className="border-border/30">
                          <AccordionTrigger className="text-xs font-semibold hover:no-underline py-2">
                            <div className="flex items-center gap-2"><Sparkles className="h-3.5 w-3.5 text-red-500" /> Soul Essence</div>
                          </AccordionTrigger>
                          <AccordionContent>
                            <p className="text-xs text-muted-foreground leading-relaxed">
                              {(soulDoc as any).soul_essence || identity.personality_notes || "No essence defined yet."}
                            </p>
                          </AccordionContent>
                        </AccordionItem>

                        {/* Personality */}
                        <AccordionItem value="personality" className="border-border/30">
                          <AccordionTrigger className="text-xs font-semibold hover:no-underline py-2">
                            <div className="flex items-center gap-2"><Star className="h-3.5 w-3.5 text-red-500" /> Personality</div>
                          </AccordionTrigger>
                          <AccordionContent>
                            <div className="space-y-2">
                              {(soulDoc as any).personality_snapshot && (
                                <p className="text-xs text-muted-foreground">{(soulDoc as any).personality_snapshot}</p>
                              )}
                              {identity.name && (
                                <div className="flex items-center gap-2 text-xs">
                                  <span className="text-muted-foreground">Name:</span>
                                  <span className="font-medium">{identity.name}</span>
                                </div>
                              )}
                              {identity.business && (
                                <div className="flex items-center gap-2 text-xs">
                                  <span className="text-muted-foreground">Business:</span>
                                  <span className="font-medium">{identity.business}</span>
                                </div>
                              )}
                              {!((soulDoc as any).personality_snapshot || identity.name) && (
                                <p className="text-xs text-muted-foreground italic">No personality data yet.</p>
                              )}
                            </div>
                          </AccordionContent>
                        </AccordionItem>

                        {/* Tone & Style */}
                        <AccordionItem value="tone" className="border-border/30">
                          <AccordionTrigger className="text-xs font-semibold hover:no-underline py-2">
                            <div className="flex items-center gap-2"><Activity className="h-3.5 w-3.5 text-red-500" /> Tone & Style</div>
                          </AccordionTrigger>
                          <AccordionContent>
                            <div className="space-y-2 text-xs">
                              {((soulDoc as any).communication_style || calibration.tone) && (
                                <div>
                                  <span className="text-muted-foreground">Communication Style: </span>
                                  <span>{(soulDoc as any).communication_style || calibration.tone}</span>
                                </div>
                              )}
                              {identity.communication_style && (
                                <div>
                                  <span className="text-muted-foreground">Client Comm Style: </span>
                                  <span>{identity.communication_style}</span>
                                </div>
                              )}
                              {!((soulDoc as any).communication_style || calibration.tone || identity.communication_style) && (
                                <p className="text-muted-foreground italic">No tone/style data yet.</p>
                              )}
                            </div>
                          </AccordionContent>
                        </AccordionItem>

                        {/* Core Promises */}
                        <AccordionItem value="promises" className="border-border/30">
                          <AccordionTrigger className="text-xs font-semibold hover:no-underline py-2">
                            <div className="flex items-center gap-2"><Shield className="h-3.5 w-3.5 text-red-500" /> Core Promises</div>
                          </AccordionTrigger>
                          <AccordionContent>
                            {(() => {
                              const promises = (soulDoc as any).core_promises;
                              const promiseList = Array.isArray(promises) ? promises : Array.isArray(commitments) ? commitments : [];
                              if (promiseList.length === 0) return <p className="text-xs text-muted-foreground italic">No promises recorded yet.</p>;
                              return (
                                <ul className="space-y-1.5">
                                  {promiseList.map((p: any, i: number) => {
                                    const text = typeof p === 'string' ? p : p.text || p.commitment || p.description || JSON.stringify(p);
                                    const status = typeof p === 'object' ? p.status : undefined;
                                    const statusColors: Record<string, string> = {
                                      due_today: "bg-red-500/20 text-red-500",
                                      overdue: "bg-red-500/20 text-red-500",
                                      upcoming: "bg-yellow-500/20 text-yellow-500",
                                      completed: "bg-green-500/20 text-green-500",
                                      done: "bg-green-500/20 text-green-500",
                                    };
                                    return (
                                      <li key={i} className="flex items-start gap-2 text-xs">
                                        <div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" />
                                        <span className="flex-1">{text}</span>
                                        {status && (
                                          <Badge variant="outline" className={`text-[9px] shrink-0 ${statusColors[status] || ''}`}>
                                            {status}
                                          </Badge>
                                        )}
                                      </li>
                                    );
                                  })}
                                </ul>
                              );
                            })()}
                          </AccordionContent>
                        </AccordionItem>

                        {/* Voice / Agent Calibration */}
                        <AccordionItem value="voice" className="border-border/30">
                          <AccordionTrigger className="text-xs font-semibold hover:no-underline py-2">
                            <div className="flex items-center gap-2"><Sparkles className="h-3.5 w-3.5 text-red-500" /> Voice & Calibration</div>
                          </AccordionTrigger>
                          <AccordionContent>
                            <div className="space-y-1.5 text-xs">
                              {calibration.voice && <div><span className="text-muted-foreground">Voice: </span>{calibration.voice}</div>}
                              {calibration.agent_name && <div><span className="text-muted-foreground">Agent Name: </span>{calibration.agent_name}</div>}
                              {calibration.tone && <div><span className="text-muted-foreground">Tone: </span>{calibration.tone}</div>}
                              {calibration.avoid && (
                                <div>
                                  <span className="text-muted-foreground">Avoid: </span>
                                  {Array.isArray(calibration.avoid) ? calibration.avoid.join(', ') : calibration.avoid}
                                </div>
                              )}
                              {calibration.personalization_hooks && (
                                <div>
                                  <span className="text-muted-foreground">Hooks: </span>
                                  {Array.isArray(calibration.personalization_hooks) ? calibration.personalization_hooks.join(', ') : calibration.personalization_hooks}
                                </div>
                              )}
                              {!calibration.voice && !calibration.agent_name && !calibration.tone && (
                                <p className="text-muted-foreground italic">No calibration data yet.</p>
                              )}
                            </div>
                          </AccordionContent>
                        </AccordionItem>

                        {/* Heartbeat */}
                        <AccordionItem value="heartbeat" className="border-border/30">
                          <AccordionTrigger className="text-xs font-semibold hover:no-underline py-2">
                            <div className="flex items-center gap-2"><Activity className="h-3.5 w-3.5 text-red-500" /> Heartbeat</div>
                          </AccordionTrigger>
                          <AccordionContent>
                            <div className="space-y-1.5 text-xs">
                              <div><span className="text-muted-foreground">Stage: </span>{(soulDoc as any).relationship_phase || "new"}</div>
                              {(soulDoc as any).next_best_action && (
                                <div><span className="text-muted-foreground">Next Action: </span>{(soulDoc as any).next_best_action}</div>
                              )}
                              {(soulDoc as any).learning_patterns && (
                                <div><span className="text-muted-foreground">Learning: </span>{(soulDoc as any).learning_patterns}</div>
                              )}
                            </div>
                          </AccordionContent>
                        </AccordionItem>
                      </Accordion>

                      {/* Footer metadata */}
                      <div className="mt-4 pt-3 border-t border-border/30 space-y-2">
                        <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                          <span>Version {(soulDoc as any).version || 1}</span>
                          {(soulDoc as any).generated_at && (
                            <span>Generated {format(new Date((soulDoc as any).generated_at), "MMM d, yyyy h:mm a")}</span>
                          )}
                        </div>
                        {(soulDoc as any).completion_score != null && (
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[10px]">
                              <span className="text-muted-foreground">Completion</span>
                              <span className="font-medium">{(soulDoc as any).completion_score}%</span>
                            </div>
                            <Progress value={(soulDoc as any).completion_score} className="h-1.5" />
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })()}
            </TabsContent>

            {/* MyIntelligence Tab */}
            <TabsContent value="intelligence" className="mt-0">
              {!soulDoc ? (
                <Card className="p-8 text-center border-border/50">
                  <Brain className="h-8 w-8 mx-auto mb-2 text-amber-500/40" />
                  <p className="text-sm text-muted-foreground">Intelligence data will appear as conversations happen.</p>
                </Card>
              ) : (() => {
                const doc = (soulDoc as any).document as Record<string, any> | null;
                const goals = doc?.goals || {};
                const currentState = doc?.current_state || {};
                const actions = doc?.recommended_actions || [];

                return (
                  <Card className="overflow-hidden border-border/50 shadow-[var(--shadow-card)]">
                    <div className="h-1 bg-gradient-to-r from-amber-500 to-orange-500" />
                    <div className="p-4">
                      <div className="flex items-center gap-2 mb-4">
                        <div className="w-7 h-7 rounded-lg bg-amber-500/10 flex items-center justify-center">
                          <Brain className="h-4 w-4 text-amber-500" />
                        </div>
                        <h3 className="text-sm font-bold"><span className="text-amber-500">My</span>Intelligence</h3>
                      </div>
                      <Accordion type="multiple" className="w-full space-y-1">
                        {/* Goals */}
                        <AccordionItem value="goals" className="border-border/30">
                          <AccordionTrigger className="text-xs font-semibold hover:no-underline py-2">
                            <div className="flex items-center gap-2"><Target className="h-3.5 w-3.5 text-amber-500" /> Goals</div>
                          </AccordionTrigger>
                          <AccordionContent>
                            <div className="space-y-1.5 text-xs">
                              {goals.primary && <div><span className="text-muted-foreground">Primary: </span>{goals.primary}</div>}
                              {goals.secondary && <div><span className="text-muted-foreground">Secondary: </span>{goals.secondary}</div>}
                              {goals.dream && <div><span className="text-muted-foreground">Dream: </span>{goals.dream}</div>}
                              {goals.fears && <div><span className="text-muted-foreground">Fears: </span>{Array.isArray(goals.fears) ? goals.fears.join(', ') : goals.fears}</div>}
                              {!goals.primary && !goals.secondary && !goals.dream && (
                                <p className="text-muted-foreground italic">No goals captured yet.</p>
                              )}
                            </div>
                          </AccordionContent>
                        </AccordionItem>

                        {/* Current State */}
                        <AccordionItem value="state" className="border-border/30">
                          <AccordionTrigger className="text-xs font-semibold hover:no-underline py-2">
                            <div className="flex items-center gap-2"><TrendingUp className="h-3.5 w-3.5 text-amber-500" /> Current State</div>
                          </AccordionTrigger>
                          <AccordionContent>
                            <div className="space-y-1.5 text-xs">
                              {currentState.trial_day != null && <div><span className="text-muted-foreground">Trial Day: </span>{currentState.trial_day}</div>}
                              {currentState.products_active != null && (
                                <div><span className="text-muted-foreground">Products Active: </span>
                                  {Array.isArray(currentState.products_active) ? currentState.products_active.join(', ') : currentState.products_active}
                                </div>
                              )}
                              {currentState.engagement_level && <div><span className="text-muted-foreground">Engagement: </span>
                                <Badge variant="outline" className="text-[9px] ml-1">{currentState.engagement_level}</Badge>
                              </div>}
                              {currentState.sentiment_trend && <div><span className="text-muted-foreground">Sentiment: </span>
                                <Badge variant="outline" className="text-[9px] ml-1">{currentState.sentiment_trend}</Badge>
                              </div>}
                              {!currentState.trial_day && !currentState.engagement_level && !currentState.sentiment_trend && (
                                <p className="text-muted-foreground italic">No state data yet.</p>
                              )}
                            </div>
                          </AccordionContent>
                        </AccordionItem>

                        {/* Recommended Actions */}
                        <AccordionItem value="actions" className="border-border/30">
                          <AccordionTrigger className="text-xs font-semibold hover:no-underline py-2">
                            <div className="flex items-center gap-2"><Sparkles className="h-3.5 w-3.5 text-amber-500" /> Recommended Actions</div>
                          </AccordionTrigger>
                          <AccordionContent>
                            {(() => {
                              const actionList = Array.isArray(actions) ? actions : [];
                              if (actionList.length === 0) return <p className="text-xs text-muted-foreground italic">No recommended actions yet.</p>;
                              const priorityColors: Record<string, string> = {
                                high: "bg-red-500/20 text-red-500",
                                medium: "bg-yellow-500/20 text-yellow-500",
                                low: "bg-blue-500/20 text-blue-500",
                              };
                              return (
                                <ul className="space-y-1.5">
                                  {actionList.map((a: any, i: number) => {
                                    const text = typeof a === 'string' ? a : a.text || a.action || a.description || JSON.stringify(a);
                                    const priority = typeof a === 'object' ? a.priority : undefined;
                                    return (
                                      <li key={i} className="flex items-start gap-2 text-xs">
                                        <div className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                                        <span className="flex-1">{text}</span>
                                        {priority && (
                                          <Badge variant="outline" className={`text-[9px] shrink-0 ${priorityColors[priority] || ''}`}>
                                            {priority}
                                          </Badge>
                                        )}
                                      </li>
                                    );
                                  })}
                                </ul>
                              );
                            })()}
                          </AccordionContent>
                        </AccordionItem>

                        {/* Topics */}
                        <AccordionItem value="topics" className="border-border/30">
                          <AccordionTrigger className="text-xs font-semibold hover:no-underline py-2">
                            <div className="flex items-center gap-2"><MessageSquare className="h-3.5 w-3.5 text-amber-500" /> Topics</div>
                          </AccordionTrigger>
                          <AccordionContent>
                            {(() => {
                              const topics = doc?.topics || doc?.topics_discussed || [];
                              const topicList = Array.isArray(topics) ? topics : [];
                              if (topicList.length === 0) return <p className="text-xs text-muted-foreground italic">No topics discovered yet.</p>;
                              return (
                                <div className="flex flex-wrap gap-1.5">
                                  {topicList.map((t: any, i: number) => (
                                    <Badge key={i} variant="outline" className="text-[10px]">
                                      {typeof t === 'string' ? t : t.name || t.topic || JSON.stringify(t)}
                                    </Badge>
                                  ))}
                                </div>
                              );
                            })()}
                          </AccordionContent>
                        </AccordionItem>

                        {/* Call Insights */}
                        <AccordionItem value="insights" className="border-border/30">
                          <AccordionTrigger className="text-xs font-semibold hover:no-underline py-2">
                            <div className="flex items-center gap-2"><BarChart3 className="h-3.5 w-3.5 text-amber-500" /> Call Insights</div>
                          </AccordionTrigger>
                          <AccordionContent>
                            {(() => {
                              const insights = doc?.call_insights || doc?.insights || {};
                              if (typeof insights === 'object' && Object.keys(insights).length > 0) {
                                return (
                                  <div className="space-y-1.5 text-xs">
                                    {Object.entries(insights).map(([key, val]) => (
                                      <div key={key}>
                                        <span className="text-muted-foreground capitalize">{key.replace(/_/g, ' ')}: </span>
                                        <span>{typeof val === 'string' ? val : JSON.stringify(val)}</span>
                                      </div>
                                    ))}
                                  </div>
                                );
                              }
                              return <p className="text-xs text-muted-foreground italic">No call insights yet.</p>;
                            })()}
                          </AccordionContent>
                        </AccordionItem>
                      </Accordion>
                    </div>
                  </Card>
                );
              })()}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
