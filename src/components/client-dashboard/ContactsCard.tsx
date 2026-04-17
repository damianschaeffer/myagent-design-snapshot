import { useState, useRef } from 'react';
import { Users, ChevronUp, Plus, Search, Phone, Mail, Building2, Loader2, Upload, FileSpreadsheet, Contact, X, Settings as SettingsIcon } from 'lucide-react';
import { UnifiedCard } from '@/components/ui/UnifiedCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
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

interface ContactsCardProps {
  agentColor?: string;
  onClose?: () => void;
}

/** Parse a CSV string into an array of objects keyed by header names */
function parseCSV(text: string): Record<string, string>[] {
  const lines = text.split(/\r?\n/).filter(l => l.trim());
  if (lines.length < 2) return [];

  // Handle quoted values
  const parseLine = (line: string): string[] => {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') { inQuotes = !inQuotes; continue; }
      if (ch === ',' && !inQuotes) { result.push(current.trim()); current = ''; continue; }
      current += ch;
    }
    result.push(current.trim());
    return result;
  };

  const headers = parseLine(lines[0]).map(h => h.toLowerCase().replace(/[^a-z0-9_]/g, '_'));
  return lines.slice(1).map(line => {
    const vals = parseLine(line);
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => { obj[h] = vals[i] || ''; });
    return obj;
  });
}

/** Map common CSV header variations to our DB columns */
function mapContactRow(row: Record<string, string>) {
  const get = (...keys: string[]) => {
    for (const k of keys) {
      const val = row[k];
      if (val) return val;
    }
    return '';
  };

  return {
    first_name: get('first_name', 'firstname', 'first', 'name', 'contact_name'),
    last_name: get('last_name', 'lastname', 'last', 'surname'),
    email: get('email', 'e_mail', 'email_address', 'mail'),
    phone: get('phone', 'phone_number', 'tel', 'telephone', 'mobile', 'cell'),
    company: get('company', 'company_name', 'organization', 'org', 'business'),
    role: get('role', 'title', 'job_title', 'position'),
    notes: get('notes', 'note', 'comments', 'comment', 'description'),
    tags: get('tags', 'tag', 'labels', 'categories'),
  };
}

/** Normalize a phone number toward E.164 for caller ID matching.
 *  Telnyx stores callerPhone as +1XXXXXXXXXX — we need to match that. */
function normalizePhone(raw: string): string {
  // Strip everything except digits and leading +
  const digits = raw.replace(/[^\d+]/g, '');
  const nums = digits.replace(/\+/g, '');
  if (!nums) return '';
  // 10 digits → assume US, prepend +1
  if (nums.length === 10) return `+1${nums}`;
  // 11 digits starting with 1 → prepend +
  if (nums.length === 11 && nums[0] === '1') return `+${nums}`;
  // Already has + prefix → keep it
  if (digits.startsWith('+')) return digits;
  // Anything else → prepend + and hope for the best
  return `+${nums}`;
}

/** Parse a vCard (.vcf) string into contact rows.
 *  Handles vCard 2.1, 3.0, 4.0 from iPhone and Android exports. */
