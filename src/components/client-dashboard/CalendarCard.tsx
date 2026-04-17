import { useState, useMemo } from 'react';
import { CalendarDays, ChevronUp, Plus, Clock, MapPin, Loader2, ChevronLeft, ChevronRight, Trash2, Link2, Settings as SettingsIcon } from 'lucide-react';
import { UnifiedCard } from '@/components/ui/UnifiedCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useCardSettings } from '@/hooks/useCardSettings';
import { toast } from 'sonner';
import {
  CARDS_UNIFIED_TYPOGRAPHY,
  CARDS_UNIFIED_BACKGROUNDS,
  CARDS_UNIFIED_SHADOWS,
} from '@/config/cardsUnified';
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  addDays,
  addMonths,
  subMonths,
  isSameDay,
  isSameMonth,
  isToday,
  parseISO,
} from 'date-fns';

interface CalendarCardProps {
  agentColor?: string;
  onClose?: () => void;
}

const EVENT_TYPES = [
  { value: 'meeting', label: 'Meeting', emoji: '🤝' },
  { value: 'reminder', label: 'Reminder', emoji: '🔔' },
  { value: 'deadline', label: 'Deadline', emoji: '⏰' },
  { value: 'block', label: 'Focus Block', emoji: '🧘' },
  { value: 'call', label: 'Call', emoji: '📞' },
  { value: 'availability', label: 'Availability', emoji: '✅' },
];

const DAY_LABELS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const HOURS = Array.from({ length: 24 }, (_, i) => i);

