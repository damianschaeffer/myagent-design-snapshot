import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { 
  Copy, ArrowLeft, ExternalLink, MessageCircle, Bot, Sparkles, 
  Phone, HelpCircle, Mail, FileText, Download, Send, X,
  Globe, ShoppingBag, Layout, Code2, ChevronDown, ChevronUp,
  User, Image as ImageIcon, Wand2, Settings
} from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Slider } from '@/components/ui/slider';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import PlatformWizard from '@/components/admin/PlatformWizard';

// Icon options - avatar and custom logo are handled separately
const ICON_OPTIONS = [
  { value: 'avatar', icon: User, label: 'Agent Avatar' },
  { value: 'custom', icon: ImageIcon, label: 'Custom Logo' },
  { value: 'message', icon: MessageCircle, label: 'Message' },
  { value: 'bot', icon: Bot, label: 'Bot' },
  { value: 'sparkles', icon: Sparkles, label: 'Sparkles' },
  { value: 'phone', icon: Phone, label: 'Phone' },
  { value: 'help', icon: HelpCircle, label: 'Help' },
];

const AgentEmbed = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  
  // Widget customization state
  const [position, setPosition] = useState<'bottom-right' | 'bottom-left'>('bottom-right');
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [size, setSize] = useState<'small' | 'medium' | 'large'>('medium');
  const [buttonIcon, setButtonIcon] = useState('avatar'); // Default to avatar
  const [customLogoUrl, setCustomLogoUrl] = useState('');
  const [borderRadius, setBorderRadius] = useState(16);
  const [greeting, setGreeting] = useState('');
  
  // Preview state
  const [previewOpen, setPreviewOpen] = useState(false);
  
  // Email generator state
  const [showEmailGenerator, setShowEmailGenerator] = useState(false);
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  
  // Collapsible sections
  const [advancedOpen, setAdvancedOpen] = useState(false);
  
  // View mode: 'wizard' for guided flow, 'advanced' for all options
  const [viewMode, setViewMode] = useState<'wizard' | 'advanced'>('wizard');

  const { data: agent, isLoading } = useQuery({
    queryKey: ['agent', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('agents')
        .select('*')
        .eq('id', id)
        .single();
      
      if (error) throw error;
      return data;
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  const baseUrl = window.location.origin;
  const chatUrl = `${baseUrl}/chat/${id}`;
  const embedTestUrl = `${chatUrl}?embed=true`;
  const posStyle = position === 'bottom-right' ? 'right: 20px;' : 'left: 20px;';
  const buttonSize = size === 'small' ? '50' : size === 'medium' ? '60' : '70';
  const iconSize = size === 'small' ? '20' : size === 'medium' ? '24' : '28';
  const primaryColor = agent?.primary_color || '#8B5CF6';
  const agentName = agent?.name || 'AI Agent';
  const agentGreeting = greeting || `Hi! I'm ${agentName}. How can I help you today?`;

  // Get avatar URL for embed
  const agentAvatarUrl = agent?.avatar_url || '';
  
  // Get button content based on selection
  const getButtonContent = (iconValue: string) => {
    if (iconValue === 'avatar' && agentAvatarUrl) {
      return `<img src="${agentAvatarUrl}" alt="${agentName}" style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover;" />`;
    }
    if (iconValue === 'custom' && customLogoUrl) {
      return `<img src="${customLogoUrl}" alt="Logo" style="width: 70%; height: 70%; object-fit: contain;" />`;
    }
    // Fallback to SVG icons
    switch (iconValue) {
      case 'bot':
        return `<svg xmlns="http://www.w3.org/2000/svg" width="${iconSize}" height="${iconSize}" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/></svg>`;
      case 'sparkles':
        return `<svg xmlns="http://www.w3.org/2000/svg" width="${iconSize}" height="${iconSize}" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/><path d="M5 3v4"/><path d="M19 17v4"/><path d="M3 5h4"/><path d="M17 19h4"/></svg>`;
      case 'phone':
        return `<svg xmlns="http://www.w3.org/2000/svg" width="${iconSize}" height="${iconSize}" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`;
      case 'help':
        return `<svg xmlns="http://www.w3.org/2000/svg" width="${iconSize}" height="${iconSize}" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/></svg>`;
      case 'avatar':
        // Fallback if no avatar - show first letter
        return `<span style="color: white; font-size: ${parseInt(iconSize) * 1.2}px; font-weight: bold;">${agentName[0]}</span>`;
      default:
        return `<svg xmlns="http://www.w3.org/2000/svg" width="${iconSize}" height="${iconSize}" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>`;
    }
  };

  // Get button styles based on icon type
  const getButtonStyles = () => {
    const baseStyles = `width: ${buttonSize}px; height: ${buttonSize}px; border-radius: 50%; background: ${primaryColor}; border: none; cursor: pointer; box-shadow: 0 4px 12px rgba(0,0,0,0.3); transition: transform 0.2s; display: flex; align-items: center; justify-content: center; overflow: hidden; padding: 0;`;
    return baseStyles;
  };

  const embedCode = `<!-- ${agentName} Chat Widget -->
<div id="ai-agent-widget"></div>
<script>
  (function() {
    var widget = document.createElement('div');
    widget.style.cssText = 'position: fixed; ${posStyle} bottom: 20px; z-index: 9999;';

    var button = document.createElement('button');
    button.style.cssText = '${getButtonStyles()}';
    button.innerHTML = '${getButtonContent(buttonIcon)}';
    button.onmouseover = function() { button.style.transform = 'scale(1.1)'; };
    button.onmouseout = function() { button.style.transform = 'scale(1)'; };

    var modal = document.createElement('div');
    modal.style.cssText = 'display: none; position: fixed; ${posStyle} bottom: ${parseInt(buttonSize) + 30}px; width: 400px; height: 600px; border-radius: ${borderRadius}px; overflow: hidden; box-shadow: 0 8px 32px rgba(0,0,0,0.4); z-index: 9999;';

    var iframe = document.createElement('iframe');
    iframe.src = '${chatUrl}';
    iframe.style.cssText = 'width: 100%; height: 100%; border: none;';

    modal.appendChild(iframe);
    widget.appendChild(button);
    widget.appendChild(modal);
    document.body.appendChild(widget);

    button.onclick = function() {
      modal.style.display = modal.style.display === 'none' ? 'block' : 'none';
    };
  })();
</script>`;

  const reactCode = `import { useState } from 'react';
import { ${ICON_OPTIONS.find(i => i.value === buttonIcon)?.icon.name || 'MessageCircle'} } from 'lucide-react';

export const AIAgentWidget = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed ${position === 'bottom-right' ? 'right-5' : 'left-5'} bottom-5 z-50 ${size === 'small' ? 'w-12 h-12' : size === 'medium' ? 'w-16 h-16' : 'w-20 h-20'} rounded-full shadow-xl hover:scale-110 transition-transform flex items-center justify-center"
        style={{ background: '${primaryColor}' }}
      >
        <${ICON_OPTIONS.find(i => i.value === buttonIcon)?.icon.name || 'MessageCircle'} className="text-white" size={${iconSize}} />
      </button>
      {isOpen && (
        <div 
          className="fixed ${position === 'bottom-right' ? 'right-5' : 'left-5'} bottom-24 z-50 w-96 h-[600px] overflow-hidden shadow-2xl"
          style={{ borderRadius: '${borderRadius}px' }}
        >
          <iframe src="${chatUrl}" className="w-full h-full border-0" title="${agentName}" />
        </div>
      )}
    </>
  );
};`;

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard`);
  };

  // Generate client email
  const generateClientEmail = () => {
    const email = `Subject: Your ${agentName} Chat Widget is Ready! 🎉

Hi ${clientName || '[Client Name]'},

Great news! Your AI chat widget is ready to be added to your website.

📋 QUICK INSTALLATION (5 minutes)
${'─'.repeat(40)}

The widget will appear as a chat button in the ${position === 'bottom-right' ? 'bottom-right' : 'bottom-left'} corner of your website.

OPTION 1: For WordPress Sites
1. Install the "Insert Headers and Footers" plugin (or use "WPCode")
2. Go to Settings → Insert Headers and Footers
3. Paste the code below into the "Footer" section
4. Click Save

OPTION 2: For Shopify Sites  
1. Go to Online Store → Themes → Edit Code
2. Find "theme.liquid" in the Layout folder
3. Paste the code just before </body>
4. Click Save

OPTION 3: For Other Websites
Send this to your web developer:
"Please add this code before the closing </body> tag on all pages."

${'─'.repeat(40)}
📝 YOUR EMBED CODE:
${'─'.repeat(40)}

${embedCode}

${'─'.repeat(40)}

🔗 DIRECT CHAT LINK (for testing):
${chatUrl}

Need help? Just reply to this email and we'll assist you.

Best regards,
[Your Name]`;

    return email;
  };

  // Generate guide content
  const generateGuideContent = () => {
    return `
${agentName} CHAT WIDGET
Installation Guide
${'═'.repeat(50)}

WHAT YOU'LL GET
${'─'.repeat(50)}
A professional chat widget that appears in the ${position === 'bottom-right' ? 'bottom-right' : 'bottom-left'} corner of your website, allowing visitors to chat with your AI assistant 24/7.


INSTALLATION OPTIONS
${'═'.repeat(50)}

WORDPRESS (Recommended Method)
${'─'.repeat(50)}
1. Log in to your WordPress admin panel
2. Install the free "WPCode" plugin (or "Insert Headers and Footers")
3. Go to Code Snippets → Add Snippet
4. Choose "Add Your Custom Code"
5. Set location to "Site Wide Footer"
6. Paste the embed code (see below)
7. Activate and Save


SHOPIFY
${'─'.repeat(50)}
1. From your Shopify admin, go to Online Store → Themes
2. Click Actions → Edit Code
3. In the Layout folder, click theme.liquid
4. Find </body> near the bottom
5. Paste the embed code BEFORE </body>
6. Click Save


WIX
${'─'.repeat(50)}
1. Go to Settings → Custom Code
2. Click "+ Add Custom Code"
3. Paste the embed code
4. Name it "${agentName} Widget"
5. Set placement to "Body - End"
6. Apply to "All Pages"
7. Click Apply


SQUARESPACE
${'─'.repeat(50)}
1. Go to Settings → Advanced → Code Injection
2. Scroll to "Footer" section
3. Paste the embed code
4. Click Save


EMBED CODE
${'═'.repeat(50)}

${embedCode}


TESTING
${'═'.repeat(50)}
After installation, visit your website and look for the chat button in the ${position === 'bottom-right' ? 'bottom-right' : 'bottom-left'} corner. Click it to open the chat window.

Direct test link: ${chatUrl}


SUPPORT
${'═'.repeat(50)}
If you need assistance, please contact us.

Generated on: ${new Date().toLocaleDateString()}
`;
  };

  // Download as text file
  const downloadAsText = () => {
    const content = generateGuideContent();
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${agentName.replace(/\s+/g, '-')}-Widget-Installation-Guide.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Text guide downloaded!');
  };

  // Download as Markdown
  const downloadAsMarkdown = () => {
    const content = `# ${agentName} Chat Widget Installation Guide

## What You'll Get

A professional chat widget that appears in the **${position === 'bottom-right' ? 'bottom-right' : 'bottom-left'}** corner of your website, allowing visitors to chat with your AI assistant 24/7.

---

## Installation Options

### WordPress (Recommended Method)

1. Log in to your WordPress admin panel
2. Install the free **"WPCode"** plugin (or "Insert Headers and Footers")
3. Go to **Code Snippets → Add Snippet**
4. Choose **"Add Your Custom Code"**
5. Set location to **"Site Wide Footer"**
6. Paste the embed code (see below)
7. Activate and Save

### Shopify

1. From your Shopify admin, go to **Online Store → Themes**
2. Click **Actions → Edit Code**
3. In the Layout folder, click **theme.liquid**
4. Find \`</body>\` near the bottom
5. Paste the embed code **BEFORE** \`</body>\`
6. Click **Save**

### Wix

1. Go to **Settings → Custom Code**
2. Click **"+ Add Custom Code"**
3. Paste the embed code
4. Name it **"${agentName} Widget"**
5. Set placement to **"Body - End"**
6. Apply to **"All Pages"**
7. Click **Apply**

### Squarespace

1. Go to **Settings → Advanced → Code Injection**
2. Scroll to **"Footer"** section
3. Paste the embed code
4. Click **Save**

---

## Embed Code

\`\`\`html
${embedCode}
\`\`\`

---

## Testing

After installation, visit your website and look for the chat button in the ${position === 'bottom-right' ? 'bottom-right' : 'bottom-left'} corner. Click it to open the chat window.

**Direct test link:** [${chatUrl}](${chatUrl})

---

## Support

If you need assistance, please contact us.

*Generated on: ${new Date().toLocaleDateString()}*
`;

    const blob = new Blob([content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${agentName.replace(/\s+/g, '-')}-Widget-Installation-Guide.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Markdown guide downloaded!');
  };

  // Download as PDF (using print-to-PDF approach)
  const downloadAsPDF = () => {
    const content = `
<!DOCTYPE html>
<html>
<head>
  <title>${agentName} Chat Widget - Installation Guide</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; padding: 40px; max-width: 800px; margin: 0 auto; }
    h1 { color: #1a1a1a; border-bottom: 3px solid ${primaryColor}; padding-bottom: 10px; }
    h2 { color: #333; margin-top: 30px; }
    h3 { color: #555; }
    ol { padding-left: 20px; }
    li { margin-bottom: 8px; }
    code { background: #f4f4f4; padding: 2px 6px; border-radius: 4px; font-size: 0.9em; }
    pre { background: #1a1a1a; color: #fff; padding: 20px; border-radius: 8px; overflow-x: auto; font-size: 12px; }
    .header { display: flex; align-items: center; gap: 16px; margin-bottom: 20px; }
    .avatar { width: 60px; height: 60px; border-radius: 50%; background: ${primaryColor}; display: flex; align-items: center; justify-content: center; }
    .avatar img { width: 100%; height: 100%; border-radius: 50%; object-fit: cover; }
    .section { margin: 30px 0; padding: 20px; background: #f9f9f9; border-radius: 8px; }
    .tip { background: #fff3cd; border: 1px solid #ffc107; padding: 15px; border-radius: 8px; margin: 15px 0; }
    .link { color: ${primaryColor}; }
    @media print { body { padding: 20px; } pre { white-space: pre-wrap; } }
  </style>
</head>
<body>
  <div class="header">
    <div class="avatar">
      ${agentAvatarUrl ? `<img src="${agentAvatarUrl}" alt="${agentName}" />` : `<span style="color: white; font-size: 24px; font-weight: bold;">${agentName[0]}</span>`}
    </div>
    <div>
      <h1 style="border: none; padding: 0; margin: 0;">${agentName}</h1>
      <p style="margin: 0; color: #666;">Chat Widget Installation Guide</p>
    </div>
  </div>

  <div class="section">
    <h2>What You'll Get</h2>
    <p>A professional chat widget that appears in the <strong>${position === 'bottom-right' ? 'bottom-right' : 'bottom-left'}</strong> corner of your website, allowing visitors to chat with your AI assistant 24/7.</p>
  </div>

  <h2>Installation Options</h2>

  <h3>WordPress (Recommended)</h3>
  <ol>
    <li>Log in to your WordPress admin panel</li>
    <li>Install the free <strong>"WPCode"</strong> plugin</li>
    <li>Go to <strong>Code Snippets → Add Snippet</strong></li>
    <li>Choose <strong>"Add Your Custom Code"</strong></li>
    <li>Set location to <strong>"Site Wide Footer"</strong></li>
    <li>Paste the embed code below</li>
    <li>Activate and Save</li>
  </ol>

  <h3>Shopify</h3>
  <ol>
    <li>Go to <strong>Online Store → Themes</strong></li>
    <li>Click <strong>Actions → Edit Code</strong></li>
    <li>Open <strong>theme.liquid</strong> in Layout folder</li>
    <li>Paste code before <code>&lt;/body&gt;</code></li>
    <li>Save</li>
  </ol>

  <h3>Wix</h3>
  <ol>
    <li>Go to <strong>Settings → Custom Code</strong></li>
    <li>Add new code, set to "Body - End"</li>
    <li>Apply to "All Pages"</li>
  </ol>

  <h3>Squarespace</h3>
  <ol>
    <li>Go to <strong>Settings → Advanced → Code Injection</strong></li>
    <li>Paste in "Footer" section</li>
    <li>Save</li>
  </ol>

  <h2>Embed Code</h2>
  <pre>${embedCode.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</pre>

  <div class="section">
    <h2>Testing</h2>
    <p>After installation, look for the chat button in the ${position === 'bottom-right' ? 'bottom-right' : 'bottom-left'} corner of your website.</p>
    <p><strong>Direct test link:</strong> <a href="${chatUrl}" class="link">${chatUrl}</a></p>
  </div>

  <p style="color: #888; font-size: 12px; margin-top: 40px;">Generated on ${new Date().toLocaleDateString()}</p>
</body>
</html>
`;

    // Open in new window for printing as PDF
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(content);
      printWindow.document.close();
      setTimeout(() => {
        printWindow.print();
      }, 250);
      toast.success('PDF guide opened - use Print to save as PDF');
    } else {
      toast.error('Please allow popups to download PDF');
    }
  };

  // Get preview icon component
  const PreviewIcon = ICON_OPTIONS.find(i => i.value === buttonIcon)?.icon || MessageCircle;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(`/admin/agents/${id}`)}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1">
            <h1 className="text-2xl md:text-3xl font-bold gradient-text">Embed Widget</h1>
            <p className="text-muted-foreground text-sm md:text-base">
              Add {agentName} to your website
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowEmailGenerator(!showEmailGenerator)}
            >
              <Mail className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">Email to Client</span>
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <Download className="h-4 w-4 mr-2" />
                  <span className="hidden sm:inline">Download Guide</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={downloadAsPDF}>
                  <FileText className="h-4 w-4 mr-2" />
                  PDF (Print to Save)
                </DropdownMenuItem>
                <DropdownMenuItem onClick={downloadAsMarkdown}>
                  <FileText className="h-4 w-4 mr-2" />
                  Markdown (.md)
                </DropdownMenuItem>
                <DropdownMenuItem onClick={downloadAsText}>
                  <FileText className="h-4 w-4 mr-2" />
                  Plain Text (.txt)
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Email Generator Panel */}
        {showEmailGenerator && (
          <Card className="glass-card p-6 border-primary/30">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Send className="h-5 w-5 text-primary" />
                Generate Client Email
              </h3>
              <Button variant="ghost" size="icon" onClick={() => setShowEmailGenerator(false)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="grid md:grid-cols-2 gap-4 mb-4">
              <div className="space-y-2">
                <Label>Client Name (optional)</Label>
                <Input 
                  placeholder="John Smith" 
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Client Email (optional)</Label>
                <Input 
                  placeholder="client@example.com" 
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Button 
                onClick={() => copyToClipboard(generateClientEmail(), 'Email')}
                className="flex-1"
              >
                <Copy className="h-4 w-4 mr-2" />
                Copy Email to Clipboard
              </Button>
              {clientEmail && (
                <Button
                  variant="outline"
                  onClick={() => {
                    window.location.href = `mailto:${clientEmail}?subject=Your ${agentName} Chat Widget is Ready!&body=${encodeURIComponent(generateClientEmail())}`;
                  }}
                >
                  <Mail className="h-4 w-4 mr-2" />
                  Open in Email App
                </Button>
              )}
            </div>
          </Card>
        )}

        {/* View Mode Toggle */}
        <div className="flex items-center justify-center gap-2">
          <Button
            variant={viewMode === 'wizard' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setViewMode('wizard')}
            className="gap-2"
          >
            <Wand2 className="h-4 w-4" />
            Guided Setup
          </Button>
          <Button
            variant={viewMode === 'advanced' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setViewMode('advanced')}
            className="gap-2"
          >
            <Settings className="h-4 w-4" />
            All Options
          </Button>
        </div>

        {/* Wizard Mode */}
        {viewMode === 'wizard' && (
          <div className="space-y-6">
            <div className="text-center max-w-xl mx-auto">
              <h2 className="text-xl font-semibold mb-2">Let's get your widget installed</h2>
              <p className="text-muted-foreground text-sm">
                Answer a few quick questions and we'll give you exactly what you need.
              </p>
            </div>
            <PlatformWizard 
              agentName={agentName}
              embedCode={embedCode}
              chatUrl={chatUrl}
              onSendEmail={() => setShowEmailGenerator(true)}
            />
          </div>
        )}

        {/* Advanced Mode - Original Grid Layout */}
        {viewMode === 'advanced' && (
          <>
            {/* Main Content Grid */}
            <div className="grid lg:grid-cols-2 gap-6">
              {/* Customization Panel */}
          <Card className="glass-card p-6 space-y-6">
            <h2 className="text-xl font-semibold">Customize Widget</h2>
            
            <div className="space-y-6">
              {/* Position */}
              <div className="space-y-2">
                <Label>Position</Label>
                <RadioGroup value={position} onValueChange={(v: any) => setPosition(v)}>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="bottom-right" id="bottom-right" />
                    <Label htmlFor="bottom-right">Bottom Right</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="bottom-left" id="bottom-left" />
                    <Label htmlFor="bottom-left">Bottom Left</Label>
                  </div>
                </RadioGroup>
              </div>

              {/* Button Size */}
              <div className="space-y-2">
                <Label>Button Size</Label>
                <Select value={size} onValueChange={(v: any) => setSize(v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="small">Small</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="large">Large</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Button Icon */}
              <div className="space-y-3">
                <Label>Widget Button Style</Label>
                <div className="grid grid-cols-4 gap-2">
                  {ICON_OPTIONS.map((option) => {
                    const IconComponent = option.icon;
                    const isSelected = buttonIcon === option.value;
                    
                    // Special rendering for avatar option
                    if (option.value === 'avatar') {
                      return (
                        <button
                          key={option.value}
                          onClick={() => setButtonIcon(option.value)}
                          className={`p-2 rounded-lg border-2 transition-all flex flex-col items-center gap-1 ${
                            isSelected
                              ? 'border-primary bg-primary/10' 
                              : 'border-border hover:border-primary/50'
                          }`}
                          title="Use agent's avatar"
                        >
                          {agentAvatarUrl ? (
                            <img 
                              src={agentAvatarUrl} 
                              alt={agentName} 
                              className="w-8 h-8 rounded-full object-cover"
                            />
                          ) : (
                            <div 
                              className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm"
                              style={{ background: primaryColor }}
                            >
                              {agentName[0]}
                            </div>
                          )}
                          <span className="text-[10px] text-muted-foreground">Avatar</span>
                          {isSelected && (
                            <span className="text-[8px] text-primary font-medium">DEFAULT</span>
                          )}
                        </button>
                      );
                    }
                    
                    // Special rendering for custom logo option
                    if (option.value === 'custom') {
                      return (
                        <button
                          key={option.value}
                          onClick={() => setButtonIcon(option.value)}
                          className={`p-2 rounded-lg border-2 transition-all flex flex-col items-center gap-1 ${
                            isSelected
                              ? 'border-primary bg-primary/10' 
                              : 'border-border hover:border-primary/50'
                          }`}
                          title="Use custom logo"
                        >
                          <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                            <ImageIcon className="h-4 w-4 text-muted-foreground" />
                          </div>
                          <span className="text-[10px] text-muted-foreground">Logo</span>
                        </button>
                      );
                    }
                    
                    // Standard icon options
                    return (
                      <button
                        key={option.value}
                        onClick={() => setButtonIcon(option.value)}
                        className={`p-2 rounded-lg border-2 transition-all flex flex-col items-center gap-1 ${
                          isSelected
                            ? 'border-primary bg-primary/10' 
                            : 'border-border hover:border-primary/50'
                        }`}
                        title={option.label}
                      >
                        <div 
                          className="w-8 h-8 rounded-full flex items-center justify-center"
                          style={{ background: primaryColor }}
                        >
                          <IconComponent className="h-4 w-4 text-white" />
                        </div>
                        <span className="text-[10px] text-muted-foreground">{option.label}</span>
                      </button>
                    );
                  })}
                </div>
                
                {/* Custom Logo URL input */}
                {buttonIcon === 'custom' && (
                  <div className="space-y-2 pt-2">
                    <Label className="text-sm">Custom Logo URL</Label>
                    <Input
                      placeholder="https://example.com/logo.png"
                      value={customLogoUrl}
                      onChange={(e) => setCustomLogoUrl(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Enter the URL of your client's logo (PNG or JPG recommended)
                    </p>
                  </div>
                )}
              </div>

              {/* Advanced Options */}
              <Collapsible open={advancedOpen} onOpenChange={setAdvancedOpen}>
                <CollapsibleTrigger asChild>
                  <Button variant="ghost" className="w-full justify-between p-0 h-auto">
                    <span className="text-sm font-medium">Advanced Options</span>
                    {advancedOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="space-y-4 pt-4">
                  {/* Border Radius */}
                  <div className="space-y-2">
                    <Label>Chat Window Corner Radius: {borderRadius}px</Label>
                    <Slider
                      value={[borderRadius]}
                      onValueChange={(v) => setBorderRadius(v[0])}
                      min={0}
                      max={32}
                      step={4}
                    />
                  </div>

                  {/* Theme */}
                  <div className="space-y-2">
                    <Label>Theme</Label>
                    <Select value={theme} onValueChange={(v: any) => setTheme(v)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="light">Light</SelectItem>
                        <SelectItem value="dark">Dark</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Custom Greeting */}
                  <div className="space-y-2">
                    <Label>Custom Greeting (optional)</Label>
                    <Input
                      placeholder={`Hi! I'm ${agentName}. How can I help?`}
                      value={greeting}
                      onChange={(e) => setGreeting(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Leave blank to use the agent's default greeting
                    </p>
                  </div>
                </CollapsibleContent>
              </Collapsible>

              {/* Direct Chat Link */}
              <div className="space-y-2 pt-4 border-t">
                <Label>Direct Chat Link</Label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={chatUrl}
                    readOnly
                    className="flex-1 px-3 py-2 rounded-md bg-muted text-sm"
                  />
                  <Button
                    size="icon"
                    variant="outline"
                    onClick={() => copyToClipboard(chatUrl, 'Link')}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="outline"
                    onClick={() => window.open(embedTestUrl, '_blank')}
                    title="Test Widget (embed mode)"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </Card>

          {/* Live Preview */}
          <Card className="glass-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">Live Preview</h2>
              <span className="text-xs text-muted-foreground">Click button to test</span>
            </div>
            <div className="relative bg-gradient-to-br from-muted/50 to-muted/30 rounded-lg h-[500px] overflow-hidden border">
              {/* Mock website content */}
              <div className="absolute inset-4 flex flex-col gap-3">
                <div className="h-12 bg-muted/50 rounded-lg flex items-center px-4">
                  <div className="w-24 h-3 bg-muted rounded" />
                  <div className="flex-1" />
                  <div className="flex gap-4">
                    <div className="w-12 h-2 bg-muted rounded" />
                    <div className="w-12 h-2 bg-muted rounded" />
                    <div className="w-12 h-2 bg-muted rounded" />
                  </div>
                </div>
                <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
                  Your website content
                </div>
              </div>

              {/* Chat Window (when open) */}
              {previewOpen && (
                <div
                  className="absolute w-80 h-96 bg-background border shadow-2xl overflow-hidden animate-in slide-in-from-bottom-4 duration-200"
                  style={{
                    [position === 'bottom-right' ? 'right' : 'left']: '20px',
                    bottom: `${parseInt(buttonSize) + 30}px`,
                    borderRadius: `${borderRadius}px`,
                  }}
                >
                  {/* Chat Header */}
                  <div 
                    className="h-14 flex items-center gap-3 px-4"
                    style={{ background: primaryColor }}
                  >
                    {agent?.avatar_url ? (
                      <img src={agent.avatar_url} alt="" className="w-8 h-8 rounded-full" />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-white font-bold">
                        {agentName[0]}
                      </div>
                    )}
                    <div className="text-white">
                      <div className="font-semibold text-sm">{agentName}</div>
                      <div className="text-xs opacity-80">Online</div>
                    </div>
                    <button 
                      className="ml-auto text-white/80 hover:text-white"
                      onClick={() => setPreviewOpen(false)}
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                  {/* Chat Body */}
                  <div className="p-4 h-[calc(100%-3.5rem-3rem)] overflow-y-auto">
                    <div className="bg-muted rounded-lg p-3 max-w-[85%]">
                      <p className="text-sm">{agentGreeting}</p>
                    </div>
                  </div>
                  {/* Chat Input */}
                  <div className="absolute bottom-0 left-0 right-0 h-12 border-t bg-background flex items-center px-3 gap-2">
                    <input 
                      className="flex-1 bg-muted rounded-full px-4 py-2 text-sm" 
                      placeholder="Type a message..."
                      disabled
                    />
                    <button 
                      className="w-8 h-8 rounded-full flex items-center justify-center"
                      style={{ background: primaryColor }}
                    >
                      <Send className="h-4 w-4 text-white" />
                    </button>
                  </div>
                </div>
              )}

              {/* Widget Button */}
              <button
                onClick={() => setPreviewOpen(!previewOpen)}
                className="absolute rounded-full shadow-xl hover:scale-110 transition-transform flex items-center justify-center overflow-hidden"
                style={{
                  width: `${buttonSize}px`,
                  height: `${buttonSize}px`,
                  background: buttonIcon === 'avatar' && agentAvatarUrl ? 'transparent' : primaryColor,
                  [position === 'bottom-right' ? 'right' : 'left']: '20px',
                  bottom: '20px',
                }}
              >
                {previewOpen ? (
                  <div 
                    className="w-full h-full flex items-center justify-center rounded-full"
                    style={{ background: primaryColor }}
                  >
                    <X className="text-white" size={parseInt(iconSize)} />
                  </div>
                ) : buttonIcon === 'avatar' ? (
                  agentAvatarUrl ? (
                    <img 
                      src={agentAvatarUrl} 
                      alt={agentName}
                      className="w-full h-full object-cover rounded-full"
                    />
                  ) : (
                    <div 
                      className="w-full h-full rounded-full flex items-center justify-center"
                      style={{ background: primaryColor }}
                    >
                      <span className="text-white font-bold" style={{ fontSize: `${parseInt(iconSize) * 1.2}px` }}>
                        {agentName[0]}
                      </span>
                    </div>
                  )
                ) : buttonIcon === 'custom' && customLogoUrl ? (
                  <div 
                    className="w-full h-full rounded-full flex items-center justify-center"
                    style={{ background: primaryColor }}
                  >
                    <img 
                      src={customLogoUrl} 
                      alt="Logo"
                      className="w-[70%] h-[70%] object-contain"
                    />
                  </div>
                ) : (
                  <PreviewIcon className="text-white" size={parseInt(iconSize)} />
                )}
              </button>
            </div>
          </Card>
        </div>

        {/* Platform-Specific Instructions */}
        <Card className="glass-card p-6">
          <Tabs defaultValue="wordpress">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
              <h2 className="text-xl font-semibold">Installation Instructions</h2>
              <TabsList className="grid grid-cols-5 w-full md:w-auto">
                <TabsTrigger value="wordpress" className="flex items-center gap-1">
                  <Globe className="h-4 w-4" />
                  <span className="hidden sm:inline">WordPress</span>
                </TabsTrigger>
                <TabsTrigger value="shopify" className="flex items-center gap-1">
                  <ShoppingBag className="h-4 w-4" />
                  <span className="hidden sm:inline">Shopify</span>
                </TabsTrigger>
                <TabsTrigger value="wix" className="flex items-center gap-1">
                  <Layout className="h-4 w-4" />
                  <span className="hidden sm:inline">Wix</span>
                </TabsTrigger>
                <TabsTrigger value="squarespace" className="flex items-center gap-1">
                  <Layout className="h-4 w-4" />
                  <span className="hidden sm:inline">Squarespace</span>
                </TabsTrigger>
                <TabsTrigger value="html" className="flex items-center gap-1">
                  <Code2 className="h-4 w-4" />
                  <span className="hidden sm:inline">HTML</span>
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="wordpress" className="space-y-4">
              <div className="bg-muted/30 rounded-lg p-4">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <Globe className="h-5 w-5 text-blue-500" />
                  WordPress Installation
                </h3>
                <ol className="list-decimal list-inside space-y-2 text-sm">
                  <li>Log in to your WordPress admin dashboard</li>
                  <li>Go to <strong>Plugins → Add New</strong></li>
                  <li>Search for <strong>"WPCode"</strong> (or "Insert Headers and Footers")</li>
                  <li>Install and activate the plugin</li>
                  <li>Go to <strong>Code Snippets → Add Snippet</strong></li>
                  <li>Choose <strong>"Add Your Custom Code (New Snippet)"</strong></li>
                  <li>Select <strong>HTML Snippet</strong> as the code type</li>
                  <li>Paste the embed code below</li>
                  <li>Set insertion location to <strong>"Site Wide Footer"</strong></li>
                  <li>Toggle <strong>"Active"</strong> and click <strong>Save</strong></li>
                </ol>
              </div>
            </TabsContent>

            <TabsContent value="shopify" className="space-y-4">
              <div className="bg-muted/30 rounded-lg p-4">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <ShoppingBag className="h-5 w-5 text-green-500" />
                  Shopify Installation
                </h3>
                <ol className="list-decimal list-inside space-y-2 text-sm">
                  <li>From your Shopify admin, go to <strong>Online Store → Themes</strong></li>
                  <li>Click the <strong>three dots (...)</strong> on your active theme</li>
                  <li>Select <strong>"Edit code"</strong></li>
                  <li>In the <strong>Layout</strong> folder, click on <strong>theme.liquid</strong></li>
                  <li>Scroll to find the <code className="bg-muted px-1 rounded">&lt;/body&gt;</code> tag</li>
                  <li>Paste the embed code <strong>just before</strong> <code className="bg-muted px-1 rounded">&lt;/body&gt;</code></li>
                  <li>Click <strong>Save</strong></li>
                </ol>
                <div className="mt-3 p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg text-sm">
                  <strong>⚠️ Tip:</strong> Make a backup of your theme before editing code. Use Ctrl+F (Cmd+F on Mac) to quickly find &lt;/body&gt;.
                </div>
              </div>
            </TabsContent>

            <TabsContent value="wix" className="space-y-4">
              <div className="bg-muted/30 rounded-lg p-4">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <Layout className="h-5 w-5 text-purple-500" />
                  Wix Installation
                </h3>
                <ol className="list-decimal list-inside space-y-2 text-sm">
                  <li>Go to your Wix dashboard</li>
                  <li>Click <strong>Settings</strong> in the left menu</li>
                  <li>Scroll down and click <strong>Custom Code</strong></li>
                  <li>Click <strong>"+ Add Custom Code"</strong></li>
                  <li>Paste the embed code in the code box</li>
                  <li>Name it <strong>"{agentName} Chat Widget"</strong></li>
                  <li>Under "Add Code to Pages", select <strong>"All pages"</strong></li>
                  <li>Under "Place Code in", select <strong>"Body - end"</strong></li>
                  <li>Click <strong>Apply</strong></li>
                </ol>
              </div>
            </TabsContent>

            <TabsContent value="squarespace" className="space-y-4">
              <div className="bg-muted/30 rounded-lg p-4">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <Layout className="h-5 w-5 text-gray-500" />
                  Squarespace Installation
                </h3>
                <ol className="list-decimal list-inside space-y-2 text-sm">
                  <li>Log in to your Squarespace account</li>
                  <li>Go to <strong>Settings → Advanced → Code Injection</strong></li>
                  <li>Scroll to the <strong>"Footer"</strong> section</li>
                  <li>Paste the embed code</li>
                  <li>Click <strong>Save</strong></li>
                </ol>
                <div className="mt-3 p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg text-sm">
                  <strong>ℹ️ Note:</strong> Code Injection requires a Squarespace Business plan or higher.
                </div>
              </div>
            </TabsContent>

            <TabsContent value="html" className="space-y-4">
              <div className="bg-muted/30 rounded-lg p-4">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <Code2 className="h-5 w-5 text-orange-500" />
                  Custom HTML / Other Platforms
                </h3>
                <ol className="list-decimal list-inside space-y-2 text-sm">
                  <li>Open your website's HTML file(s)</li>
                  <li>Find the closing <code className="bg-muted px-1 rounded">&lt;/body&gt;</code> tag</li>
                  <li>Paste the embed code <strong>just before</strong> it</li>
                  <li>Save and upload the file</li>
                </ol>
                <div className="mt-3 p-3 bg-muted rounded-lg text-sm">
                  <strong>For React apps:</strong> Use the React Component tab below for a native implementation.
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </Card>

        {/* Embed Code */}
        <Card className="glass-card p-6">
          <Tabs defaultValue="html">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="html">HTML/JavaScript</TabsTrigger>
              <TabsTrigger value="react">React Component</TabsTrigger>
            </TabsList>

            <TabsContent value="html" className="space-y-4">
              <div className="flex items-center justify-between pt-4">
                <h3 className="text-lg font-semibold">Embed Code</h3>
                <Button
                  onClick={() => copyToClipboard(embedCode, 'Embed code')}
                  variant="outline"
                  size="sm"
                >
                  <Copy className="h-4 w-4 mr-2" />
                  Copy Code
                </Button>
              </div>
              <pre className="bg-muted/50 p-4 rounded-lg overflow-x-auto text-sm max-h-64 overflow-y-auto">
                <code>{embedCode}</code>
              </pre>
            </TabsContent>

            <TabsContent value="react" className="space-y-4">
              <div className="flex items-center justify-between pt-4">
                <h3 className="text-lg font-semibold">React Component</h3>
                <Button
                  onClick={() => copyToClipboard(reactCode, 'React code')}
                  variant="outline"
                  size="sm"
                >
                  <Copy className="h-4 w-4 mr-2" />
                  Copy Code
                </Button>
              </div>
              <pre className="bg-muted/50 p-4 rounded-lg overflow-x-auto text-sm max-h-64 overflow-y-auto">
                <code>{reactCode}</code>
              </pre>
              <div className="space-y-2 text-sm text-muted-foreground">
                <p className="font-medium">Usage:</p>
                <ol className="list-decimal list-inside space-y-1 ml-2">
                  <li>Create <code className="bg-muted px-1 rounded">components/AIAgentWidget.tsx</code></li>
                  <li>Paste the code above</li>
                  <li>Import and add <code className="bg-muted px-1 rounded">&lt;AIAgentWidget /&gt;</code> to your app layout</li>
                </ol>
              </div>
            </TabsContent>
          </Tabs>
        </Card>
          </>
        )}
      </div>
    </div>
  );
};

export default AgentEmbed;
