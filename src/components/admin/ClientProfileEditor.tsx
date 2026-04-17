import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useToast } from "@/hooks/use-toast";
import { 
  Building2, 
  Users, 
  Target, 
  Package, 
  Settings2, 
  Globe, 
  Save, 
  Plus, 
  X,
  User,
  Mail,
  Phone,
  Clock,
  Languages,
  FileText,
  AlertCircle,
  Lightbulb,
  MessageSquare
} from "lucide-react";

interface TeamMember {
  name: string;
  role: string;
  email?: string;
  phone?: string;
}

interface ClientProfileEditorProps {
  agentId: string;
}

const WEBSITE_PLATFORMS = [
  { value: "wordpress", label: "WordPress" },
  { value: "shopify", label: "Shopify" },
  { value: "wix", label: "Wix" },
  { value: "squarespace", label: "Squarespace" },
  { value: "godaddy", label: "GoDaddy Builder" },
  { value: "webflow", label: "Webflow" },
  { value: "custom_html", label: "Custom HTML" },
  { value: "react_next", label: "React/Next.js" },
  { value: "other", label: "Other" },
  { value: "unknown", label: "Unknown" },
];

const TONE_OPTIONS = [
  { value: "professional", label: "Professional" },
  { value: "friendly", label: "Friendly" },
  { value: "casual", label: "Casual" },
  { value: "luxury", label: "Luxury" },
  { value: "energetic", label: "Energetic" },
];

const GOAL_OPTIONS = [
  "Lead Generation",
  "Appointment Booking",
  "Support Deflection",
  "Sales",
  "Information/FAQ",
  "Qualification",
];

const TIER_OPTIONS = [
  "Starter",
  "Growth",
  "Professional",
  "Enterprise",
  "Custom",
];