function parseVCard(text: string): ReturnType<typeof mapContactRow>[] {
  const contacts: ReturnType<typeof mapContactRow>[] = [];
  // Split into individual vCard blocks
  const cards = text.split(/(?=BEGIN:VCARD)/i).filter(c => c.trim());

  for (const card of cards) {
    if (!card.match(/BEGIN:VCARD/i)) continue;

    // Unfold continuation lines (RFC 2425: line starting with space/tab is continuation)
    const unfolded = card.replace(/\r?\n[ \t]/g, '');
    const lines = unfolded.split(/\r?\n/);

    let firstName = '';
    let lastName = '';
    let fullName = '';
    let email = '';
    let company = '';
    let role = '';
    let notes = '';
    const phones: { type: string; number: string }[] = [];

    for (const line of lines) {
      const colonIdx = line.indexOf(':');
      if (colonIdx < 0) continue;
      const field = line.substring(0, colonIdx).toUpperCase();
      const value = line.substring(colonIdx + 1).trim();
      if (!value) continue;

      // Structured name: N:Last;First;Middle;Prefix;Suffix
      if (field === 'N') {
        const parts = value.split(';');
        lastName = parts[0] || '';
        firstName = parts[1] || '';
      }
      // Formatted name (fallback if N is missing)
      else if (field === 'FN') {
        fullName = value;
      }
      // Phone numbers — field can be TEL, TEL;TYPE=CELL, TEL;TYPE=CELL,VOICE etc.
      else if (field.startsWith('TEL')) {
        const typePart = field.includes('TYPE=') ? field.split('TYPE=')[1] || '' : '';
        phones.push({ type: typePart.toUpperCase(), number: value });
      }
      // Email
      else if (field.startsWith('EMAIL')) {
        if (!email) email = value;
      }
      // Organization
      else if (field === 'ORG') {
        company = value.split(';')[0] || '';
      }
      // Title/Role
      else if (field === 'TITLE' || field === 'ROLE') {
        if (!role) role = value;
      }
      // Notes
      else if (field === 'NOTE') {
        notes = value.replace(/\\n/g, '\n').replace(/\\,/g, ',');
      }
    }

    // If no structured name, derive from formatted name
    if (!firstName && !lastName && fullName) {
      const parts = fullName.trim().split(/\s+/);
      firstName = parts[0] || '';
      lastName = parts.slice(1).join(' ');
    }

    // Pick best phone: prefer CELL/MOBILE, then IPHONE, then first available
    let bestPhone = '';
    const cellPhone = phones.find(p => p.type.includes('CELL') || p.type.includes('MOBILE'));
    const iphonePhone = phones.find(p => p.type.includes('IPHONE'));
    const picked = cellPhone || iphonePhone || phones[0];
    if (picked) bestPhone = normalizePhone(picked.number);

    // Skip contacts with no name or no phone (the whole point is caller ID)
    if (!firstName && !lastName) continue;
    if (!bestPhone) continue;

    contacts.push({
      first_name: firstName,
      last_name: lastName,
      email,
      phone: bestPhone,
      company,
      role,
      notes,
      tags: '',
    });
  }

  return contacts;
}