export function CalendarCard({ agentColor = '#9333EA', onClose }: CalendarCardProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { settings, updateSetting } = useCardSettings('calendar');
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [view, setView] = useState<'month' | 'day'>('month');
  const [showAdd, setShowAdd] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showGoogleSetup, setShowGoogleSetup] = useState(false);
  const [calendarIdInput, setCalendarIdInput] = useState((settings.googleCalendarId as string) || '');
  const [testingConnection, setTestingConnection] = useState(false);
  const [form, setForm] = useState({
    title: '', description: '', startTime: '', endTime: '',
    location: '', eventType: 'meeting', notes: '',
  });

  // Fetch Google service account info when setup dialog opens
  const { data: serviceInfo } = useQuery({
    queryKey: ['calendar-service-info'],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke('get-calendar-service-info');
      if (error) throw error;
      return data as { configured: boolean; serviceAccountEmail?: string; error?: string };
    },
    enabled: showGoogleSetup,
  });

  const testGoogleConnection = async () => {
    if (!calendarIdInput.trim()) {
      toast.error('Please enter your Google Calendar ID (usually your Gmail address)');
      return;
    }
    setTestingConnection(true);
    try {
      const { data, error } = await supabase.functions.invoke('fetch-calendar-availability', {
        body: { calendarId: calendarIdInput.trim(), daysAhead: 1 },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      // Success — save the calendar ID
      updateSetting('googleCalendarId', calendarIdInput.trim());
      updateSetting('googleCalendarConnected', true);
      toast.success('Google Calendar connected! Your agent can now see your availability.');
      setShowGoogleSetup(false);
    } catch (e: any) {
      toast.error(`Connection failed: ${e.message || 'Could not access calendar. Did you share it with the service account?'}`);
    } finally {
      setTestingConnection(false);
    }
  };

  // Fetch events for a wide range (current month ± 1)
  const rangeStart = startOfMonth(subMonths(currentMonth, 1));
  const rangeEnd = endOfMonth(addMonths(currentMonth, 1));

  const { data: events = [] } = useQuery({
    queryKey: ['client-calendar', user?.id, rangeStart.toISOString()],
    queryFn: async () => {
      const { data } = await supabase
        .from('client_calendar_events')
        .select('*')
        .eq('user_id', user!.id)
        .gte('start_at', rangeStart.toISOString())
        .lte('start_at', rangeEnd.toISOString())
        .order('start_at', { ascending: true })
        .limit(200);
      return data || [];
    },
    enabled: !!user?.id,
  });

  const addMutation = useMutation({
    mutationFn: async () => {
      if (!form.title.trim() || !user?.id) return;
      const dateStr = format(selectedDate, 'yyyy-MM-dd');
      const startAt = form.startTime ? `${dateStr}T${form.startTime}:00` : `${dateStr}T09:00:00`;
      const endAt = form.endTime ? `${dateStr}T${form.endTime}:00` : undefined;

      const { error } = await supabase.from('client_calendar_events').insert({
        user_id: user.id,
        title: form.title,
        description: form.description || null,
        start_at: startAt,
        end_at: endAt || null,
        location: form.location || null,
        event_type: form.eventType,
        notes: form.notes || null,
        source: 'manual',
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Event added');
      setForm({ title: '', description: '', startTime: '', endTime: '', location: '', eventType: 'meeting', notes: '' });
      setShowAdd(false);
      queryClient.invalidateQueries({ queryKey: ['client-calendar'] });
      queryClient.invalidateQueries({ queryKey: ['utility-card-data'] });
    },
    onError: () => toast.error('Failed to save event'),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('client_calendar_events').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Event deleted');
      queryClient.invalidateQueries({ queryKey: ['client-calendar'] });
    },
  });

  // Build calendar grid
  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const gridStart = startOfWeek(monthStart);
    const gridEnd = endOfWeek(monthEnd);

    const days: Date[] = [];
    let day = gridStart;
    while (day <= gridEnd) {
      days.push(day);
      day = addDays(day, 1);
    }
    return days;
  }, [currentMonth]);

  // Events by date for dot indicators
  const eventsByDate = useMemo(() => {
    const map: Record<string, any[]> = {};
    events.forEach((ev: any) => {
      const key = format(parseISO(ev.start_at), 'yyyy-MM-dd');
      if (!map[key]) map[key] = [];
      map[key].push(ev);
    });
    return map;
  }, [events]);

  const selectedDateStr = format(selectedDate, 'yyyy-MM-dd');
  const selectedDayEvents = eventsByDate[selectedDateStr] || [];

  return (
    <>
      <UnifiedCard animated hoverable topBorderColor={agentColor} className="p-0 overflow-hidden">
        {/* Header */}
        <div className={`px-3 py-3 ${CARDS_UNIFIED_BACKGROUNDS.headerFooter} ${CARDS_UNIFIED_SHADOWS.header}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: agentColor }}>
                <CalendarDays className="w-4 h-4 text-white" />
              </div>
              <div>
                <h3 className={`${CARDS_UNIFIED_TYPOGRAPHY.title} text-foreground`}>Calendar</h3>
                <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>
                  {events.length} event{events.length !== 1 ? 's' : ''} this period
                </p>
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

        {/* Calendar content */}
        <div className="p-2 space-y-2">
          {view === 'month' ? (
            <>
              {/* Mini Calendar */}
              <div className="rounded-lg border border-border/30 bg-background p-2">
                <div className="flex items-center justify-between mb-2">
                  <button onClick={() => setCurrentMonth(m => subMonths(m, 1))} className="p-1 hover:bg-muted/50 rounded transition-colors">
                    <ChevronLeft className="w-3.5 h-3.5 text-muted-foreground" />
                  </button>
                  <span className="text-[11px] font-bold text-foreground">
                    {format(currentMonth, 'MMMM yyyy')}
                  </span>
                  <button onClick={() => setCurrentMonth(m => addMonths(m, 1))} className="p-1 hover:bg-muted/50 rounded transition-colors">
                    <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
                  </button>
                </div>

                <div className="grid grid-cols-7 gap-0.5 mb-1">
                  {DAY_LABELS.map(d => (
                    <div key={d} className="text-center text-[9px] font-medium text-muted-foreground py-0.5">{d}</div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-0.5">
                  {calendarDays.map(day => {
                    const dayKey = format(day, 'yyyy-MM-dd');
                    const dayEventCount = eventsByDate[dayKey]?.length || 0;
                    const isSelected = isSameDay(day, selectedDate);
                    const isCurrentMonth = isSameMonth(day, currentMonth);
                    const isTodayDate = isToday(day);

                    return (
                      <button
                        key={dayKey}
                        onClick={() => {
                          setSelectedDate(day);
                          setView('day');
                        }}
                        className={`
                          relative w-full aspect-square flex items-center justify-center rounded-md text-[10px] font-medium transition-all
                          ${isSelected ? 'text-white' : isTodayDate ? 'text-primary font-bold ring-1 ring-primary/40' : isCurrentMonth ? 'text-foreground hover:bg-muted/50' : 'text-muted-foreground/40'}
                        `}
                        style={isSelected ? { backgroundColor: agentColor } : undefined}
                      >
                        {format(day, 'd')}
                        {dayEventCount > 0 && !isSelected && (
                          <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 flex gap-0.5">
                            {Array.from({ length: Math.min(dayEventCount, 3) }).map((_, i) => (
                              <span key={i} className="w-1 h-1 rounded-full" style={{ backgroundColor: agentColor }} />
                            ))}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quick summary below calendar */}
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-bold text-foreground">
                  {isToday(selectedDate) ? 'Today' : format(selectedDate, 'EEE, MMM d')}
                  <span className="text-muted-foreground font-normal ml-1">
                    · {selectedDayEvents.length} event{selectedDayEvents.length !== 1 ? 's' : ''}
                  </span>
                </span>
                <div className="flex gap-1">
                  <Button variant="ghost" size="sm" className="h-6 px-2 text-[10px]" onClick={() => setView('day')} style={{ color: agentColor }}>
                    View Day →
                  </Button>
                </div>
              </div>

              {/* Brief event list */}
              {selectedDayEvents.length > 0 && (
                <div className="space-y-1">
                  {selectedDayEvents.slice(0, 3).map((ev: any) => {
                    const typeInfo = EVENT_TYPES.find(t => t.value === ev.event_type);
                    return (
                      <div key={ev.id} className="flex items-center gap-2 px-2 py-1.5 rounded-md bg-muted/20 cursor-pointer hover:bg-muted/40 transition-colors" onClick={() => setView('day')}>
                        <span className="text-[10px]">{typeInfo?.emoji || '📅'}</span>
                        <span className="text-[10px] font-medium text-foreground truncate flex-1">{ev.title}</span>
                        <span className="text-[9px] text-muted-foreground">{format(parseISO(ev.start_at), 'h:mm a')}</span>
                      </div>
                    );
                  })}
                  {selectedDayEvents.length > 3 && (
                    <button onClick={() => setView('day')} className="text-[9px] px-2 font-medium" style={{ color: agentColor }}>
                      +{selectedDayEvents.length - 3} more
                    </button>
                  )}
                </div>
              )}
            </>
          ) : (
            /* ═══ DAY VIEW ═══ */
            <>
              {/* Day view header */}
              <div className="flex items-center justify-between">
                <button onClick={() => setView('month')} className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors">
                  <ChevronLeft className="w-3.5 h-3.5" /> Back
                </button>
                <span className="text-[12px] font-bold text-foreground">
                  {isToday(selectedDate) ? 'Today' : format(selectedDate, 'EEEE')} · {format(selectedDate, 'MMM d, yyyy')}
                </span>
                <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => setShowAdd(!showAdd)}>
                  <Plus className="w-3.5 h-3.5" style={{ color: agentColor }} />
                </Button>
              </div>

              {/* Day navigation */}
              <div className="flex items-center justify-between px-1">
                <button onClick={() => setSelectedDate(d => addDays(d, -1))} className="p-1 hover:bg-muted/50 rounded transition-colors">
                  <ChevronLeft className="w-3 h-3 text-muted-foreground" />
                </button>
                <button
                  onClick={() => { setSelectedDate(new Date()); }}
                  className="text-[9px] font-medium px-2 py-0.5 rounded-full hover:bg-muted/50 transition-colors"
                  style={{ color: agentColor }}
                >
                  Go to Today
                </button>
                <button onClick={() => setSelectedDate(d => addDays(d, 1))} className="p-1 hover:bg-muted/50 rounded transition-colors">
                  <ChevronRight className="w-3 h-3 text-muted-foreground" />
                </button>
              </div>

              {/* Add event form */}
              {showAdd && (
                <div className="space-y-2 p-2 rounded-lg border border-border/40 bg-muted/20">
                  <Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Event title" className="h-8 text-[11px]" />
                  <div className="grid grid-cols-2 gap-1.5">
                    <Input type="time" value={form.startTime} onChange={e => setForm(f => ({ ...f, startTime: e.target.value }))} placeholder="Start" className="h-8 text-[11px]" />
                    <Input type="time" value={form.endTime} onChange={e => setForm(f => ({ ...f, endTime: e.target.value }))} placeholder="End" className="h-8 text-[11px]" />
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <Input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="📍 Location" className="h-8 text-[11px]" />
                    <select value={form.eventType} onChange={e => setForm(f => ({ ...f, eventType: e.target.value }))} className="h-8 text-[11px] px-2 rounded border border-border/50 bg-background text-foreground">
                      {EVENT_TYPES.map(t => <option key={t.value} value={t.value}>{t.emoji} {t.label}</option>)}
                    </select>
                  </div>
                  <Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Notes…" className="min-h-[40px] text-[11px]" />
                  <div className="flex gap-1.5">
                    <Button size="sm" className="flex-1 h-7 text-[11px] text-white" style={{ backgroundColor: agentColor }} onClick={() => addMutation.mutate()} disabled={!form.title.trim() || addMutation.isPending}>
                      {addMutation.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : `Add to ${format(selectedDate, 'MMM d')}`}
                    </Button>
                    <Button size="sm" variant="ghost" className="h-7 text-[11px]" onClick={() => setShowAdd(false)}>Cancel</Button>
                  </div>
                </div>
              )}

              {/* Hourly timeline */}
              <div className="max-h-[340px] overflow-y-auto rounded-lg border border-border/30 bg-background">
                {HOURS.map(hour => {
                  const hourEvents = selectedDayEvents.filter((ev: any) => {
                    const evHour = parseISO(ev.start_at).getHours();
                    return evHour === hour;
                  });
                  const isPast = isToday(selectedDate) && hour < new Date().getHours();
                  const isCurrentHour = isToday(selectedDate) && hour === new Date().getHours();

                  return (
                    <div
                      key={hour}
                      className={`flex border-b border-border/20 min-h-[36px] ${isPast ? 'opacity-40' : ''} ${isCurrentHour ? 'bg-primary/5' : ''}`}
                    >
                      {/* Time label */}
                      <div className="w-12 flex-shrink-0 py-1.5 pr-2 text-right">
                        <span className={`text-[9px] font-medium ${isCurrentHour ? 'text-primary' : 'text-muted-foreground'}`}>
                          {hour === 0 ? '12 AM' : hour < 12 ? `${hour} AM` : hour === 12 ? '12 PM' : `${hour - 12} PM`}
                        </span>
                      </div>

                      {/* Events in this hour */}
                      <div className="flex-1 py-1 pr-1.5 space-y-0.5 border-l border-border/20 pl-1.5">
                        {isCurrentHour && (
                          <div className="flex items-center gap-1 -ml-3">
                            <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                            <div className="flex-1 h-px bg-primary/50" />
                          </div>
                        )}
                        {hourEvents.map((ev: any) => {
                          const typeInfo = EVENT_TYPES.find(t => t.value === ev.event_type);
                          return (
                            <div
                              key={ev.id}
                              className="rounded-md p-1.5 group cursor-default"
                              style={{ backgroundColor: `${agentColor}15`, borderLeft: `2px solid ${agentColor}` }}
                            >
                              <div className="flex items-start justify-between gap-1">
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1">
                                    <span className="text-[9px]">{typeInfo?.emoji || '📅'}</span>
                                    <p className="text-[10px] font-semibold text-foreground truncate">{ev.title}</p>
                                  </div>
                                  <div className="flex items-center gap-1.5 mt-0.5">
                                    <span className="text-[8px] text-muted-foreground">
                                      {format(parseISO(ev.start_at), 'h:mm a')}
                                      {ev.end_at && ` – ${format(parseISO(ev.end_at), 'h:mm a')}`}
                                    </span>
                                    {ev.location && (
                                      <span className="flex items-center gap-0.5 text-[8px] text-muted-foreground">
                                        <MapPin className="w-2 h-2" /> {ev.location}
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <button onClick={() => deleteMutation.mutate(ev.id)} className="opacity-0 group-hover:opacity-100 p-0.5 hover:bg-destructive/20 rounded transition-all">
                                  <Trash2 className="w-2.5 h-2.5 text-destructive" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </UnifiedCard>

      {/* Settings Dialog (includes Connect + Guardrails) */}
      <Dialog open={showSettings} onOpenChange={setShowSettings}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-sm flex items-center gap-2">
              <SettingsIcon className="w-4 h-4" /> Calendar Settings
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {/* Agent permissions */}
            <div className="space-y-1">
              <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground font-semibold`}>Agent Calendar Guardrails</p>
              <p className="text-[9px] text-muted-foreground">Control what your agent can do with your calendar</p>
              <SettingToggle label="Allow agent to view calendar" description="View-only access to your schedule" checked={!!settings.allowAgentView} onChange={v => updateSetting('allowAgentView', v)} />
              <SettingToggle label="Allow agent to suggest scheduling" description="Agent can recommend meeting times" checked={!!settings.allowAgentSuggestScheduling} onChange={v => updateSetting('allowAgentSuggestScheduling', v)} />
              <SettingToggle label="Allow agent to send reminders" description="Proactive event reminders" checked={!!settings.allowAgentSendReminders} onChange={v => updateSetting('allowAgentSendReminders', v)} />
              <SettingToggle label="Allow agent to book during calls" description="⚠️ Auto-book appointments on calls" checked={!!settings.allowAgentBookDuringCalls} onChange={v => updateSetting('allowAgentBookDuringCalls', v)} />
            </div>

            {/* Connect section */}
            <div className="border-t border-border/30 pt-3 space-y-2">
              <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground font-semibold`}>Connected Calendars</p>
              <p className="text-[9px] text-muted-foreground">Sync a calendar so your agent knows your availability</p>
                {[
                {
                  name: 'Google Calendar', status: settings.googleCalendarConnected ? 'connected' : 'ready',
                  icon: (
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                    </svg>
                  ),
                  onClick: () => setShowGoogleSetup(true),
                },
                {
                  name: 'Outlook / Microsoft 365', status: 'available',
                  icon: (
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
                      <path fill="#0078D4" d="M24 7.387v10.478c0 .23-.08.424-.238.583a.793.793 0 0 1-.584.238h-8.322V6.566h8.322c.228 0 .422.08.584.238.158.159.238.353.238.583zM7.5 2.595l-6.643 1.17A.896.896 0 0 0 0 4.636v14.728c0 .444.286.82.857.871L7.5 21.405V2.595z"/>
                    </svg>
                  ),
                  onClick: () => toast.info('Outlook integration requires Azure AD setup — contact your admin.'),
                },
                { name: 'Calendly', status: 'available', icon: <span className="text-[12px]">📅</span>, onClick: () => toast.info('Calendly integration uses API key auth — easy to set up.') },
                { name: 'Cal.com', status: 'available', icon: <span className="text-[12px]">🗓️</span>, onClick: () => toast.info('Cal.com integration uses API key auth — easy to set up.') },
              ].map(provider => (
                <button
                  key={provider.name}
                  onClick={provider.onClick}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg border border-border/30 bg-background hover:bg-muted/30 transition-colors"
                >
                  <div className="w-6 h-6 rounded-md flex items-center justify-center bg-muted/40 flex-shrink-0">
                    {provider.icon}
                  </div>
                  <span className="text-[11px] font-medium text-foreground flex-1 text-left">{provider.name}</span>
                  {provider.status === 'connected' ? (
                    <span className="text-[8px] font-bold px-1.5 py-0.5 rounded-full bg-green-500/20 text-green-400 uppercase tracking-wider">Connected</span>
                  ) : provider.status === 'ready' ? (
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

      {/* Google Calendar Setup Dialog */}
      <Dialog open={showGoogleSetup} onOpenChange={setShowGoogleSetup}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-sm flex items-center gap-2">
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              Connect Google Calendar
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {!serviceInfo?.configured ? (
              <div className="text-center py-4">
                <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-muted-foreground" />
                <p className="text-[11px] text-muted-foreground">Checking service account configuration...</p>
              </div>
            ) : (
              <>
                {/* Step 1: Share calendar */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-primary/20 text-primary text-[10px] font-bold flex items-center justify-center">1</span>
                    <p className="text-[11px] font-semibold text-foreground">Share your Google Calendar</p>
                  </div>
                  <p className="text-[10px] text-muted-foreground ml-7">
                    Open Google Calendar → Settings → Share with specific people → Add:
                  </p>
                  <div className="ml-7 bg-muted/30 rounded-lg p-2 flex items-center gap-2">
                    <code className="text-[9px] text-foreground font-mono break-all flex-1">
                      {serviceInfo.serviceAccountEmail}
                    </code>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-6 px-2 text-[9px]"
                      onClick={() => {
                        navigator.clipboard.writeText(serviceInfo.serviceAccountEmail || '');
                        toast.success('Email copied!');
                      }}
                    >
                      Copy
                    </Button>
                  </div>
                  <p className="text-[9px] text-muted-foreground ml-7">
                    Set permission to <strong>"See all event details"</strong>
                  </p>
                </div>

                {/* Step 2: Enter calendar ID */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-primary/20 text-primary text-[10px] font-bold flex items-center justify-center">2</span>
                    <p className="text-[11px] font-semibold text-foreground">Enter your Calendar ID</p>
                  </div>
                  <p className="text-[10px] text-muted-foreground ml-7">
                    Usually your Gmail address (e.g. you@gmail.com)
                  </p>
                  <div className="ml-7">
                    <Input
                      value={calendarIdInput}
                      onChange={(e) => setCalendarIdInput(e.target.value)}
                      placeholder="you@gmail.com"
                      className="h-8 text-[11px]"
                    />
                  </div>
                </div>

                {/* Connect button */}
                <Button
                  onClick={testGoogleConnection}
                  disabled={testingConnection || !calendarIdInput.trim()}
                  className="w-full h-8 text-[11px]"
                  style={{ backgroundColor: agentColor }}
                >
                  {testingConnection ? (
                    <><Loader2 className="w-3 h-3 animate-spin mr-1.5" /> Testing connection...</>
                  ) : (
                    <><Link2 className="w-3 h-3 mr-1.5" /> Connect Calendar</>
                  )}
                </Button>

                {settings.googleCalendarConnected && (
                  <p className="text-[9px] text-green-400 text-center">
                    ✓ Currently connected as {settings.googleCalendarId as string}
                  </p>
                )}
              </>
            )}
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