export default function ClientProfileEditor({ agentId }: ClientProfileEditorProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [profile, setProfile] = useState({
    // Business basics
    business_name: "",
    website_url: "",
    main_phone: "",
    main_email: "",
    industry: "",
    
    // People
    contact_name: "",
    contact_email: "",
    contact_phone: "",
    technical_contact_name: "",
    technical_contact_email: "",
    team_members: [] as TeamMember[],
    
    // Goals
    primary_goal: "",
    secondary_goals: [] as string[],
    pain_points: [] as string[],
    
    // Products/Tier
    products_purchased: [] as string[],
    current_tier: "",
    
    // Preferences
    preferred_tone: "",
    business_hours: {
      start: "09:00",
      end: "17:00",
      timezone: "America/New_York",
      days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    },
    languages: ["English"],
    brand_voice: "",
    preferred_greeting: "",
    
    // Technical
    website_platform: "",
    site_manager: "",
    dns_hosting_notes: "",
    has_technical_access: false,
  });

  const [newGoal, setNewGoal] = useState("");
  const [newLanguage, setNewLanguage] = useState("");
  const [newTeamMember, setNewTeamMember] = useState<TeamMember>({ name: "", role: "", email: "", phone: "" });

  // Fetch existing profile
  const { data: existingProfile, isLoading } = useQuery({
    queryKey: ["client_profile_full", agentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("client_profiles")
        .select("*")
        .eq("agent_id", agentId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!agentId,
  });

  // Load profile data
  useEffect(() => {
    if (existingProfile) {
      setProfile({
        business_name: existingProfile.business_name || "",
        website_url: existingProfile.website_url || "",
        main_phone: (existingProfile as any).main_phone || existingProfile.contact_phone || "",
        main_email: (existingProfile as any).main_email || existingProfile.contact_email || "",
        industry: existingProfile.industry || "",
        contact_name: existingProfile.contact_name || "",
        contact_email: existingProfile.contact_email || "",
        contact_phone: existingProfile.contact_phone || "",
        technical_contact_name: (existingProfile as any).technical_contact_name || "",
        technical_contact_email: existingProfile.technical_contact_email || "",
        team_members: ((existingProfile as any).team_members as TeamMember[]) || [],
        primary_goal: existingProfile.primary_goal || "",
        secondary_goals: existingProfile.secondary_goals || [],
        pain_points: existingProfile.pain_points || [],
        products_purchased: existingProfile.products_purchased || [],
        current_tier: (existingProfile as any).current_tier || "",
        preferred_tone: (existingProfile as any).preferred_tone || existingProfile.brand_voice || "",
        business_hours: (existingProfile as any).business_hours || {
          start: "09:00",
          end: "17:00",
          timezone: "America/New_York",
          days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
        },
        languages: (existingProfile as any).languages || ["English"],
        brand_voice: existingProfile.brand_voice || "",
        preferred_greeting: existingProfile.preferred_greeting || "",
        website_platform: existingProfile.website_platform || "",
        site_manager: (existingProfile as any).site_manager || "",
        dns_hosting_notes: (existingProfile as any).dns_hosting_notes || "",
        has_technical_access: existingProfile.has_technical_access || false,
      });
    }
  }, [existingProfile]);

  // Save mutation
  const saveMutation = useMutation({
    mutationFn: async () => {
      // Cast team_members and business_hours to satisfy Supabase Json type
      const payload = {
        agent_id: agentId,
        business_name: profile.business_name,
        website_url: profile.website_url,
        main_phone: profile.main_phone,
        main_email: profile.main_email,
        industry: profile.industry,
        contact_name: profile.contact_name,
        contact_email: profile.contact_email,
        contact_phone: profile.contact_phone,
        technical_contact_name: profile.technical_contact_name,
        technical_contact_email: profile.technical_contact_email,
        team_members: JSON.parse(JSON.stringify(profile.team_members)),
        primary_goal: profile.primary_goal,
        secondary_goals: profile.secondary_goals,
        pain_points: profile.pain_points,
        products_purchased: profile.products_purchased,
        current_tier: profile.current_tier,
        preferred_tone: profile.preferred_tone,
        business_hours: JSON.parse(JSON.stringify(profile.business_hours)),
        languages: profile.languages,
        brand_voice: profile.brand_voice,
        preferred_greeting: profile.preferred_greeting,
        website_platform: profile.website_platform,
        site_manager: profile.site_manager,
        dns_hosting_notes: profile.dns_hosting_notes,
        has_technical_access: profile.has_technical_access,
        updated_at: new Date().toISOString(),
      } as any;

      if (existingProfile?.id) {
        const { error } = await supabase
          .from("client_profiles")
          .update(payload)
          .eq("id", existingProfile.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("client_profiles")
          .insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["client_profile_full", agentId] });
      toast({ title: "Client profile saved!" });
    },
    onError: (error) => {
      console.error("Save error:", error);
      toast({ title: "Failed to save profile", variant: "destructive" });
    },
  });

  const addSecondaryGoal = () => {
    if (newGoal && !profile.secondary_goals.includes(newGoal)) {
      setProfile({ ...profile, secondary_goals: [...profile.secondary_goals, newGoal] });
      setNewGoal("");
    }
  };

  const removeSecondaryGoal = (goal: string) => {
    setProfile({ ...profile, secondary_goals: profile.secondary_goals.filter(g => g !== goal) });
  };

  const addLanguage = () => {
    if (newLanguage && !profile.languages.includes(newLanguage)) {
      setProfile({ ...profile, languages: [...profile.languages, newLanguage] });
      setNewLanguage("");
    }
  };

  const removeLanguage = (lang: string) => {
    setProfile({ ...profile, languages: profile.languages.filter(l => l !== lang) });
  };

  const addTeamMember = () => {
    if (newTeamMember.name) {
      setProfile({ ...profile, team_members: [...profile.team_members, newTeamMember] });
      setNewTeamMember({ name: "", role: "", email: "", phone: "" });
    }
  };

  const removeTeamMember = (index: number) => {
    setProfile({ 
      ...profile, 
      team_members: profile.team_members.filter((_, i) => i !== index) 
    });
  };

  if (isLoading) {
    return <div className="text-center py-8 text-muted-foreground">Loading profile...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Client Profile</h3>
        <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending} size="sm">
          <Save className="h-4 w-4 mr-2" />
          {saveMutation.isPending ? "Saving..." : "Save Profile"}
        </Button>
      </div>

      <Accordion type="multiple" defaultValue={["business", "people"]} className="space-y-2">
        {/* Business Basics */}
        <AccordionItem value="business" className="border rounded-lg px-4">
          <AccordionTrigger className="hover:no-underline">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-primary" />
              <span>Business Basics</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-3 pt-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Business Name</Label>
                <Input
                  value={profile.business_name}
                  onChange={(e) => setProfile({ ...profile, business_name: e.target.value })}
                  className="h-9"
                  placeholder="Acme Corp"
                />
              </div>
              <div>
                <Label className="text-xs">Industry</Label>
                <Input
                  value={profile.industry}
                  onChange={(e) => setProfile({ ...profile, industry: e.target.value })}
                  className="h-9"
                  placeholder="e.g., Healthcare, E-commerce"
                />
              </div>
              <div>
                <Label className="text-xs">Website</Label>
                <Input
                  value={profile.website_url}
                  onChange={(e) => setProfile({ ...profile, website_url: e.target.value })}
                  className="h-9"
                  placeholder="https://example.com"
                />
              </div>
              <div>
                <Label className="text-xs">Main Phone</Label>
                <Input
                  value={profile.main_phone}
                  onChange={(e) => setProfile({ ...profile, main_phone: e.target.value })}
                  className="h-9"
                  placeholder="+1 (555) 123-4567"
                />
              </div>
              <div className="md:col-span-2">
                <Label className="text-xs">Main Email</Label>
                <Input
                  value={profile.main_email}
                  onChange={(e) => setProfile({ ...profile, main_email: e.target.value })}
                  className="h-9"
                  placeholder="info@example.com"
                />
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* People */}
        <AccordionItem value="people" className="border rounded-lg px-4">
          <AccordionTrigger className="hover:no-underline">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-primary" />
              <span>People & Contacts</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-4 pt-2">
            {/* Primary Contact */}
            <div>
              <Label className="text-xs font-medium text-muted-foreground mb-2 block">Primary Contact</Label>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                <Input
                  value={profile.contact_name}
                  onChange={(e) => setProfile({ ...profile, contact_name: e.target.value })}
                  className="h-9"
                  placeholder="Name"
                />
                <Input
                  value={profile.contact_email}
                  onChange={(e) => setProfile({ ...profile, contact_email: e.target.value })}
                  className="h-9"
                  placeholder="Email"
                />
                <Input
                  value={profile.contact_phone}
                  onChange={(e) => setProfile({ ...profile, contact_phone: e.target.value })}
                  className="h-9"
                  placeholder="Phone"
                />
              </div>
            </div>

            {/* Technical Contact */}
            <div>
              <Label className="text-xs font-medium text-muted-foreground mb-2 block">Technical/Web Contact</Label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                <Input
                  value={profile.technical_contact_name}
                  onChange={(e) => setProfile({ ...profile, technical_contact_name: e.target.value })}
                  className="h-9"
                  placeholder="Name"
                />
                <Input
                  value={profile.technical_contact_email}
                  onChange={(e) => setProfile({ ...profile, technical_contact_email: e.target.value })}
                  className="h-9"
                  placeholder="Email"
                />
              </div>
            </div>

            {/* Team Members */}
            <div>
              <Label className="text-xs font-medium text-muted-foreground mb-2 block">Other Team Members</Label>
              {profile.team_members.length > 0 && (
                <div className="space-y-2 mb-2">
                  {profile.team_members.map((member, idx) => (
                    <div key={idx} className="flex items-center gap-2 p-2 bg-muted/50 rounded-md">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium">{member.name}</span>
                      {member.role && <Badge variant="secondary" className="text-xs">{member.role}</Badge>}
                      {member.email && <span className="text-xs text-muted-foreground">{member.email}</span>}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 ml-auto"
                        onClick={() => removeTeamMember(idx)}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
              <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                <Input
                  value={newTeamMember.name}
                  onChange={(e) => setNewTeamMember({ ...newTeamMember, name: e.target.value })}
                  className="h-8 text-sm"
                  placeholder="Name"
                />
                <Input
                  value={newTeamMember.role}
                  onChange={(e) => setNewTeamMember({ ...newTeamMember, role: e.target.value })}
                  className="h-8 text-sm"
                  placeholder="Role"
                />
                <Input
                  value={newTeamMember.email}
                  onChange={(e) => setNewTeamMember({ ...newTeamMember, email: e.target.value })}
                  className="h-8 text-sm"
                  placeholder="Email"
                />
                <Input
                  value={newTeamMember.phone}
                  onChange={(e) => setNewTeamMember({ ...newTeamMember, phone: e.target.value })}
                  className="h-8 text-sm"
                  placeholder="Phone"
                />
                <Button size="sm" variant="outline" onClick={addTeamMember} className="h-8">
                  <Plus className="h-3 w-3" />
                </Button>
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Goals */}
        <AccordionItem value="goals" className="border rounded-lg px-4">
          <AccordionTrigger className="hover:no-underline">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-primary" />
              <span>Goals & Outcomes</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-3 pt-2">
            <div>
              <Label className="text-xs">Primary Goal</Label>
              <Select
                value={profile.primary_goal}
                onValueChange={(v) => setProfile({ ...profile, primary_goal: v })}
              >
                <SelectTrigger className="h-9">
                  <SelectValue placeholder="Select primary goal" />
                </SelectTrigger>
                <SelectContent>
                  {GOAL_OPTIONS.map((g) => (
                    <SelectItem key={g} value={g}>{g}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Secondary Goals</Label>
              <div className="flex flex-wrap gap-1 mb-2">
                {profile.secondary_goals.map((g) => (
                  <Badge key={g} variant="secondary" className="cursor-pointer" onClick={() => removeSecondaryGoal(g)}>
                    {g} <X className="h-3 w-3 ml-1" />
                  </Badge>
                ))}
              </div>
              <div className="flex gap-2">
                <Select value={newGoal} onValueChange={setNewGoal}>
                  <SelectTrigger className="h-8 flex-1">
                    <SelectValue placeholder="Add goal" />
                  </SelectTrigger>
                  <SelectContent>
                    {GOAL_OPTIONS.filter(g => g !== profile.primary_goal && !profile.secondary_goals.includes(g)).map((g) => (
                      <SelectItem key={g} value={g}>{g}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button size="sm" variant="outline" onClick={addSecondaryGoal} className="h-8">
                  <Plus className="h-3 w-3" />
                </Button>
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Products/Tier */}
        <AccordionItem value="products" className="border rounded-lg px-4">
          <AccordionTrigger className="hover:no-underline">
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-primary" />
              <span>Products & Tier</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-3 pt-2">
            <div>
              <Label className="text-xs">Current Tier</Label>
              <Select
                value={profile.current_tier}
                onValueChange={(v) => setProfile({ ...profile, current_tier: v })}
              >
                <SelectTrigger className="h-9">
                  <SelectValue placeholder="Select tier" />
                </SelectTrigger>
                <SelectContent>
                  {TIER_OPTIONS.map((t) => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Products Purchased</Label>
              <div className="flex flex-wrap gap-1">
                {profile.products_purchased.map((p, idx) => (
                  <Badge key={idx} variant="outline">{p}</Badge>
                ))}
                {profile.products_purchased.length === 0 && (
                  <span className="text-xs text-muted-foreground">No products yet</span>
                )}
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Preferences */}
        <AccordionItem value="preferences" className="border rounded-lg px-4">
          <AccordionTrigger className="hover:no-underline">
            <div className="flex items-center gap-2">
              <Settings2 className="h-4 w-4 text-primary" />
              <span>Preferences</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-3 pt-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Preferred Tone</Label>
                <Select
                  value={profile.preferred_tone}
                  onValueChange={(v) => setProfile({ ...profile, preferred_tone: v })}
                >
                  <SelectTrigger className="h-9">
                    <SelectValue placeholder="Select tone" />
                  </SelectTrigger>
                  <SelectContent>
                    {TONE_OPTIONS.map((t) => (
                      <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Languages</Label>
                <div className="flex flex-wrap gap-1 mb-1">
                  {profile.languages.map((l) => (
                    <Badge key={l} variant="secondary" className="cursor-pointer text-xs" onClick={() => removeLanguage(l)}>
                      {l} <X className="h-2 w-2 ml-1" />
                    </Badge>
                  ))}
                </div>
                <div className="flex gap-1">
                  <Input
                    value={newLanguage}
                    onChange={(e) => setNewLanguage(e.target.value)}
                    className="h-8 text-sm flex-1"
                    placeholder="Add language"
                    onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addLanguage())}
                  />
                  <Button size="sm" variant="outline" onClick={addLanguage} className="h-8">
                    <Plus className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <Label className="text-xs flex items-center gap-1"><Clock className="h-3 w-3" /> Hours Start</Label>
                <Input
                  type="time"
                  value={profile.business_hours.start}
                  onChange={(e) => setProfile({ 
                    ...profile, 
                    business_hours: { ...profile.business_hours, start: e.target.value } 
                  })}
                  className="h-9"
                />
              </div>
              <div>
                <Label className="text-xs">Hours End</Label>
                <Input
                  type="time"
                  value={profile.business_hours.end}
                  onChange={(e) => setProfile({ 
                    ...profile, 
                    business_hours: { ...profile.business_hours, end: e.target.value } 
                  })}
                  className="h-9"
                />
              </div>
              <div>
                <Label className="text-xs">Timezone</Label>
                <Input
                  value={profile.business_hours.timezone}
                  onChange={(e) => setProfile({ 
                    ...profile, 
                    business_hours: { ...profile.business_hours, timezone: e.target.value } 
                  })}
                  className="h-9"
                  placeholder="America/New_York"
                />
              </div>
            </div>
            <div>
              <Label className="text-xs">Preferred Greeting</Label>
              <Textarea
                value={profile.preferred_greeting}
                onChange={(e) => setProfile({ ...profile, preferred_greeting: e.target.value })}
                className="min-h-[60px]"
                placeholder="How the agent should greet this client's customers"
              />
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Technical */}
        <AccordionItem value="technical" className="border rounded-lg px-4">
          <AccordionTrigger className="hover:no-underline">
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-primary" />
              <span>Technical Details</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-3 pt-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Website Platform</Label>
                <Select
                  value={profile.website_platform}
                  onValueChange={(v) => setProfile({ ...profile, website_platform: v })}
                >
                  <SelectTrigger className="h-9">
                    <SelectValue placeholder="Select platform" />
                  </SelectTrigger>
                  <SelectContent>
                    {WEBSITE_PLATFORMS.map((p) => (
                      <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Who Manages the Site?</Label>
                <Input
                  value={profile.site_manager}
                  onChange={(e) => setProfile({ ...profile, site_manager: e.target.value })}
                  className="h-9"
                  placeholder="In-house, Agency name, Freelancer"
                />
              </div>
            </div>
            <div>
              <Label className="text-xs">DNS/Hosting Notes</Label>
              <Textarea
                value={profile.dns_hosting_notes}
                onChange={(e) => setProfile({ ...profile, dns_hosting_notes: e.target.value })}
                className="min-h-[60px]"
                placeholder="Any notes about DNS, hosting, or technical setup"
              />
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Client Notes */}
        <AccordionItem value="notes" className="border rounded-lg px-4">
          <AccordionTrigger className="hover:no-underline">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" />
              <span>Agent Notes</span>
              <Badge variant="secondary" className="text-xs ml-2">Auto-captured</Badge>
            </div>
          </AccordionTrigger>
          <AccordionContent className="space-y-3 pt-2">
            <ClientNotesSection agentId={agentId} />
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}

// Sub-component for displaying client notes
function ClientNotesSection({ agentId }: { agentId: string }) {
  const { data: notes, isLoading } = useQuery({
    queryKey: ["client_notes", agentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("client_notes")
        .select("*")
        .eq("agent_id", agentId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!agentId,
  });

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'objection': return <AlertCircle className="h-3 w-3 text-orange-500" />;
      case 'idea': return <Lightbulb className="h-3 w-3 text-yellow-500" />;
      case 'opportunity': return <Target className="h-3 w-3 text-green-500" />;
      case 'pain_point': return <AlertCircle className="h-3 w-3 text-red-500" />;
      case 'preference': return <Settings2 className="h-3 w-3 text-blue-500" />;
      default: return <MessageSquare className="h-3 w-3 text-muted-foreground" />;
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'objection': return 'bg-orange-500/10 text-orange-700 dark:text-orange-400';
      case 'idea': return 'bg-yellow-500/10 text-yellow-700 dark:text-yellow-400';
      case 'opportunity': return 'bg-green-500/10 text-green-700 dark:text-green-400';
      case 'pain_point': return 'bg-red-500/10 text-red-700 dark:text-red-400';
      case 'preference': return 'bg-blue-500/10 text-blue-700 dark:text-blue-400';
      default: return 'bg-muted';
    }
  };

  if (isLoading) {
    return <div className="text-sm text-muted-foreground">Loading notes...</div>;
  }

  if (!notes || notes.length === 0) {
    return (
      <div className="text-center py-6 text-muted-foreground">
        <MessageSquare className="h-8 w-8 mx-auto mb-2 opacity-50" />
        <p className="text-sm">No notes captured yet</p>
        <p className="text-xs mt-1">Notes are automatically saved when the agent captures important information during conversations.</p>
      </div>
    );
  }

  return (
    <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2">
      {notes.map((note: any) => (
        <div key={note.id} className="p-3 rounded-lg border bg-card">
          <div className="flex items-start gap-2">
            {getCategoryIcon(note.category)}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <Badge variant="outline" className={`text-xs ${getCategoryColor(note.category)}`}>
                  {note.category}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  {new Date(note.created_at).toLocaleDateString()}
                </span>
              </div>
              <p className="text-sm">{note.text}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
