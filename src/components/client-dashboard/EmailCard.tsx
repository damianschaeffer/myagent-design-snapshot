import { useState } from 'react';
import { Mail, ChevronUp, Send, Inbox, Copy, ExternalLink, Check, Settings as SettingsIcon, Save, Trash2, Edit3, Plus } from 'lucide-react';
import { UnifiedCard } from '@/components/ui/UnifiedCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCardSettings } from '@/hooks/useCardSettings';
import { toast } from 'sonner';
import {
  CARDS_UNIFIED_TYPOGRAPHY,
  CARDS_UNIFIED_BACKGROUNDS,
  CARDS_UNIFIED_SHADOWS,
} from '@/config/cardsUnified';

interface EmailCardProps {
  agentColor?: string;
  onClose?: () => void;
}

interface EmailDraft {
  id: string;
  to_email: string;
  subject: string;
  body: string;
  source: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export function EmailCard({ agentColor = '#2563EB', onClose }: EmailCardProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { settings, updateSetting } = useCardSettings('email');
  const [copied, setCopied] = useState(false);
  const [draft, setDraft] = useState({ to: '', subject: '', body: '' });
  const [activeTab, setActiveTab] = useState('activity');
  const [editingDraftId, setEditingDraftId] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [saving, setSaving] = useState(false);

  // Fetch saved drafts
  const { data: savedDrafts = [] } = useQuery({
    queryKey: ['email-drafts', user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('client_email_drafts')
        .select('*')
        .eq('user_id', user!.id)
        .eq('status', 'draft')
        .order('updated_at', { ascending: false });
      return (data || []) as EmailDraft[];
    },
    enabled: !!user?.id,
  });

  // Fetch emails from client_emails
  const { data: emails = [] } = useQuery({
    queryKey: ['client-emails', user?.id],
    queryFn: async () => {
      const { data: profile } = await supabase
        .from('client_profiles')
        .select('id')
        .eq('user_id', user!.id)
        .maybeSingle();
      if (!profile) return [];
      const { data } = await supabase
        .from('client_emails')
        .select('*')
        .eq('client_profile_id', profile.id)
        .order('created_at', { ascending: false })
        .limit(20);
      return data || [];
    },
    enabled: !!user?.id,
  });

  const handleCopyDraft = () => {
    const text = `To: ${draft.to}\nSubject: ${draft.subject}\n\n${draft.body}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success('Draft copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleOpenMailto = async () => {
    const mailto = `mailto:${encodeURIComponent(draft.to)}?subject=${encodeURIComponent(draft.subject)}&body=${encodeURIComponent(draft.body)}`;
    window.open(mailto, '_blank');
    // Mark as sent if editing an existing draft
    if (editingDraftId) {
      await supabase.from('client_email_drafts').update({ status: 'sent' }).eq('id', editingDraftId);
      setEditingDraftId(null);
      setDraft({ to: '', subject: '', body: '' });
      queryClient.invalidateQueries({ queryKey: ['email-drafts'] });
      queryClient.invalidateQueries({ queryKey: ['utility-card-data'] });
    }
  };

  const handleSaveDraft = async () => {
    if (!user?.id || !draft.body.trim()) return;
    setSaving(true);
    try {
      const { data: profile } = await supabase
        .from('client_profiles')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (editingDraftId) {
        await supabase.from('client_email_drafts').update({
          to_email: draft.to,
          subject: draft.subject,
          body: draft.body,
        }).eq('id', editingDraftId);
        toast.success('Draft updated');
      } else {
        await supabase.from('client_email_drafts').insert({
          user_id: user.id,
          client_profile_id: profile?.id || null,
          to_email: draft.to,
          subject: draft.subject,
          body: draft.body,
          source: 'manual',
        });
        toast.success('Draft saved');
      }
      setDraft({ to: '', subject: '', body: '' });
      setEditingDraftId(null);
      queryClient.invalidateQueries({ queryKey: ['email-drafts'] });
      queryClient.invalidateQueries({ queryKey: ['utility-card-data'] });
    } catch {
      toast.error('Failed to save draft');
    } finally {
      setSaving(false);
    }
  };

  const handleEditDraft = (d: EmailDraft) => {
    setDraft({ to: d.to_email, subject: d.subject, body: d.body });
    setEditingDraftId(d.id);
    setActiveTab('draft');
  };

  const handleDeleteDraft = async (id: string) => {
    await supabase.from('client_email_drafts').delete().eq('id', id);
    if (editingDraftId === id) {
      setEditingDraftId(null);
      setDraft({ to: '', subject: '', body: '' });
    }
    queryClient.invalidateQueries({ queryKey: ['email-drafts'] });
    queryClient.invalidateQueries({ queryKey: ['utility-card-data'] });
    toast.success('Draft deleted');
  };

  const handleNewDraft = () => {
    setDraft({ to: '', subject: '', body: '' });
    setEditingDraftId(null);
    setActiveTab('draft');
  };

  const statusColor = (status: string) => {
    if (status === 'sent') return 'text-green-600';
    if (status === 'draft') return 'text-amber-500';
    return 'text-muted-foreground';
  };

  return (
    <>
      <UnifiedCard animated hoverable topBorderColor={agentColor} className="p-0 overflow-hidden">
        <div className={`px-3 py-3 ${CARDS_UNIFIED_BACKGROUNDS.headerFooter} ${CARDS_UNIFIED_SHADOWS.header}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: agentColor }}>
                <Mail className="w-4 h-4 text-white" />
              </div>
              <div>
                <h3 className={`${CARDS_UNIFIED_TYPOGRAPHY.title} text-foreground`}>Email</h3>
                <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>Drafts & correspondence</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setShowSettings(true)}
                className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors hover:opacity-80"
                style={{ backgroundColor: agentColor }}
              >
                <SettingsIcon className="w-4 h-4 text-white" />
              </button>
              {onClose && (
                <button onClick={onClose} className="p-1 hover:bg-muted/50 rounded-md transition-colors">
                  <ChevronUp className="w-4 h-4 text-muted-foreground" />
                </button>
              )}
            </div>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="w-full rounded-none border-b border-border/30 bg-transparent h-9">
            <TabsTrigger value="activity" className="flex-1 text-[11px] data-[state=active]:shadow-none rounded-none border-b-2 border-transparent data-[state=active]:border-current">Activity</TabsTrigger>
            <TabsTrigger value="draft" className="flex-1 text-[11px] data-[state=active]:shadow-none rounded-none border-b-2 border-transparent data-[state=active]:border-current">
              Draft {savedDrafts.length > 0 && <span className="ml-1 text-[8px] px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 font-bold">{savedDrafts.length}</span>}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="activity" className="mt-0 p-2 space-y-2 max-h-[400px] overflow-y-auto">
            {emails.length === 0 && (
              <div className="p-3 text-center">
                <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>No emails yet</span>
                <p className="text-[9px] text-muted-foreground mt-1">Emails sent by your agent will appear here</p>
              </div>
            )}
            {emails.map((em: any) => (
              <div key={em.id} className={`p-2 rounded-lg ${CARDS_UNIFIED_BACKGROUNDS.fieldItem} border border-border/30`}>
                <div className="flex items-start gap-2">
                  <div className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5" style={{ backgroundColor: `${agentColor}15` }}>
                    {em.direction === 'outbound' ? <Send className="w-3 h-3" style={{ color: agentColor }} /> : <Inbox className="w-3 h-3" style={{ color: agentColor }} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] font-medium text-foreground truncate">{em.subject || '(No subject)'}</p>
                    <p className="text-[9px] text-muted-foreground truncate mt-0.5">
                      {em.direction === 'outbound' ? `To: ${em.recipient_email}` : `From: ${em.sender_email}`}
                    </p>
                    {em.body_preview && (
                      <p className="text-[9px] text-muted-foreground/70 truncate mt-0.5">{em.body_preview}</p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-0.5 flex-shrink-0">
                    <span className={`text-[8px] font-semibold capitalize ${statusColor(em.status)}`}>{em.status}</span>
                    <span className="text-[8px] text-muted-foreground">
                      {em.sent_at ? new Date(em.sent_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : ''}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </TabsContent>

          {/* ═══ DRAFT TAB ═══ */}
          <TabsContent value="draft" className="mt-0 p-2 space-y-2">
            {/* Compose area */}
            <div className="space-y-1.5 p-2 rounded-lg border border-border/30 bg-muted/10">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-semibold text-foreground">
                  {editingDraftId ? '✏️ Editing Draft' : '✉️ New Draft'}
                </p>
                {editingDraftId && (
                  <button onClick={handleNewDraft} className="text-[9px] text-muted-foreground hover:text-foreground transition-colors flex items-center gap-0.5">
                    <Plus className="w-3 h-3" /> New
                  </button>
                )}
              </div>
              <Input value={draft.to} onChange={e => setDraft(d => ({ ...d, to: e.target.value }))} placeholder="To: email@example.com" className="h-7 text-[11px]" />
              <Input value={draft.subject} onChange={e => setDraft(d => ({ ...d, subject: e.target.value }))} placeholder="Subject" className="h-7 text-[11px]" />
              <Textarea value={draft.body} onChange={e => setDraft(d => ({ ...d, body: e.target.value }))} placeholder="Compose your message…" className="min-h-[80px] text-[11px]" />
              <div className="flex gap-1.5">
                <Button size="sm" variant="outline" className="h-7 text-[10px] gap-1 px-2" onClick={handleCopyDraft} disabled={!draft.body.trim()}>
                  {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  {copied ? 'Copied!' : 'Copy'}
                </Button>
                <Button size="sm" variant="outline" className="h-7 text-[10px] gap-1 px-2" onClick={handleSaveDraft} disabled={!draft.body.trim() || saving}>
                  <Save className="w-3 h-3" /> Save
                </Button>
                <Button size="sm" className="flex-1 h-7 text-[10px] gap-1" style={{ backgroundColor: agentColor }} onClick={handleOpenMailto} disabled={!draft.to.trim()}>
                  <ExternalLink className="w-3 h-3" /> Open in Email
                </Button>
              </div>
            </div>

            {/* Saved drafts queue */}
            {savedDrafts.length > 0 && (
              <div className="space-y-1">
                <p className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider px-1">Saved Drafts ({savedDrafts.length})</p>
                <div className="max-h-[200px] overflow-y-auto space-y-1">
                  {savedDrafts.map((d) => (
                    <div key={d.id} className={`p-2 rounded-lg ${CARDS_UNIFIED_BACKGROUNDS.fieldItem} border border-border/30 group`}>
                      <div className="flex items-start gap-2">
                        <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5" style={{ backgroundColor: `${agentColor}15` }}>
                          {d.source === 'agent' ? (
                            <span className="text-[8px]">🤖</span>
                          ) : (
                            <Mail className="w-2.5 h-2.5" style={{ color: agentColor }} />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[10px] font-medium text-foreground truncate">{d.subject || '(No subject)'}</p>
                          <p className="text-[9px] text-muted-foreground truncate">To: {d.to_email || '—'}</p>
                          <p className="text-[8px] text-muted-foreground/60 truncate mt-0.5">{d.body.slice(0, 60)}…</p>
                        </div>
                        <div className="flex items-center gap-0.5 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => handleEditDraft(d)} className="p-1 hover:bg-muted/50 rounded transition-colors">
                            <Edit3 className="w-3 h-3 text-muted-foreground" />
                          </button>
                          <button onClick={() => handleDeleteDraft(d.id)} className="p-1 hover:bg-destructive/10 rounded transition-colors">
                            <Trash2 className="w-3 h-3 text-destructive/70" />
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center justify-between mt-1.5 pt-1 border-t border-border/20">
                        <span className="text-[8px] text-muted-foreground">
                          {d.source === 'agent' ? '🤖 Agent drafted' : 'Manual'} · {new Date(d.updated_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        </span>
                        <Button
                          size="sm"
                          className="h-5 text-[8px] gap-0.5 px-2"
                          style={{ backgroundColor: agentColor }}
                          onClick={() => {
                            handleEditDraft(d);
                            setTimeout(() => {
                              const mailto = `mailto:${encodeURIComponent(d.to_email)}?subject=${encodeURIComponent(d.subject)}&body=${encodeURIComponent(d.body)}`;
                              window.open(mailto, '_blank');
                            }, 100);
                          }}
                        >
                          <ExternalLink className="w-2.5 h-2.5" /> Send
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </UnifiedCard>

      {/* Settings Dialog (includes Connect + Guardrails) */}
      <Dialog open={showSettings} onOpenChange={setShowSettings}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-sm flex items-center gap-2">
              <SettingsIcon className="w-4 h-4" /> Email Settings
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {/* Agent permissions */}
            <div className="space-y-1">
              <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground font-semibold`}>Agent Email Guardrails</p>
              <p className="text-[9px] text-muted-foreground">Strict boundaries to keep you in control.</p>
              <SettingToggle label="Allow agent to view email activity" description="View-only access to sent/received emails" checked={!!settings.allowAgentReadInbox} onChange={v => updateSetting('allowAgentReadInbox', v)} />
              <SettingToggle label="Inbox cleanup suggestions" description="Agent suggests organization without acting" checked={!!settings.inboxCleanupSuggestions} onChange={v => updateSetting('inboxCleanupSuggestions', v)} />
              <SettingToggle label="Allow agent to draft replies" description="Agent can prepare drafts for your review" checked={!!settings.allowAgentDraftReplies} onChange={v => updateSetting('allowAgentDraftReplies', v)} />
              <SettingToggle label="Allow agent to organize/label emails" description="Auto-categorize and label inbox messages" checked={!!settings.allowAgentOrganizeEmails} onChange={v => updateSetting('allowAgentOrganizeEmails', v)} />
              <SettingToggle label="Allow agent to send on your behalf" description="⚠️ Full send — requires explicit approval" checked={!!settings.allowAgentSendEmails} onChange={v => updateSetting('allowAgentSendEmails', v)} />
            </div>

            {/* Connect section */}
            <div className="border-t border-border/30 pt-3 space-y-2">
              <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground font-semibold`}>Connected Email</p>
              {[
                { name: 'Draft & Forward', status: 'ready', icon: <span className="text-[12px]">✉️</span> },
                {
                  name: 'Gmail / Google Workspace', status: 'available',
                  icon: <svg className="w-3.5 h-3.5" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>,
                  onClick: () => toast.info('Gmail integration requires Google OAuth setup — contact your admin.'),
                },
                {
                  name: 'Outlook / Microsoft 365', status: 'available',
                  icon: <svg className="w-3.5 h-3.5" viewBox="0 0 24 24"><path fill="#0078D4" d="M24 7.387v10.478c0 .23-.08.424-.238.583a.793.793 0 0 1-.584.238h-8.322V6.566h8.322c.228 0 .422.08.584.238.158.159.238.353.238.583zM7.5 2.595l-6.643 1.17A.896.896 0 0 0 0 4.636v14.728c0 .444.286.82.857.871L7.5 21.405V2.595z"/></svg>,
                  onClick: () => toast.info('Outlook integration requires Azure AD setup — contact your admin.'),
                },
                {
                  name: 'IMAP / SMTP', status: 'available',
                  icon: <span className="text-[12px]">📧</span>,
                  onClick: () => toast.info('IMAP/SMTP supports any email provider — contact your admin.'),
                },
              ].map(provider => (
                <button
                  key={provider.name}
                  onClick={(provider as any).onClick}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg border border-border/30 bg-background hover:bg-muted/30 transition-colors"
                >
                  <div className="w-6 h-6 rounded-md flex items-center justify-center bg-muted/40 flex-shrink-0">
                    {provider.icon}
                  </div>
                  <span className="text-[11px] font-medium text-foreground flex-1 text-left">{provider.name}</span>
                  {provider.status === 'ready' ? (
                    <span className="text-[8px] font-bold px-1.5 py-0.5 rounded-full bg-green-500/15 text-green-400 uppercase tracking-wider">Ready</span>
                  ) : (
                    <span className="text-[8px] font-bold px-1.5 py-0.5 rounded-full bg-muted/50 text-muted-foreground uppercase tracking-wider">Available</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function SettingToggle({ label, description, checked, onChange }: {
  label: string; description?: string; checked: boolean; onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between py-2 border-b border-border/20 last:border-b-0">
      <div className="flex-1 pr-3">
        <span className="text-[11px] text-foreground font-medium block">{label}</span>
        {description && <span className="text-[9px] text-muted-foreground">{description}</span>}
      </div>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}
