import { useState, useRef } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { 
  Bot, 
  Palette, 
  Brain, 
  Target, 
  BookOpen, 
  ClipboardList, 
  ExternalLink, 
  Download, 
  Mail,
  Copy, 
  Check,
  Mic,
  MessageSquare,
  BarChart3,
  HelpCircle,
  PhoneCall,
  Sparkles
} from "lucide-react";
import { WelcomePackageData } from "@/types/clientOnboarding";
import { useToast } from "@/hooks/use-toast";

interface ClientWelcomePackageProps {
  data: WelcomePackageData;
  embedCode?: string;
  onGenerateEmail?: () => void;
  onDownloadPDF?: () => void;
}

const ClientWelcomePackage = ({ 
  data, 
  embedCode,
  onGenerateEmail,
  onDownloadPDF 
}: ClientWelcomePackageProps) => {
  const { toast } = useToast();
  const [copiedSection, setCopiedSection] = useState<string | null>(null);
  const printRef = useRef<HTMLDivElement>(null);

  const handleCopy = async (text: string, section: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedSection(section);
    setTimeout(() => setCopiedSection(null), 2000);
    toast({ title: "Copied!", description: `${section} copied to clipboard` });
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6" ref={printRef}>
      {/* Header with Client Name & Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent rounded-xl border">
        <div>
          <h1 className="text-2xl font-bold">Welcome to My Agent AI!</h1>
          <p className="text-muted-foreground mt-1">
            Hi {data.client_name}, here's everything about your new AI assistant
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handlePrint}>
            <Download className="h-4 w-4 mr-2" />
            Save PDF
          </Button>
          {onGenerateEmail && (
            <Button variant="outline" size="sm" onClick={onGenerateEmail}>
              <Mail className="h-4 w-4 mr-2" />
              Email This
            </Button>
          )}
        </div>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid grid-cols-4 w-full max-w-md">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="setup">How It Works</TabsTrigger>
          <TabsTrigger value="install">Install</TabsTrigger>
          <TabsTrigger value="support">Support</TabsTrigger>
        </TabsList>

        {/* OVERVIEW TAB */}
        <TabsContent value="overview" className="space-y-6">
          {/* Agent Profile Card */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16 border-2" style={{ borderColor: data.primary_color }}>
                  <AvatarImage src={data.agent_avatar_url} />
                  <AvatarFallback style={{ backgroundColor: data.primary_color }}>
                    {data.agent_name.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Bot className="h-5 w-5" style={{ color: data.primary_color }} />
                    {data.agent_name}
                  </CardTitle>
                  <CardDescription className="text-base">{data.agent_role}</CardDescription>
                  <Badge variant="secondary" className="mt-1">
                    <Sparkles className="h-3 w-3 mr-1" />
                    Active & Ready
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {data.agent_description && (
                <p className="text-muted-foreground">{data.agent_description}</p>
              )}
            </CardContent>
          </Card>

          {/* Quick Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="p-4 text-center">
              <Palette className="h-6 w-6 mx-auto mb-2" style={{ color: data.primary_color }} />
              <p className="font-medium text-sm">Brand Colors</p>
              <div className="flex justify-center gap-1 mt-2">
                <div 
                  className="w-6 h-6 rounded-full border" 
                  style={{ backgroundColor: data.primary_color }}
                  title="Primary"
                />
                {data.secondary_color && (
                  <div 
                    className="w-6 h-6 rounded-full border" 
                    style={{ backgroundColor: data.secondary_color }}
                    title="Secondary"
                  />
                )}
              </div>
            </Card>
            
            <Card className="p-4 text-center">
              <Mic className="h-6 w-6 mx-auto mb-2 text-primary" />
              <p className="font-medium text-sm">Voice</p>
              <p className="text-xs text-muted-foreground mt-1">{data.voice_name || 'Default'}</p>
            </Card>
            
            <Card className="p-4 text-center">
              <BookOpen className="h-6 w-6 mx-auto mb-2 text-primary" />
              <p className="font-medium text-sm">Knowledge</p>
              <p className="text-xs text-muted-foreground mt-1">{data.knowledge_sources.length} sources</p>
            </Card>
            
            <Card className="p-4 text-center">
              <ClipboardList className="h-6 w-6 mx-auto mb-2 text-primary" />
              <p className="font-medium text-sm">Captures</p>
              <p className="text-xs text-muted-foreground mt-1">{data.context_fields.length} fields</p>
            </Card>
          </div>

          {/* Goals */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Target className="h-5 w-5 text-primary" />
                Your Agent's Mission
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-lg font-medium">{data.primary_goal}</p>
              {data.success_metrics && data.success_metrics.length > 0 && (
                <div className="mt-4">
                  <p className="text-sm font-medium text-muted-foreground mb-2">Success Metrics:</p>
                  <div className="flex flex-wrap gap-2">
                    {data.success_metrics.map((metric, idx) => (
                      <Badge key={idx} variant="outline">{metric}</Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* What It Captures */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <ClipboardList className="h-5 w-5 text-primary" />
                Information Your Agent Captures
              </CardTitle>
              <CardDescription>
                During conversations, your agent will intelligently gather this information
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3">
                {data.context_fields.map((field, idx) => (
                  <div key={idx} className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-medium text-sm">
                      {idx + 1}
                    </div>
                    <div>
                      <p className="font-medium">{field.label}</p>
                      <p className="text-sm text-muted-foreground">{field.purpose}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Knowledge Base */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Brain className="h-5 w-5 text-primary" />
                Knowledge Base
              </CardTitle>
              <CardDescription>
                Your agent has been trained on these sources
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-2">
                {data.knowledge_sources.map((source, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <Badge variant="secondary" className="capitalize">{source.type}</Badge>
                      <span className="font-medium">{source.title}</span>
                    </div>
                    {source.category && (
                      <Badge variant="outline" className="capitalize">{source.category}</Badge>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* HOW IT WORKS TAB */}
        <TabsContent value="setup" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>How Your AI Agent Works</CardTitle>
              <CardDescription>
                Understanding the magic behind the scenes
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="greeting">
                  <AccordionTrigger>
                    <div className="flex items-center gap-2">
                      <MessageSquare className="h-4 w-4 text-primary" />
                      Greeting & First Impression
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">
                    <p className="mb-2">When someone starts a conversation, your agent greets them with:</p>
                    <div className="p-3 bg-muted rounded-lg italic">
                      "{data.greeting_message || `Hi! I'm ${data.agent_name}, your ${data.agent_role}. How can I help you today?`}"
                    </div>
                  </AccordionContent>
                </AccordionItem>
                
                <AccordionItem value="personality">
                  <AccordionTrigger>
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-primary" />
                      Personality & Communication Style
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">
                    <p>{data.personality_summary || `${data.agent_name} is designed to be helpful, knowledgeable, and aligned with your brand voice. They'll answer questions professionally while maintaining a conversational tone.`}</p>
                  </AccordionContent>
                </AccordionItem>
                
                <AccordionItem value="capture">
                  <AccordionTrigger>
                    <div className="flex items-center gap-2">
                      <ClipboardList className="h-4 w-4 text-primary" />
                      Information Capture
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">
                    <p className="mb-2">Throughout the conversation, your agent naturally collects:</p>
                    <ul className="list-disc list-inside space-y-1">
                      {data.context_fields.map((field, idx) => (
                        <li key={idx}>{field.label}</li>
                      ))}
                    </ul>
                    <p className="mt-2 text-sm">This information is saved and can be synced to your CRM.</p>
                  </AccordionContent>
                </AccordionItem>
                
                <AccordionItem value="knowledge">
                  <AccordionTrigger>
                    <div className="flex items-center gap-2">
                      <Brain className="h-4 w-4 text-primary" />
                      Knowledge & Answers
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">
                    <p>Your agent draws from the knowledge base we've built, including information from your website and any documents you've provided. They can answer questions about your services, pricing, hours, and more.</p>
                  </AccordionContent>
                </AccordionItem>
                
                <AccordionItem value="analytics">
                  <AccordionTrigger>
                    <div className="flex items-center gap-2">
                      <BarChart3 className="h-4 w-4 text-primary" />
                      Analytics & Insights
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">
                    <p>Every conversation is analyzed to provide insights about customer sentiment, common questions, and opportunities. You can view these in your dashboard.</p>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </CardContent>
          </Card>
        </TabsContent>

        {/* INSTALL TAB */}
        <TabsContent value="install" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Add Your Agent to Your Website</CardTitle>
              <CardDescription>
                We'll guide you through installing the chat widget
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                <div>
                  <p className="font-medium">Widget Installation Guide</p>
                  <p className="text-sm text-muted-foreground">Step-by-step instructions for your platform</p>
                </div>
                <Button onClick={() => window.open(data.embed_url, '_blank')}>
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Open Guide
                </Button>
              </div>
              
              {embedCode && (
                <div className="space-y-2">
                  <Label>Your Embed Code</Label>
                  <div className="relative">
                    <pre className="p-4 bg-muted rounded-lg text-xs overflow-x-auto max-h-32">
                      {embedCode}
                    </pre>
                    <Button
                      size="sm"
                      variant="secondary"
                      className="absolute top-2 right-2"
                      onClick={() => handleCopy(embedCode, 'Embed code')}
                    >
                      {copiedSection === 'Embed code' ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>
              )}
              
              <div className="p-4 border rounded-lg bg-primary/5">
                <p className="font-medium flex items-center gap-2">
                  <HelpCircle className="h-4 w-4" />
                  Need help installing?
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  Our team is happy to install the widget for you at no extra charge. Just let us know!
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* SUPPORT TAB */}
        <TabsContent value="support" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>We're Here to Help</CardTitle>
              <CardDescription>
                Questions, changes, or issues? Reach out anytime.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {data.support_email && (
                <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                  <div className="flex items-center gap-3">
                    <Mail className="h-5 w-5 text-primary" />
                    <div>
                      <p className="font-medium">Email Support</p>
                      <p className="text-sm text-muted-foreground">{data.support_email}</p>
                    </div>
                  </div>
                  <Button variant="outline" onClick={() => window.location.href = `mailto:${data.support_email}`}>
                    Send Email
                  </Button>
                </div>
              )}
              
              {data.support_phone && (
                <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                  <div className="flex items-center gap-3">
                    <PhoneCall className="h-5 w-5 text-primary" />
                    <div>
                      <p className="font-medium">Phone Support</p>
                      <p className="text-sm text-muted-foreground">{data.support_phone}</p>
                    </div>
                  </div>
                  <Button variant="outline" onClick={() => window.location.href = `tel:${data.support_phone}`}>
                    Call Now
                  </Button>
                </div>
              )}
              
              <Separator />
              
              <div className="space-y-3">
                <p className="font-medium">Common Requests</p>
                <div className="grid gap-2 text-sm">
                  <div className="flex items-center gap-2 p-2 rounded hover:bg-muted cursor-pointer">
                    <span>📝</span> Update my agent's knowledge base
                  </div>
                  <div className="flex items-center gap-2 p-2 rounded hover:bg-muted cursor-pointer">
                    <span>🎨</span> Change colors or branding
                  </div>
                  <div className="flex items-center gap-2 p-2 rounded hover:bg-muted cursor-pointer">
                    <span>💬</span> Modify the greeting message
                  </div>
                  <div className="flex items-center gap-2 p-2 rounded hover:bg-muted cursor-pointer">
                    <span>📊</span> Review conversation analytics
                  </div>
                  <div className="flex items-center gap-2 p-2 rounded hover:bg-muted cursor-pointer">
                    <span>🔗</span> Connect to my CRM
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  Just email us with your request and we'll handle it promptly!
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ClientWelcomePackage;
