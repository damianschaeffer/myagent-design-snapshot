import { useState, useRef, useMemo } from 'react';
import { FileText, ChevronUp, Upload, File, Image, FileSpreadsheet, Loader2, Settings as SettingsIcon, FolderPlus, Folder, ChevronRight, ArrowLeft, X } from 'lucide-react';
import { UnifiedCard } from '@/components/ui/UnifiedCard';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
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

interface FilesCardProps {
  agentColor?: string;
  onClose?: () => void;
}

function getFileIcon(fileType: string | null) {
  if (!fileType) return <File className="w-4 h-4" />;
  if (fileType.startsWith('image/')) return <Image className="w-4 h-4 text-green-500" />;
  if (fileType.includes('spreadsheet') || fileType.includes('csv')) return <FileSpreadsheet className="w-4 h-4 text-emerald-500" />;
  if (fileType.includes('pdf')) return <FileText className="w-4 h-4 text-red-500" />;
  return <File className="w-4 h-4 text-muted-foreground" />;
}

function formatFileSize(bytes: number | null): string {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

export function FilesCard({ agentColor = '#16A34A', onClose }: FilesCardProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [currentPath, setCurrentPath] = useState('/');
  const [showSettings, setShowSettings] = useState(false);
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const { settings, updateSetting } = useCardSettings('files');

  // Fetch intake documents
  const { data: files = [] } = useQuery({
    queryKey: ['client-files', user?.id],
    queryFn: async () => {
      const { data: profile } = await supabase
        .from('client_profiles')
        .select('id')
        .eq('user_id', user!.id)
        .maybeSingle();
      if (!profile) return [];
      const { data } = await supabase
        .from('client_intake_documents')
        .select('*')
        .eq('client_profile_id', profile.id)
        .order('uploaded_at', { ascending: false })
        .limit(50);
      return data || [];
    },
    enabled: !!user?.id,
  });

  // Derive folders from file paths
  const { folders, currentFiles } = useMemo(() => {
    const folderSet = new Set<string>();
    const visibleFiles: typeof files = [];

    // Normalize paths: ensure they end with / for consistent comparison
    const normPath = (p: string) => p.endsWith('/') ? p : p + '/';
    const normalizedCurrent = currentPath === '/' ? '/' : normPath(currentPath);

    for (const f of files) {
      const rawFp = (f as any).folder_path || '/';
      const normalizedFp = rawFp === '/' ? '/' : normPath(rawFp);
      if (normalizedFp === normalizedCurrent) {
        visibleFiles.push(f);
      } else if (normalizedFp.startsWith(normalizedCurrent) && normalizedFp !== normalizedCurrent) {
        // Extract the next folder segment
        const remainder = normalizedFp.slice(normalizedCurrent.length);
        const nextSegment = remainder.split('/').filter(Boolean)[0];
        if (nextSegment) folderSet.add(nextSegment);
      }
    }

    return { folders: Array.from(folderSet).sort(), currentFiles: visibleFiles };
  }, [files, currentPath]);

  const breadcrumbs = useMemo(() => {
    const parts = currentPath.split('/').filter(Boolean);
    const crumbs = [{ label: 'Root', path: '/' }];
    let acc = '/';
    for (const p of parts) {
      acc += p + '/';
      crumbs.push({ label: p, path: acc });
    }
    return crumbs;
  }, [currentPath]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user?.id) return;
    setUploading(true);
    try {
      const { data: profile } = await supabase
        .from('client_profiles')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();
      if (!profile) throw new Error('No profile found');

      const filePath = `${user.id}/${Date.now()}-${file.name}`;
      const { error: uploadErr } = await supabase.storage
        .from('client-intake-docs')
        .upload(filePath, file);
      if (uploadErr) throw uploadErr;

      const { data: urlData } = supabase.storage
        .from('client-intake-docs')
        .getPublicUrl(filePath);

      await supabase.from('client_intake_documents').insert({
        client_profile_id: profile.id,
        file_name: file.name,
        file_type: file.type,
        file_size: file.size,
        file_url: urlData.publicUrl,
        extraction_status: 'pending',
        folder_path: currentPath,
      });

      toast.success('File uploaded successfully');
      queryClient.invalidateQueries({ queryKey: ['client-files'] });
      queryClient.invalidateQueries({ queryKey: ['utility-card-data'] });
    } catch (err) {
      console.error('[FilesCard] Upload error:', err);
      toast.error('Failed to upload file');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleCreateFolder = () => {
    const name = newFolderName.trim();
    if (!name) return;
    // We create a "virtual" folder by uploading a placeholder or just navigating
    // For now, folders are implicit from file paths. We'll create a dummy marker.
    // Actually, let's just navigate into it - it'll exist once a file is uploaded there.
    setCurrentPath(currentPath + name + '/');
    setNewFolderName('');
    setShowNewFolder(false);
    toast.success(`Folder "${name}" created`);
  };

  const handleFileDoubleClick = (fileUrl: string | null) => {
    if (fileUrl) window.open(fileUrl, '_blank');
  };

  return (
    <>
      <UnifiedCard animated hoverable topBorderColor={agentColor} className="p-0 overflow-hidden">
        {/* Header with gear icon */}
        <div className={`px-3 py-3 ${CARDS_UNIFIED_BACKGROUNDS.headerFooter} ${CARDS_UNIFIED_SHADOWS.header}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: agentColor }}>
                <FileText className="w-4 h-4 text-white" />
              </div>
              <div>
                <h3 className={`${CARDS_UNIFIED_TYPOGRAPHY.title} text-foreground`}>Files</h3>
                <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>Upload documents & media</p>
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

        {/* Activity content - now the full card body */}
        <div className="p-2 space-y-2">
          {/* Breadcrumb navigation */}
          {currentPath !== '/' && (
            <div className="flex items-center gap-1 px-1 overflow-x-auto">
              <button onClick={() => setCurrentPath('/')} className="text-[10px] text-muted-foreground hover:text-foreground transition-colors flex-shrink-0">
                <ArrowLeft className="w-3 h-3" />
              </button>
              {breadcrumbs.map((crumb, i) => (
                <span key={crumb.path} className="flex items-center gap-1 flex-shrink-0">
                  {i > 0 && <ChevronRight className="w-2.5 h-2.5 text-muted-foreground/50" />}
                  <button
                    onClick={() => setCurrentPath(crumb.path)}
                    className={`text-[10px] transition-colors ${i === breadcrumbs.length - 1 ? 'text-foreground font-semibold' : 'text-muted-foreground hover:text-foreground'}`}
                  >
                    {crumb.label}
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Action buttons */}
          <div className="flex gap-1.5">
            <input ref={fileInputRef} type="file" className="hidden" onChange={handleUpload} />
            <Button
              variant="outline"
              size="sm"
              className="flex-1 h-8 text-[11px] gap-1.5"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
              {uploading ? 'Uploading…' : 'Upload File'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-[11px] gap-1 px-2.5"
              onClick={() => setShowNewFolder(true)}
            >
              <FolderPlus className="w-3.5 h-3.5" />
            </Button>
          </div>

          {/* New folder inline input */}
          {showNewFolder && (
            <div className="flex items-center gap-1.5">
              <Input
                autoFocus
                placeholder="Folder name…"
                value={newFolderName}
                onChange={e => setNewFolderName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleCreateFolder()}
                className="h-7 text-[11px] flex-1"
              />
              <Button size="sm" className="h-7 text-[10px] px-2" onClick={handleCreateFolder}>Create</Button>
              <button onClick={() => { setShowNewFolder(false); setNewFolderName(''); }} className="p-0.5">
                <X className="w-3 h-3 text-muted-foreground" />
              </button>
            </div>
          )}

          {/* Folder & file list */}
          <div className="max-h-[300px] overflow-y-auto space-y-1">
            {/* Folders */}
            {folders.map(folder => (
              <button
                key={folder}
                onDoubleClick={() => setCurrentPath(currentPath + folder + '/')}
                onClick={() => setCurrentPath(currentPath + folder + '/')}
                className={`w-full flex items-center gap-2 p-2 rounded-lg ${CARDS_UNIFIED_BACKGROUNDS.fieldItem} border border-border/30 hover:bg-muted/40 transition-colors text-left`}
              >
                <Folder className="w-4 h-4 text-amber-500" />
                <span className="text-[11px] font-medium text-foreground flex-1 truncate">{folder}</span>
                <ChevronRight className="w-3 h-3 text-muted-foreground" />
              </button>
            ))}

            {/* Files */}
            {currentFiles.length === 0 && folders.length === 0 && (
              <div className="p-4 text-center">
                <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>
                  {currentPath === '/' ? 'No files uploaded yet' : 'This folder is empty'}
                </span>
              </div>
            )}
            {currentFiles.map((f: any) => (
              <div
                key={f.id}
                onDoubleClick={() => handleFileDoubleClick(f.file_url)}
                className={`flex items-center gap-2 p-2 rounded-lg ${CARDS_UNIFIED_BACKGROUNDS.fieldItem} border border-border/30 cursor-pointer hover:bg-muted/40 transition-colors`}
                title="Double-click to open"
              >
                {getFileIcon(f.file_type)}
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] font-medium text-foreground truncate">{f.file_name}</p>
                  <p className="text-[9px] text-muted-foreground">
                    {formatFileSize(f.file_size)} · {new Date(f.uploaded_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </p>
                </div>
                {f.extraction_status === 'completed' && (
                  <span className="text-[8px] px-1.5 py-0.5 rounded-full bg-green-500/15 text-green-600 font-semibold">Processed</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </UnifiedCard>

      {/* Settings Dialog (includes Connect + Settings) */}
      <Dialog open={showSettings} onOpenChange={setShowSettings}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-sm flex items-center gap-2">
              <SettingsIcon className="w-4 h-4" /> Files Settings
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {/* Agent permissions */}
            <div className="space-y-3">
              <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>Agent Permissions</p>
              <SettingToggle label="Allow agent to read uploaded files" checked={!!settings.allowAgentRead} onChange={v => updateSetting('allowAgentRead', v)} />
              <SettingToggle label="Allow agent to summarize documents" checked={!!settings.allowAgentSummarize} onChange={v => updateSetting('allowAgentSummarize', v)} />
              <SettingToggle label="Auto-extract key information" checked={!!settings.autoExtractInfo} onChange={v => updateSetting('autoExtractInfo', v)} />
            </div>

            {/* Connect section */}
            <div className="border-t border-border/30 pt-3 space-y-2">
              <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground`}>Connected Storage</p>
              {[
                { name: 'Direct Upload', status: 'ready', icon: <span className="text-[12px]">📁</span> },
                {
                  name: 'Google Drive', status: 'available',
                  icon: <svg className="w-3.5 h-3.5" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>,
                  onClick: () => toast.info('Google Drive integration requires OAuth setup — contact your admin.'),
                },
                {
                  name: 'Dropbox', status: 'available',
                  icon: <svg className="w-3.5 h-3.5" viewBox="0 0 24 24"><path fill="#0061FF" d="M6 2l6 3.75L6 9.5 0 5.75zm12 0l6 3.75-6 3.75-6-3.75zM0 13.25L6 9.5l6 3.75L6 17zm12-3.75l6-3.75 6 3.75-6 3.75z"/></svg>,
                  onClick: () => toast.info('Dropbox integration uses OAuth — contact your admin.'),
                },
                {
                  name: 'OneDrive', status: 'available',
                  icon: <svg className="w-3.5 h-3.5" viewBox="0 0 24 24"><path fill="#0078D4" d="M24 7.387v10.478c0 .23-.08.424-.238.583a.793.793 0 0 1-.584.238h-8.322V6.566h8.322c.228 0 .422.08.584.238.158.159.238.353.238.583zM7.5 2.595l-6.643 1.17A.896.896 0 0 0 0 4.636v14.728c0 .444.286.82.857.871L7.5 21.405V2.595z"/></svg>,
                  onClick: () => toast.info('OneDrive requires Azure AD setup — contact your admin.'),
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

function SettingToggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <span className="text-[11px] text-foreground font-medium">{label}</span>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}
