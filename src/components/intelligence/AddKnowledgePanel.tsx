import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, Link2, Mic, PenTool, Loader2, X, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useAddKnowledge } from '@/hooks/useAddKnowledge';

interface AddKnowledgePanelProps {
  agentId: string | undefined;
  onKnowledgeAdded?: () => void;
}

export function AddKnowledgePanel({ agentId, onKnowledgeAdded }: AddKnowledgePanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [urlDialogOpen, setUrlDialogOpen] = useState(false);
  const [manualDialogOpen, setManualDialogOpen] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [manualTitle, setManualTitle] = useState('');
  const [manualContent, setManualContent] = useState('');

  const {
    uploadDocument,
    addUrl,
    addManualEntry,
    isUploadingDocument,
    isAddingUrl,
    isAddingManualEntry,
  } = useAddKnowledge(agentId);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      uploadDocument(file, {
        onSuccess: () => {
          if (fileInputRef.current) fileInputRef.current.value = '';
          onKnowledgeAdded?.();
        },
      });
    }
  };

  const handleAddUrl = () => {
    if (urlInput.trim()) {
      addUrl(urlInput.trim(), {
        onSuccess: () => {
          setUrlInput('');
          setUrlDialogOpen(false);
          onKnowledgeAdded?.();
        },
      });
    }
  };

  const handleAddManual = () => {
    if (manualTitle.trim() && manualContent.trim()) {
      addManualEntry(
        { title: manualTitle.trim(), content: manualContent.trim() },
        {
          onSuccess: () => {
            setManualTitle('');
            setManualContent('');
            setManualDialogOpen(false);
            onKnowledgeAdded?.();
          },
        }
      );
    }
  };

  const actionButtons = [
    {
      icon: Upload,
      label: 'Upload File',
      color: 'hsl(262, 83%, 58%)',
      onClick: () => fileInputRef.current?.click(),
      isLoading: isUploadingDocument,
    },
    {
      icon: Link2,
      label: 'Add URL',
      color: 'hsl(200, 98%, 45%)',
      onClick: () => setUrlDialogOpen(true),
      isLoading: isAddingUrl,
    },
    {
      icon: Mic,
      label: 'Voice Note',
      color: 'hsl(340, 82%, 52%)',
      onClick: () => {
        // TODO: Implement voice recording
        alert('Voice note recording coming soon!');
      },
      isLoading: false,
      disabled: true,
    },
    {
      icon: PenTool,
      label: 'Type',
      color: 'hsl(38, 92%, 50%)',
      onClick: () => setManualDialogOpen(true),
      isLoading: isAddingManualEntry,
    },
  ];

  return (
    <motion.div
      className="glass-card rounded-xl p-4"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5 }}
    >
      <div className="flex items-center gap-2 mb-4">
        <Plus className="w-5 h-5 text-primary" />
        <h3 className="font-semibold">Add Knowledge</h3>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {actionButtons.map((action, index) => (
          <motion.button
            key={action.label}
            className="flex flex-col items-center gap-2 p-4 rounded-lg border border-transparent hover:border-muted transition-all group disabled:opacity-50 disabled:cursor-not-allowed"
            style={{
              backgroundColor: `${action.color}10`,
            }}
            onClick={action.onClick}
            disabled={action.isLoading || action.disabled}
            whileHover={{ scale: action.disabled ? 1 : 1.02 }}
            whileTap={{ scale: action.disabled ? 1 : 0.98 }}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 + index * 0.1 }}
          >
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center transition-transform group-hover:scale-110"
              style={{ backgroundColor: `${action.color}20` }}
            >
              {action.isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" style={{ color: action.color }} />
              ) : (
                <action.icon className="w-5 h-5" style={{ color: action.color }} />
              )}
            </div>
            <span className="text-xs font-medium">{action.label}</span>
          </motion.button>
        ))}
      </div>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        accept=".pdf,.doc,.docx,.txt,.md,.csv,.json"
        onChange={handleFileSelect}
      />

      {/* URL Dialog */}
      <Dialog open={urlDialogOpen} onOpenChange={setUrlDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add URL to Knowledge Base</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <Input
              placeholder="https://example.com/page"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddUrl()}
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setUrlDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleAddUrl} disabled={!urlInput.trim() || isAddingUrl}>
                {isAddingUrl ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                Add URL
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Manual Entry Dialog */}
      <Dialog open={manualDialogOpen} onOpenChange={setManualDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add Knowledge Manually</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <Input
              placeholder="Title (e.g., 'Pricing for Premium Package')"
              value={manualTitle}
              onChange={(e) => setManualTitle(e.target.value)}
            />
            <Textarea
              placeholder="Enter the knowledge content..."
              value={manualContent}
              onChange={(e) => setManualContent(e.target.value)}
              rows={6}
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setManualDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleAddManual}
                disabled={!manualTitle.trim() || !manualContent.trim() || isAddingManualEntry}
              >
                {isAddingManualEntry ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                Add Entry
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
