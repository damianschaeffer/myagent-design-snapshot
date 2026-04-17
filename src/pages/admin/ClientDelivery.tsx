import { useState, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Package, FileText, Code, Mail, Download, ExternalLink, Copy, Check, Sparkles, Link2, Users, Plus, Building2, Phone, Globe, User, Send } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import ClientWelcomePackage from "@/components/admin/ClientWelcomePackage";
import PlatformWizard from "@/components/admin/PlatformWizard";
import { WelcomePackageData } from "@/types/clientOnboarding";

const ClientDelivery = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedIntakeLink, setCopiedIntakeLink] = useState(false);
  const [activeTab, setActiveTab] = useState("welcome");

  // Fetch agent data
  const { data: agent, isLoading: loadingAgent } = useQuery({
    queryKey: ["agent", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("agents")
        .select("*")
        .eq("id", id)
        .single();
      if (error) throw error;
      return data;
    },
  });

  // Fetch context fields
  const { data: contextFields = [] } = useQuery({
    queryKey: ["context_fields", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("context_fields")
        .select("*")
        .eq("agent_id", id)
        .order("display_order");
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  // Fetch knowledge docs
  const { data: knowledgeDocs = [] } = useQuery({
    queryKey: ["knowledge_docs", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("knowledge_docs")
        .select("*")
        .eq("agent_id", id);
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  // Fetch advanced settings for greeting
  const { data: advancedSettings } = useQuery({
    queryKey: ["agent_advanced_settings", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("agent_advanced_settings")
        .select("*")
        .eq("agent_id", id)
        .single();
      if (error && error.code !== "PGRST116") throw error;
      return data;
    },
    enabled: !!id,
  });

  // Fetch or create client profile for intake link
  const { data: clientProfile } = useQuery({
    queryKey: ["client_profile", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("client_profiles")
        .select("*")
        .eq("agent_id", id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  // Create client profile mutation
  const createProfile = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase
        .from("client_profiles")
        .insert({ agent_id: id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["client_profile", id] });
      toast({ title: "Intake link created!" });
    },
    onError: () => {
      toast({ title: "Failed to create intake link", variant: "destructive" });
    },
  });

  // Generate URLs
  const baseUrl = window.location.origin;
  const chatUrl = `${baseUrl}/chat/${id}`;
  const embedUrl = `${baseUrl}/admin/agents/${id}/embed`;
  const intakeUrl = clientProfile ? `${baseUrl}/intake/${clientProfile.intake_token}` : null;

  // Generate embed code
  const embedCode = useMemo(() => {
    if (!agent) return '';
    return `<!-- ${agent.name} Chat Widget -->
<script>
  (function() {
    var iframe = document.createElement('iframe');
    iframe.src = '${chatUrl}?embed=true';
    iframe.style.cssText = 'position:fixed;bottom:20px;right:20px;width:400px;height:600px;border:none;border-radius:16px;box-shadow:0 4px 24px rgba(0,0,0,0.15);z-index:9999;';
    document.body.appendChild(iframe);
  })();
</script>`;
  }, [agent, chatUrl]);

  // Build welcome package data
  const welcomePackageData: WelcomePackageData | null = useMemo(() => {
    if (!agent) return null;

    return {
      client_name: "Valued Client", // TODO: Get from onboarding data
      business_name: agent.name.replace(/^(.*?) -.*$/, '$1') || agent.name,
      agent_name: agent.name,
      agent_role: agent.role,
      agent_avatar_url: agent.avatar_url || undefined,
      agent_description: agent.description || undefined,
      primary_color: agent.primary_color || '#8B5CF6',
      secondary_color: agent.secondary_color || undefined,
      personality_summary: agent.personality_description || undefined,
      voice_name: agent.voice_name || 'Default',
      greeting_message: advancedSettings?.first_message || undefined,
      knowledge_sources: knowledgeDocs.map(doc => ({
        title: doc.title,
        type: (doc.source_type as 'url' | 'file' | 'manual') || 'manual',
        category: doc.category || undefined,
      })),
      context_fields: contextFields.map(field => ({
        label: field.field_label,
        purpose: `Captures ${field.field_label.toLowerCase()} from the conversation`,
      })),
      primary_goal: agent.description || `${agent.role} for your business`,
      success_metrics: ['Customer satisfaction', 'Lead capture rate', 'Response quality'],
      dashboard_url: undefined, // TODO: Add when client portal is ready
      embed_url: embedUrl,
      support_email: 'support@myagent.ai',
      support_phone: undefined,
    };
  }, [agent, contextFields, knowledgeDocs, advancedSettings, embedUrl]);

  const handleCopyCode = async () => {
    await navigator.clipboard.writeText(embedCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
    toast({ title: "Copied!", description: "Embed code copied to clipboard" });
  };

  const handleCopyIntakeLink = async () => {
    if (!intakeUrl) return;
    await navigator.clipboard.writeText(intakeUrl);
    setCopiedIntakeLink(true);
    setTimeout(() => setCopiedIntakeLink(false), 2000);
    toast({ title: "Copied!", description: "Intake link copied to clipboard" });
  };

  const handleGenerateEmail = () => {
    if (!agent || !welcomePackageData) return;
    
    const subject = encodeURIComponent(`Your ${agent.name} AI Assistant is Ready! 🎉`);
    const body = encodeURIComponent(`Hi ${welcomePackageData.client_name},

Great news! Your AI assistant "${agent.name}" is ready and waiting to help your customers.

Here's what you need to know:

🤖 YOUR AGENT
Name: ${agent.name}
Role: ${agent.role}
${agent.description ? `Description: ${agent.description}` : ''}

📚 KNOWLEDGE BASE
Your agent has been trained on ${knowledgeDocs.length} sources of information about your business.

📋 INFORMATION CAPTURE
During conversations, your agent will intelligently gather:
${contextFields.map(f => `• ${f.field_label}`).join('\n')}

🔧 INSTALLATION
Follow this guide to add the widget to your website:
${embedUrl}

Need help installing? Just reply to this email and we'll take care of it for you!

Best regards,
The My Agent AI Team
`);

    window.open(`mailto:?subject=${subject}&body=${body}`, '_blank');
  };

  // Comprehensive delivery email with all links
  const handleSendIntakeEmail = () => {
    if (!agent) return;
    
    const clientName = clientProfile?.contact_name || clientProfile?.business_name || 'there';
    const businessName = clientProfile?.business_name || agent.name;
    
    const subject = encodeURIComponent(`${businessName} - Your AI Assistant Package is Ready! 🎉`);
    const body = encodeURIComponent(`Hi ${clientName},

Great news! Your AI assistant "${agent.name}" is configured and ready to go. Here's everything you need:

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

🤖 YOUR AGENT OVERVIEW
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Name: ${agent.name}
Role: ${agent.role}
${agent.description ? `About: ${agent.description}` : ''}
Knowledge: Trained on ${knowledgeDocs.length} sources about your business
Captures: ${contextFields.length} data points from each conversation

🖥️ PREVIEW YOUR AGENT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
See how your agent looks and try it out:
${chatUrl}?embed=true

🔧 WIDGET INSTALLATION GUIDE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Step-by-step instructions for adding the widget to your website:
${embedUrl}

(Don't worry - we're happy to install it for you at no extra charge!)

📎 SEND US MORE INFO (Optional)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${intakeUrl ? `Have documents, screenshots, or additional business info to share?
Use this link - you or any team member can upload files anytime:
${intakeUrl}

Supports: PDFs, images, service menus, pricing sheets, policy docs, etc.` : 'We can set up a link for you to share additional documents if needed.'}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Questions? Just reply to this email - we're here to help!

Best regards,
The My Agent AI Team
`);

    window.open(`mailto:?subject=${subject}&body=${body}`, '_blank');
  };

  if (loadingAgent) {
    return (
      <div className="container py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-48 bg-muted rounded" />
          <div className="h-64 bg-muted rounded" />
        </div>
      </div>
    );
  }

  if (!agent || !welcomePackageData) {
    return (
      <div className="container py-8">
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">Agent not found</p>
            <Button className="mt-4" onClick={() => navigate('/admin/agents')}>
              Back to Agents
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container py-8 max-w-6xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(`/admin/agents/${id}`)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Package className="h-6 w-6 text-primary" />
              Client Delivery Package
            </h1>
            <p className="text-muted-foreground">{agent.name}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => window.open(`${chatUrl}?embed=true`, '_blank')}>
            <ExternalLink className="h-4 w-4 mr-2" />
            Preview Widget
          </Button>
          <Link to={`/admin/agents/${id}/embed`}>
            <Button variant="outline">
              <Code className="h-4 w-4 mr-2" />
              Embed Settings
            </Button>
          </Link>
        </div>
      </div>

      {/* Status Banner */}
      <Card className="mb-6 bg-gradient-to-r from-green-500/10 via-green-500/5 to-transparent border-green-500/20">
        <CardContent className="py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center">
                <Sparkles className="h-5 w-5 text-green-500" />
              </div>
              <div>
                <p className="font-medium text-green-700 dark:text-green-400">Agent Ready for Delivery</p>
                <p className="text-sm text-muted-foreground">
                  {knowledgeDocs.length} knowledge sources • {contextFields.length} context fields configured
                </p>
              </div>
            </div>
            <Badge variant="secondary" className="bg-green-500/20 text-green-700 dark:text-green-400">
              Ready
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Client Profile Quick View & Intake Link - Side by Side */}
      <div className="grid md:grid-cols-2 gap-6 mb-6">
        {/* Client Profile Quick View */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Building2 className="h-5 w-5 text-primary" />
              Client Profile
            </CardTitle>
            <CardDescription>
              Key business information collected
            </CardDescription>
          </CardHeader>
          <CardContent>
            {clientProfile ? (
              <div className="space-y-3">
                <div className="grid gap-2">
                  {clientProfile.business_name && (
                    <div className="flex items-center gap-2 text-sm">
                      <Building2 className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium">{clientProfile.business_name}</span>
                    </div>
                  )}
                  {clientProfile.contact_name && (
                    <div className="flex items-center gap-2 text-sm">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <span>{clientProfile.contact_name}</span>
                      {clientProfile.contact_email && (
                        <span className="text-muted-foreground">({clientProfile.contact_email})</span>
                      )}
                    </div>
                  )}
                  {clientProfile.main_phone && (
                    <div className="flex items-center gap-2 text-sm">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <span>{clientProfile.main_phone}</span>
                    </div>
                  )}
                  {clientProfile.website_url && (
                    <div className="flex items-center gap-2 text-sm">
                      <Globe className="h-4 w-4 text-muted-foreground" />
                      <a href={clientProfile.website_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline truncate max-w-[200px]">
                        {clientProfile.website_url.replace(/^https?:\/\//, '')}
                      </a>
                    </div>
                  )}
                  {clientProfile.industry && (
                    <Badge variant="secondary" className="w-fit">{clientProfile.industry}</Badge>
                  )}
                </div>
                {!clientProfile.business_name && !clientProfile.contact_name && (
                  <p className="text-sm text-muted-foreground italic">
                    No profile data collected yet. Send the intake link to gather information.
                  </p>
                )}
                <Separator className="my-2" />
                <div className="flex items-center justify-between text-sm">
                  <Badge variant="outline">{clientProfile.completion_percentage || 0}% Complete</Badge>
                  <Button variant="ghost" size="sm" onClick={() => navigate(`/admin/agents/${id}?tab=client`)}>
                    <ExternalLink className="h-3 w-3 mr-1" />
                    View Full Profile
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-center py-4">
                <p className="text-sm text-muted-foreground">
                  Create an intake link to start collecting client information
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Shareable Intake Link Card */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Link2 className="h-5 w-5 text-primary" />
              Send Intake Link
            </CardTitle>
            <CardDescription>
              Collect business info & documents from clients or their team
            </CardDescription>
          </CardHeader>
          <CardContent>
            {clientProfile ? (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Input 
                    value={intakeUrl || ''} 
                    readOnly 
                    className="font-mono text-xs"
                  />
                  <Button variant="outline" size="icon" onClick={handleCopyIntakeLink}>
                    {copiedIntakeLink ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Users className="h-3 w-3" />
                  <span>Multiple team members can use this link to contribute</span>
                </div>
                <Separator />
                <Button 
                  className="w-full" 
                  variant="default"
                  onClick={handleSendIntakeEmail}
                >
                  <Send className="h-4 w-4 mr-2" />
                  Generate Complete Delivery Email
                </Button>
                <p className="text-xs text-muted-foreground text-center">
                  Includes: agent overview, dashboard link, install guide, and intake link
                </p>
              </div>
            ) : (
              <div className="text-center py-4">
                <p className="text-muted-foreground mb-3 text-sm">
                  Create a link for clients to submit docs, screenshots, or fill out forms
                </p>
                <Button onClick={() => createProfile.mutate()} disabled={createProfile.isPending}>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Intake Link
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid grid-cols-4 w-full max-w-lg">
          <TabsTrigger value="welcome" className="gap-2">
            <FileText className="h-4 w-4" />
            Welcome Package
          </TabsTrigger>
          <TabsTrigger value="install" className="gap-2">
            <Code className="h-4 w-4" />
            Install Guide
          </TabsTrigger>
          <TabsTrigger value="email" className="gap-2">
            <Mail className="h-4 w-4" />
            Client Email
          </TabsTrigger>
          <TabsTrigger value="export" className="gap-2">
            <Download className="h-4 w-4" />
            Export
          </TabsTrigger>
        </TabsList>

        {/* Welcome Package Tab */}
        <TabsContent value="welcome">
          <ClientWelcomePackage 
            data={welcomePackageData}
            embedCode={embedCode}
            onGenerateEmail={handleGenerateEmail}
          />
        </TabsContent>

        {/* Install Guide Tab */}
        <TabsContent value="install">
          <Card>
            <CardHeader>
              <CardTitle>Installation Guide</CardTitle>
              <CardDescription>
                Use the guided wizard or view all platform options
              </CardDescription>
            </CardHeader>
            <CardContent>
              <PlatformWizard 
                embedCode={embedCode} 
                chatUrl={chatUrl} 
                agentName={agent.name}
                onSendEmail={handleGenerateEmail}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Client Email Tab */}
        <TabsContent value="email">
          <Card>
            <CardHeader>
              <CardTitle>Generate Client Email</CardTitle>
              <CardDescription>
                Send a welcome email with all the details your client needs
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 bg-muted rounded-lg">
                <p className="font-medium mb-2">Email Preview</p>
                <div className="text-sm space-y-2 text-muted-foreground">
                  <p><strong>Subject:</strong> Your {agent.name} AI Assistant is Ready! 🎉</p>
                  <Separator />
                  <p>Hi [Client Name],</p>
                  <p>Great news! Your AI assistant "{agent.name}" is ready and waiting to help your customers.</p>
                  <p>The email includes:</p>
                  <ul className="list-disc list-inside ml-2">
                    <li>Agent overview and configuration</li>
                    <li>Knowledge base summary ({knowledgeDocs.length} sources)</li>
                    <li>Information capture fields ({contextFields.length} fields)</li>
                    <li>Installation guide link</li>
                  </ul>
                </div>
              </div>
              <Button onClick={handleGenerateEmail} className="w-full">
                <Mail className="h-4 w-4 mr-2" />
                Open Email in Mail App
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Export Tab */}
        <TabsContent value="export">
          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Embed Code</CardTitle>
                <CardDescription>
                  Quick embed code for the client's developer
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="relative">
                  <pre className="p-4 bg-muted rounded-lg text-xs overflow-x-auto max-h-48">
                    {embedCode}
                  </pre>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="absolute top-2 right-2"
                    onClick={handleCopyCode}
                  >
                    {copiedCode ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Download Options</CardTitle>
                <CardDescription>
                  Export the welcome package in different formats
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button variant="outline" className="w-full justify-start" onClick={() => window.print()}>
                  <FileText className="h-4 w-4 mr-2" />
                  Save as PDF
                </Button>
                <Button variant="outline" className="w-full justify-start" disabled>
                  <Download className="h-4 w-4 mr-2" />
                  Download Markdown (Coming Soon)
                </Button>
                <Button variant="outline" className="w-full justify-start" disabled>
                  <Download className="h-4 w-4 mr-2" />
                  Download JSON Export (Coming Soon)
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ClientDelivery;