export function ContactsCard({ agentColor = '#0891B2', onClose }: ContactsCardProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { settings, updateSetting } = useCardSettings('contacts');
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '', phone: '',
    company: '', role: '', tags: '', notes: '',
  });

  // Import state (CSV or vCard)
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importPreview, setImportPreview] = useState<{ rows: ReturnType<typeof mapContactRow>[]; source: 'csv' | 'vcf' } | null>(null);
  const [importing, setImporting] = useState(false);

  const { data: contacts = [] } = useQuery({
    queryKey: ['client-contacts', user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('client_contacts')
        .select('*')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false })
        .limit(100);
      return data || [];
    },
    enabled: !!user?.id,
  });

  const filtered = search
    ? contacts.filter((c: any) =>
        `${c.first_name} ${c.last_name} ${c.email} ${c.company}`.toLowerCase().includes(search.toLowerCase())
      )
    : contacts;

  const handleSave = async () => {
    if (!form.firstName.trim() || !user?.id) return;
    setSaving(true);
    try {
      await supabase.from('client_contacts').insert({
        user_id: user.id,
        first_name: form.firstName,
        last_name: form.lastName || null,
        email: form.email || null,
        phone: form.phone || null,
        company: form.company || null,
        role: form.role || null,
        tags: form.tags ? form.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
        notes: form.notes || null,
        source: 'manual',
      });

      toast.success('Contact added');
      setForm({ firstName: '', lastName: '', email: '', phone: '', company: '', role: '', tags: '', notes: '' });
      setShowAdd(false);
      queryClient.invalidateQueries({ queryKey: ['client-contacts'] });
      queryClient.invalidateQueries({ queryKey: ['utility-card-data'] });
    } catch (err) {
      toast.error('Failed to save contact');
    } finally {
      setSaving(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isVcf = file.name.toLowerCase().endsWith('.vcf');
    const isCsv = file.name.toLowerCase().endsWith('.csv');
    if (!isVcf && !isCsv) {
      toast.error('Please upload a .vcf (contacts) or .csv file');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;

      if (isVcf) {
        const mapped = parseVCard(text);
        if (mapped.length === 0) {
          toast.error('No contacts with phone numbers found in this file.');
          return;
        }
        setImportPreview({ rows: mapped, source: 'vcf' });
      } else {
        const rows = parseCSV(text);
        if (rows.length === 0) {
          toast.error('No data found in CSV');
          return;
        }
        const mapped = rows.map(mapContactRow).filter(r => r.first_name);
        if (mapped.length === 0) {
          toast.error('No valid contacts found. Make sure your CSV has a "first_name" or "name" column.');
          return;
        }
        setImportPreview({ rows: mapped, source: 'csv' });
      }
    };
    reader.readAsText(file);
    // Reset input so same file can be re-selected
    e.target.value = '';
  };

  const handleImport = async () => {
    if (!importPreview?.rows.length || !user?.id) return;
    setImporting(true);
    try {
      const sourceLabel = importPreview.source === 'vcf' ? 'vcf_import' : 'csv_import';
      const insertRows = importPreview.rows.map(row => ({
        user_id: user.id,
        first_name: row.first_name,
        last_name: row.last_name || null,
        email: row.email || null,
        phone: row.phone ? (importPreview.source === 'vcf' ? row.phone : normalizePhone(row.phone) || row.phone) : null,
        company: row.company || null,
        role: row.role || null,
        tags: row.tags ? row.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
        notes: row.notes || null,
        source: sourceLabel,
      }));

      // Batch insert in chunks of 50
      const chunkSize = 50;
      for (let i = 0; i < insertRows.length; i += chunkSize) {
        const chunk = insertRows.slice(i, i + chunkSize);
        const { error } = await supabase.from('client_contacts').insert(chunk);
        if (error) throw error;
      }

      toast.success(`${importPreview.rows.length} contacts imported — caller ID is now active`);
      setImportPreview(null);
      queryClient.invalidateQueries({ queryKey: ['client-contacts'] });
      queryClient.invalidateQueries({ queryKey: ['utility-card-data'] });
    } catch (err) {
      toast.error(`Import failed — check your ${importPreview.source === 'vcf' ? 'contacts' : 'CSV'} file`);
    } finally {
      setImporting(false);
    }
  };

  return (
    <>
      <UnifiedCard animated hoverable topBorderColor={agentColor} className="p-0 overflow-hidden">
        <div className={`px-3 py-3 ${CARDS_UNIFIED_BACKGROUNDS.headerFooter} ${CARDS_UNIFIED_SHADOWS.header}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: agentColor }}>
                <Users className="w-4 h-4 text-white" />
              </div>
              <div>
                <h3 className={`${CARDS_UNIFIED_TYPOGRAPHY.title} text-foreground`}>Contacts</h3>
                <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>People & relationships</p>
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

        {/* Activity content (no tabs needed — single view) */}
        <div className="p-2 space-y-2">
          {/* Search + Add + Import */}
          <div className="flex gap-1.5">
            <div className="relative flex-1">
              <Search className="w-3 h-3 absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search contacts…" className="h-8 text-[11px] pl-7" />
            </div>
            {!showAdd && !importPreview && (
              <>
                <Button variant="outline" size="sm" className="h-8 text-[11px] gap-1 px-2" onClick={() => setShowAdd(true)}>
                  <Plus className="w-3.5 h-3.5" />
                </Button>
                <Button variant="outline" size="sm" className="h-8 text-[11px] gap-1 px-2" onClick={() => fileInputRef.current?.click()}>
                  <Upload className="w-3.5 h-3.5" />
                </Button>
                <input ref={fileInputRef} type="file" accept=".vcf,.csv" className="hidden" onChange={handleFileSelect} />
              </>
            )}
          </div>

          {/* Import Preview (CSV or vCard) */}
          {importPreview && (
            <div className="space-y-2 p-2 rounded-lg border border-border/40 bg-muted/20">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  {importPreview.source === 'vcf' ? (
                    <Contact className="w-3.5 h-3.5" style={{ color: agentColor }} />
                  ) : (
                    <FileSpreadsheet className="w-3.5 h-3.5" style={{ color: agentColor }} />
                  )}
                  <span className="text-[11px] font-semibold text-foreground">
                    {importPreview.rows.length} contact{importPreview.rows.length !== 1 ? 's' : ''} ready
                  </span>
                </div>
                <button onClick={() => setImportPreview(null)} className="p-0.5 hover:bg-muted/50 rounded">
                  <X className="w-3 h-3 text-muted-foreground" />
                </button>
              </div>
              {importPreview.source === 'vcf' && (
                <p className="text-[9px] text-muted-foreground/80">
                  Your agent will greet these callers by name
                </p>
              )}
              <div className="max-h-[160px] overflow-y-auto rounded border border-border/20">
                <table className="w-full text-[9px]">
                  <thead>
                    <tr className="bg-muted/30 sticky top-0">
                      <th className="text-left px-1.5 py-1 font-semibold text-muted-foreground">Name</th>
                      <th className="text-left px-1.5 py-1 font-semibold text-muted-foreground">Phone</th>
                      <th className="text-left px-1.5 py-1 font-semibold text-muted-foreground">
                        {importPreview.source === 'vcf' ? 'Email' : 'Company'}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {importPreview.rows.slice(0, 10).map((row, i) => (
                      <tr key={i} className="border-t border-border/10">
                        <td className="px-1.5 py-1 text-foreground">{row.first_name} {row.last_name}</td>
                        <td className="px-1.5 py-1 text-muted-foreground truncate max-w-[100px]">{row.phone || '—'}</td>
                        <td className="px-1.5 py-1 text-muted-foreground truncate max-w-[80px]">
                          {importPreview.source === 'vcf' ? (row.email || '—') : (row.company || '—')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {importPreview.rows.length > 10 && (
                  <p className="text-[8px] text-muted-foreground text-center py-1">+{importPreview.rows.length - 10} more contacts</p>
                )}
              </div>
              <div className="flex gap-1.5">
                <Button size="sm" className="flex-1 h-7 text-[11px] text-white" style={{ backgroundColor: agentColor }} onClick={handleImport} disabled={importing}>
                  {importing ? <Loader2 className="w-3 h-3 animate-spin" /> : `Import ${importPreview.rows.length} Contacts`}
                </Button>
                <Button size="sm" variant="ghost" className="h-7 text-[11px]" onClick={() => setImportPreview(null)}>Cancel</Button>
              </div>
            </div>
          )}

          {/* Manual add form */}
          {showAdd && (
            <div className="space-y-2 p-2 rounded-lg border border-border/40 bg-muted/20">
              <div className="grid grid-cols-2 gap-1.5">
                <Input value={form.firstName} onChange={e => setForm(f => ({ ...f, firstName: e.target.value }))} placeholder="First name *" className="h-8 text-[11px]" />
                <Input value={form.lastName} onChange={e => setForm(f => ({ ...f, lastName: e.target.value }))} placeholder="Last name" className="h-8 text-[11px]" />
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <Input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="Email" className="h-8 text-[11px]" />
                <Input type="tel" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="Phone" className="h-8 text-[11px]" />
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <Input value={form.company} onChange={e => setForm(f => ({ ...f, company: e.target.value }))} placeholder="Company" className="h-8 text-[11px]" />
                <Input value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))} placeholder="Role" className="h-8 text-[11px]" />
              </div>
              <Input value={form.tags} onChange={e => setForm(f => ({ ...f, tags: e.target.value }))} placeholder="Tags (comma-separated)" className="h-8 text-[11px]" />
              <Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Notes…" className="min-h-[50px] text-[11px]" />
              <div className="flex gap-1.5">
                <Button size="sm" className="flex-1 h-7 text-[11px]" style={{ backgroundColor: agentColor }} onClick={handleSave} disabled={!form.firstName.trim() || saving}>
                  {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Save Contact'}
                </Button>
                <Button size="sm" variant="ghost" className="h-7 text-[11px]" onClick={() => setShowAdd(false)}>Cancel</Button>
              </div>
            </div>
          )}

          {/* Contact list */}
          <div className="max-h-[300px] overflow-y-auto space-y-1">
            {filtered.length === 0 && !showAdd && !importPreview && (
              <div className="p-4 text-center space-y-3">
                <div className="space-y-1">
                  <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-foreground font-medium block`}>Import your contacts</span>
                  <span className="text-[9px] text-muted-foreground block">
                    Your agent will greet callers by name
                  </span>
                </div>
                <div className="flex flex-col gap-1.5 items-center">
                  <Button variant="outline" size="sm" className="h-8 text-[10px] gap-1.5 w-full max-w-[200px]" onClick={() => fileInputRef.current?.click()}>
                    <Contact className="w-3.5 h-3.5" /> Import from Phone (.vcf)
                  </Button>
                  <span className="text-[8px] text-muted-foreground">or drag a .csv file</span>
                </div>
              </div>
            )}
            {filtered.map((c: any) => (
              <div key={c.id} className={`p-2 rounded-lg ${CARDS_UNIFIED_BACKGROUNDS.fieldItem} border border-border/30`}>
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0" style={{ backgroundColor: agentColor }}>
                    {c.first_name[0]}{c.last_name?.[0] || ''}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] font-medium text-foreground truncate">
                      {c.first_name} {c.last_name || ''}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      {c.company && (
                        <span className="flex items-center gap-0.5 text-[9px] text-muted-foreground">
                          <Building2 className="w-2.5 h-2.5" />{c.company}
                        </span>
                      )}
                      {c.email && (
                        <span className="flex items-center gap-0.5 text-[9px] text-muted-foreground">
                          <Mail className="w-2.5 h-2.5" />{c.email}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                {c.tags?.length > 0 && (
                  <div className="flex flex-wrap gap-0.5 mt-1 ml-9">
                    {c.tags.map((tag: string) => (
                      <Badge key={tag} variant="secondary" className="text-[8px] px-1 py-0 h-3.5">{tag}</Badge>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </UnifiedCard>

      {/* Settings Dialog (includes Connect + Guardrails) */}
      <Dialog open={showSettings} onOpenChange={setShowSettings}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-sm flex items-center gap-2">
              <SettingsIcon className="w-4 h-4" /> Contacts Settings
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {/* Agent permissions */}
            <div className="space-y-1">
              <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground font-semibold`}>Agent Contact Guardrails</p>
              <p className="text-[9px] text-muted-foreground">Control what your agent can do with your contacts</p>
              <SettingToggle label="Allow agent to view contacts" description="View-only access to your contact list" checked={!!settings.allowAgentView} onChange={v => updateSetting('allowAgentView', v)} />
              <SettingToggle label="Allow agent to suggest follow-ups" description="Agent can recommend when to reach out" checked={!!settings.allowAgentSuggestFollowups} onChange={v => updateSetting('allowAgentSuggestFollowups', v)} />
              <SettingToggle label="Allow agent to draft messages to contacts" description="Agent can prepare messages for your review" checked={!!settings.allowAgentDraftMessages} onChange={v => updateSetting('allowAgentDraftMessages', v)} />
            </div>

            {/* Connect section */}
            <div className="border-t border-border/30 pt-3 space-y-2">
              <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground font-semibold`}>Connected Sources</p>
              <p className={`text-[9px] text-muted-foreground`}>Sync contacts so your agent stays up to date</p>
              {[
                { name: 'Phone Contacts (.vcf)', status: 'ready', icon: <Contact className="w-4 h-4" style={{ color: agentColor }} />, onClick: () => { setShowSettings(false); setTimeout(() => fileInputRef.current?.click(), 100); } },
                { name: 'CSV Upload', status: 'ready', icon: <FileSpreadsheet className="w-4 h-4" style={{ color: agentColor }} />, onClick: () => { setShowSettings(false); setTimeout(() => fileInputRef.current?.click(), 100); } },
                { name: 'Google Contacts', status: 'available', icon: (
                  <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                  </svg>
                ), onClick: () => toast.info('Google Contacts — contact your admin to configure this integration.') },
                { name: 'Outlook / Microsoft 365', status: 'available', icon: (
                  <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
                    <path d="M24 7.387v10.478c0 .23-.08.424-.238.576a.806.806 0 01-.587.234h-8.55V6.576h8.55c.224 0 .417.08.576.238.16.153.24.346.249.573zM14.625 3.258v17.484L0 18.516V5.484l14.625-2.226z" fill="#0078D4"/>
                    <path d="M8.8 9.6c-.66-.45-1.47-.675-2.43-.675-1.05 0-1.89.36-2.52 1.08-.63.72-.945 1.62-.945 2.7 0 1.14.3 2.07.9 2.79.6.72 1.38 1.08 2.34 1.08 1.02 0 1.86-.24 2.52-.72v-1.62c-.6.54-1.26.81-1.98.81-.66 0-1.2-.24-1.62-.72-.42-.48-.63-1.11-.63-1.89 0-.78.21-1.41.63-1.89.42-.48.96-.72 1.62-.72.72 0 1.32.27 1.8.81V9.6h.27z" fill="white"/>
                  </svg>
                ), onClick: () => toast.info('Outlook integration — contact your admin to configure.') },
                { name: 'HubSpot CRM', status: 'available', icon: <span className="text-[12px]">🟠</span>, onClick: () => toast.info('HubSpot CRM — contact your admin to configure.') },
              ].map((provider) => (
                <button
                  key={provider.name}
                  onClick={provider.onClick}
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
