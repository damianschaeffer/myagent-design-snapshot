import React, { useState, useCallback, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { toast } from 'sonner';
import { 
  Upload, 
  CheckCircle2, 
  Loader2, 
  Building2, 
  Target, 
  Palette, 
  Settings,
  Sparkles,
  File,
  AlertCircle,
  MessageCircle,
  Headphones
} from 'lucide-react';
import { AudioRecorder } from '@/components/intake/AudioRecorder';
import { MissingFieldsCard } from '@/components/intake/MissingFieldsCard';

interface IntakeField {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'select';
  options?: string[];
  category: 'business' | 'goals' | 'branding' | 'technical';
  placeholder?: string;
  priority: 'required' | 'recommended' | 'optional';
}

const INTAKE_FIELDS: IntakeField[] = [
  // Business - Required
  { key: 'business_name', label: 'Business Name', type: 'text', category: 'business', placeholder: 'Your company name', priority: 'required' },
  { key: 'contact_name', label: 'Primary Contact Name', type: 'text', category: 'business', placeholder: 'Your full name', priority: 'required' },
  { key: 'contact_email', label: 'Contact Email', type: 'text', category: 'business', placeholder: 'you@company.com', priority: 'required' },
  // Business - Recommended
  { key: 'industry', label: 'Industry', type: 'text', category: 'business', placeholder: 'e.g., Healthcare, Retail, Technology', priority: 'recommended' },
  { key: 'website_url', label: 'Website URL', type: 'text', category: 'business', placeholder: 'https://yourwebsite.com', priority: 'recommended' },
  { key: 'contact_phone', label: 'Contact Phone', type: 'text', category: 'business', placeholder: '(555) 123-4567', priority: 'optional' },
  { key: 'main_phone', label: 'Main Business Phone', type: 'text', category: 'business', placeholder: '(555) 123-4567', priority: 'optional' },
  { key: 'main_email', label: 'Main Business Email', type: 'text', category: 'business', placeholder: 'info@company.com', priority: 'optional' },
  
  // Goals - Required
  { key: 'primary_goal', label: 'Primary Goal', type: 'select', category: 'goals', options: ['Bookings & Appointments', 'Lead Capture', 'Customer Support', 'Sales & Conversions', 'Other'], priority: 'required' },
  // Goals - Recommended
  { key: 'services_offered', label: 'Services or Products You Offer', type: 'textarea', category: 'goals', placeholder: 'List your main services or products...', priority: 'recommended' },
  { key: 'special_offers', label: 'Current Promotions or Offers', type: 'textarea', category: 'goals', placeholder: 'Describe any current promotions, discounts, or special offers...', priority: 'optional' },
  { key: 'typical_customer_questions', label: 'Common Customer Questions', type: 'textarea', category: 'goals', placeholder: 'What do customers typically ask about?', priority: 'optional' },
  
  // Branding - Required
  { key: 'brand_voice', label: 'Brand Voice', type: 'select', category: 'branding', options: ['Professional & Polished', 'Friendly & Warm', 'Casual & Relaxed', 'Luxury & Exclusive', 'Energetic & Fun'], priority: 'required' },
  // Branding - Recommended
  { key: 'preferred_greeting', label: 'Preferred Greeting', type: 'textarea', category: 'branding', placeholder: 'How should the AI greet your customers?', priority: 'recommended' },
  { key: 'preferred_tone', label: 'Preferred Communication Tone', type: 'text', category: 'branding', placeholder: 'e.g., Warm and welcoming', priority: 'optional' },
  
  // Technical - Optional
  { key: 'website_platform', label: 'Website Platform', type: 'select', category: 'technical', options: ['WordPress', 'Shopify', 'Wix', 'Squarespace', 'GoDaddy', 'Webflow', 'Custom/Other', "I don't know"], priority: 'optional' },
  { key: 'technical_contact_name', label: 'Technical Contact Name', type: 'text', category: 'technical', placeholder: 'Developer or webmaster name', priority: 'optional' },
  { key: 'technical_contact_email', label: 'Technical Contact Email', type: 'text', category: 'technical', placeholder: 'developer@company.com', priority: 'optional' },
  { key: 'site_manager', label: 'Who Manages Your Website?', type: 'text', category: 'technical', placeholder: 'Internal team, agency name, etc.', priority: 'optional' },
  { key: 'dns_hosting_notes', label: 'DNS/Hosting Notes', type: 'textarea', category: 'technical', placeholder: 'Any relevant hosting or DNS information', priority: 'optional' },
];

const CATEGORIES = [
  { id: 'business', label: 'Business', icon: Building2, description: 'Tell us about your business' },
  { id: 'goals', label: 'Goals', icon: Target, description: 'What do you want to achieve?' },
  { id: 'branding', label: 'Branding', icon: Palette, description: 'Your brand personality' },
  { id: 'technical', label: 'Technical', icon: Settings, description: 'Technical details' },
];

export default function ClientIntake() {
  const { token } = useParams<{ token: string }>();
  const queryClient = useQueryClient();
  
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [uploadingFiles, setUploadingFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string>('business');

  // Fetch client profile by intake token
  const { data: profile, isLoading, error } = useQuery({
    queryKey: ['client-profile', token],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('client_profiles')
        .select('*, agents(id, name, avatar_url, primary_color, description, personality_description)')
        .eq('intake_token', token)
        .single();
      
      if (error) throw error;
      return data;
    },
    enabled: !!token,
  });

  // Fetch uploaded documents
  const { data: documents, refetch: refetchDocuments } = useQuery({
    queryKey: ['intake-documents', profile?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('client_intake_documents')
        .select('*')
        .eq('client_profile_id', profile?.id)
        .order('uploaded_at', { ascending: false });
      
      if (error) throw error;
      return data;
    },
    enabled: !!profile?.id,
  });

  // Update profile mutation
  const updateProfile = useMutation({
    mutationFn: async (updates: Record<string, unknown>) => {
      // Handle services_offered as array if it's a comma-separated string
      const processedUpdates = { ...updates };
      if (typeof processedUpdates.services_offered === 'string') {
        processedUpdates.services_offered = (processedUpdates.services_offered as string)
          .split(',')
          .map(s => s.trim())
          .filter(Boolean);
      }
      if (typeof processedUpdates.typical_customer_questions === 'string') {
        processedUpdates.typical_customer_questions = (processedUpdates.typical_customer_questions as string)
          .split('\n')
          .map(s => s.trim())
          .filter(Boolean);
      }

      const { error } = await supabase
        .from('client_profiles')
        .update({
          ...processedUpdates,
          intake_status: 'in_progress',
          updated_at: new Date().toISOString(),
        })
        .eq('intake_token', token);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['client-profile', token] });
      toast.success('Information saved!');
    },
    onError: () => {
      toast.error('Failed to save. Please try again.');
    },
  });

  // Calculate field status for MissingFieldsCard
  const fieldStatus = useMemo(() => {
    return INTAKE_FIELDS.map(field => {
      const value = formData[field.key] || (profile as Record<string, unknown>)?.[field.key];
      const isFilled = value && String(value).trim() !== '';
      return {
        key: field.key,
        label: field.label,
        category: field.category,
        isFilled,
        priority: field.priority,
      };
    });
  }, [formData, profile]);

  // Calculate completion percentage
  const calculateCompletion = useCallback(() => {
    const requiredFields = INTAKE_FIELDS.filter(f => f.priority === 'required').map(f => f.key);
    const filledRequired = requiredFields.filter(key => {
      const value = formData[key] || (profile as Record<string, unknown>)?.[key];
      return value && String(value).trim() !== '';
    });
    return Math.round((filledRequired.length / requiredFields.length) * 100);
  }, [formData, profile]);

  // Handle field change
  const handleFieldChange = (key: string, value: string) => {
    setFormData(prev => ({ ...prev, [key]: value }));
  };

  // Save all fields
  const handleSave = () => {
    const completion = calculateCompletion();
    updateProfile.mutate({
      ...formData,
      completion_percentage: completion,
    });
  };

  // Handle field click from MissingFieldsCard
  const handleMissingFieldClick = (key: string, category: string) => {
    setActiveCategory(category);
    // Scroll to field after a short delay
    setTimeout(() => {
      document.getElementById(key)?.focus();
    }, 100);
  };

  // Handle file upload
  const handleFileUpload = async (files: FileList) => {
    if (!profile?.id) return;
    
    setIsUploading(true);
    const fileArray = Array.from(files);
    setUploadingFiles(fileArray);

    for (const file of fileArray) {
      try {
        const fileName = `${profile.id}/${Date.now()}-${file.name}`;
        const { error: uploadError } = await supabase.storage
          .from('client-intake-docs')
          .upload(fileName, file);

        if (uploadError) throw uploadError;

        const { data: urlData } = supabase.storage
          .from('client-intake-docs')
          .getPublicUrl(fileName);

        const { error: docError } = await supabase
          .from('client_intake_documents')
          .insert({
            client_profile_id: profile.id,
            file_name: file.name,
            file_type: file.type,
            file_url: urlData.publicUrl,
            file_size: file.size,
            extraction_status: 'pending',
          });

        if (docError) throw docError;

        // Trigger extraction
        await supabase.functions.invoke('extract-intake-document', {
          body: { 
            documentUrl: urlData.publicUrl,
            clientProfileId: profile.id,
            fileName: file.name,
          },
        });

        toast.success(`${file.name} uploaded successfully!`);
      } catch (err) {
        console.error('Upload error:', err);
        toast.error(`Failed to upload ${file.name}`);
      }
    }

    setIsUploading(false);
    setUploadingFiles([]);
    refetchDocuments();
  };

  // Handle drag and drop
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files.length > 0) {
      handleFileUpload(e.dataTransfer.files);
    }
  }, [profile?.id]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading your intake form...</p>
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-5 w-5" />
              Invalid Link
            </CardTitle>
            <CardDescription>
              This intake link is invalid or has expired. Please contact your representative for a new link.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const completion = calculateCompletion();
  const agent = profile.agents as { 
    id: string;
    name: string; 
    avatar_url: string | null; 
    primary_color: string | null;
    description: string | null;
    personality_description: string | null;
  } | null;

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/30">
      {/* Friendly Agent Header */}
      <div 
        className="border-b"
        style={{ 
          background: agent?.primary_color 
            ? `linear-gradient(to right, ${agent.primary_color}10, ${agent.primary_color}05)` 
            : undefined 
        }}
      >
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div className="flex items-start gap-4">
            <Avatar className="h-16 w-16 ring-2 ring-background shadow-lg">
              {agent?.avatar_url ? (
                <AvatarImage src={agent.avatar_url} alt={agent.name || 'Agent'} />
              ) : (
                <AvatarFallback className="bg-primary text-primary-foreground text-xl">
                  {agent?.name?.charAt(0) || 'A'}
                </AvatarFallback>
              )}
            </Avatar>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <MessageCircle className="h-4 w-4 text-primary" />
                <span className="text-sm text-muted-foreground">Your AI Assistant</span>
              </div>
              <h1 className="text-xl font-semibold mb-2">
                Hi{profile.contact_name ? `, ${profile.contact_name.split(' ')[0]}` : ''}! I'm {agent?.name || 'your AI assistant'}.
              </h1>
              <p className="text-muted-foreground">
                {agent?.personality_description || agent?.description || 
                  "I'm here to help you get the most out of your AI experience. Let's get you set up!"}
              </p>
            </div>
            <div className="text-right shrink-0">
              <div className="mb-2">
                <p className="text-sm font-medium">{completion}% Complete</p>
                <Progress value={completion} className="w-32 h-2" />
              </div>
              <Button 
                onClick={handleSave} 
                disabled={updateProfile.isPending}
                size="sm"
                style={{ 
                  backgroundColor: agent?.primary_color || undefined,
                }}
              >
                {updateProfile.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save Progress'}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Welcome Message with What We Need */}
        <div className="grid lg:grid-cols-3 gap-6 mb-8">
          <div className="lg:col-span-2">
            <Card className="h-full bg-gradient-to-r from-primary/5 to-primary/10 border-primary/20">
              <CardContent className="pt-6">
                <div className="flex items-start gap-4">
                  <div className="p-3 rounded-full bg-primary/10">
                    <Sparkles className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold mb-1">Let's get your AI assistant set up!</h2>
                    <p className="text-muted-foreground mb-4">
                      Fill out the information below, upload documents, or even record an audio note—we'll use AI to extract the relevant details automatically.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="secondary" className="gap-1">
                        <Upload className="h-3 w-3" /> Documents
                      </Badge>
                      <Badge variant="secondary" className="gap-1">
                        <Headphones className="h-3 w-3" /> Audio Notes
                      </Badge>
                      <Badge variant="secondary" className="gap-1">
                        <Building2 className="h-3 w-3" /> Form Fields
                      </Badge>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
          <div>
            <MissingFieldsCard 
              fields={fieldStatus} 
              onFieldClick={handleMissingFieldClick}
            />
          </div>
        </div>

        <div className="grid lg:grid-cols-4 gap-6">
          {/* Category Navigation */}
          <div className="lg:col-span-1">
            <Card className="sticky top-24">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Sections</CardTitle>
              </CardHeader>
              <CardContent className="p-2">
                <div className="space-y-1">
                  {CATEGORIES.map(cat => {
                    const Icon = cat.icon;
                    const categoryFields = INTAKE_FIELDS.filter(f => f.category === cat.id);
                    const filledCount = categoryFields.filter(f => {
                      const value = formData[f.key] || (profile as Record<string, unknown>)?.[f.key];
                      return value && String(value).trim() !== '';
                    }).length;
                    
                    return (
                      <button
                        key={cat.id}
                        onClick={() => setActiveCategory(cat.id)}
                        className={`w-full flex items-center gap-3 p-3 rounded-lg text-left transition-colors ${
                          activeCategory === cat.id 
                            ? 'bg-primary text-primary-foreground' 
                            : 'hover:bg-muted'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm">{cat.label}</p>
                          <p className={`text-xs ${activeCategory === cat.id ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                            {filledCount}/{categoryFields.length} completed
                          </p>
                        </div>
                        {filledCount === categoryFields.length && (
                          <CheckCircle2 className="h-4 w-4" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Main Form */}
          <div className="lg:col-span-3 space-y-6">
            {/* Upload Options */}
            <div className="grid md:grid-cols-2 gap-4">
              {/* Document Upload */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Upload className="h-4 w-4" />
                    Upload Documents
                  </CardTitle>
                  <CardDescription>
                    PDFs, Word docs, images—we'll extract the details
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    className="border-2 border-dashed rounded-lg p-6 text-center hover:border-primary/50 hover:bg-muted/50 transition-colors cursor-pointer"
                    onClick={() => document.getElementById('file-input')?.click()}
                  >
                    <input
                      id="file-input"
                      type="file"
                      multiple
                      accept=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg,.webp"
                      className="hidden"
                      onChange={(e) => e.target.files && handleFileUpload(e.target.files)}
                    />
                    {isUploading ? (
                      <div className="flex flex-col items-center gap-2">
                        <Loader2 className="h-6 w-6 animate-spin text-primary" />
                        <p className="text-sm text-muted-foreground">
                          Uploading {uploadingFiles.length} file(s)...
                        </p>
                      </div>
                    ) : (
                      <>
                        <Upload className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
                        <p className="font-medium text-sm">Drop files or click</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          PDF, Word, images
                        </p>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Audio Recording */}
              <AudioRecorder 
                clientProfileId={profile.id} 
                onUploadComplete={() => refetchDocuments()}
              />
            </div>

            {/* Uploaded Documents */}
            {documents && documents.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Uploaded Files</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {documents.map(doc => (
                      <div key={doc.id} className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                        <File className="h-5 w-5 text-muted-foreground shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{doc.file_name}</p>
                          <p className="text-xs text-muted-foreground">
                            {doc.extraction_status === 'completed' ? 'Processed' : 
                             doc.extraction_status === 'processing' ? 'Processing...' :
                             doc.extraction_status === 'failed' ? 'Failed' : 'Pending'}
                          </p>
                        </div>
                        <Badge variant={
                          doc.extraction_status === 'completed' ? 'default' :
                          doc.extraction_status === 'failed' ? 'destructive' : 'secondary'
                        }>
                          {doc.extraction_status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Form Fields */}
            <Card>
              <CardHeader>
                <CardTitle>
                  {CATEGORIES.find(c => c.id === activeCategory)?.label}
                </CardTitle>
                <CardDescription>
                  {CATEGORIES.find(c => c.id === activeCategory)?.description}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {INTAKE_FIELDS
                    .filter(field => field.category === activeCategory)
                    .map(field => {
                      let value = formData[field.key] ?? (profile as Record<string, unknown>)?.[field.key] ?? '';
                      // Handle arrays for display
                      if (Array.isArray(value)) {
                        value = value.join(field.type === 'textarea' ? '\n' : ', ');
                      }
                      
                      return (
                        <div key={field.key} className="space-y-2">
                          <Label htmlFor={field.key} className="flex items-center gap-2">
                            {field.label}
                            {field.priority === 'required' && (
                              <span className="text-destructive">*</span>
                            )}
                          </Label>
                          
                          {field.type === 'select' ? (
                            <Select
                              value={String(value)}
                              onValueChange={(val) => handleFieldChange(field.key, val)}
                            >
                              <SelectTrigger id={field.key}>
                                <SelectValue placeholder={`Select ${field.label.toLowerCase()}`} />
                              </SelectTrigger>
                              <SelectContent>
                                {field.options?.map(opt => (
                                  <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          ) : field.type === 'textarea' ? (
                            <Textarea
                              id={field.key}
                              value={String(value)}
                              onChange={(e) => handleFieldChange(field.key, e.target.value)}
                              placeholder={field.placeholder}
                              rows={3}
                            />
                          ) : (
                            <Input
                              id={field.key}
                              value={String(value)}
                              onChange={(e) => handleFieldChange(field.key, e.target.value)}
                              placeholder={field.placeholder}
                            />
                          )}
                        </div>
                      );
                    })}
                </div>

                <div className="flex justify-between mt-6 pt-4 border-t">
                  <Button
                    variant="outline"
                    onClick={() => {
                      const currentIndex = CATEGORIES.findIndex(c => c.id === activeCategory);
                      if (currentIndex > 0) {
                        setActiveCategory(CATEGORIES[currentIndex - 1].id);
                      }
                    }}
                    disabled={activeCategory === CATEGORIES[0].id}
                  >
                    Previous
                  </Button>
                  
                  {activeCategory === CATEGORIES[CATEGORIES.length - 1].id ? (
                    <Button 
                      onClick={() => {
                        handleSave();
                        updateProfile.mutate({ intake_status: 'completed', completion_percentage: 100 });
                      }}
                      style={{ backgroundColor: agent?.primary_color || undefined }}
                    >
                      Complete Setup
                    </Button>
                  ) : (
                    <Button
                      onClick={() => {
                        handleSave();
                        const currentIndex = CATEGORIES.findIndex(c => c.id === activeCategory);
                        if (currentIndex < CATEGORIES.length - 1) {
                          setActiveCategory(CATEGORIES[currentIndex + 1].id);
                        }
                      }}
                    >
                      Save & Continue
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
