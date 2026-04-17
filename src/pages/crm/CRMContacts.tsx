import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Users, Building, Mail, Phone, Globe, MapPin, CreditCard } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { format } from "date-fns";
import { useNavigate } from "react-router-dom";

export default function CRMContacts() {
  const [search, setSearch] = useState("");
  const navigate = useNavigate();

  const { data: profiles = [], isLoading } = useQuery({
    queryKey: ["crm-contacts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("client_profiles")
        .select("id, business_name, contact_name, contact_email, contact_phone, industry, location, website_url, current_tier, created_at, trial_status, avatar_url")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data || [];
    },
    refetchInterval: 30000,
  });

  const filtered = profiles.filter((p: any) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (
      p.business_name?.toLowerCase().includes(s) ||
      p.contact_name?.toLowerCase().includes(s) ||
      p.contact_email?.toLowerCase().includes(s) ||
      p.industry?.toLowerCase().includes(s)
    );
  });

  const tierColor: Record<string, string> = {
    starter: "bg-blue-500/20 text-blue-500 border-blue-500/30",
    foundation: "bg-cyan-500/20 text-cyan-500 border-cyan-500/30",
    essential: "bg-purple-500/20 text-purple-500 border-purple-500/30",
    growth: "bg-orange-500/20 text-orange-500 border-orange-500/30",
    pro: "bg-yellow-500/20 text-yellow-500 border-yellow-500/30",
    enterprise: "bg-red-500/20 text-red-500 border-red-500/30",
  };

  return (
    <div className="p-4 md:p-6 space-y-4 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold">Contacts</h1>
        <p className="text-sm text-muted-foreground">{filtered.length} client profiles</p>
      </div>

      <Input
        placeholder="Search contacts..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="max-w-md"
      />

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
        {isLoading && <p className="text-muted-foreground col-span-full text-center py-8">Loading...</p>}
        {!isLoading && filtered.length === 0 && (
          <p className="text-muted-foreground col-span-full text-center py-8">
            <Users className="h-8 w-8 mx-auto mb-2 opacity-40" />
            No contacts found.
          </p>
        )}
        {filtered.map((profile: any) => (
          <Card
            key={profile.id}
            className="overflow-hidden border-border/50 shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-lg)] hover:border-primary/30 transition-all cursor-pointer"
            onClick={() => navigate(`/admin/contacts/${profile.id}`)}
          >
            <div className="h-1 bg-gradient-to-r from-primary to-accent" />
            <div className="p-4">
              <div className="flex items-start gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-medium text-sm shrink-0">
                  {profile.contact_name?.charAt(0) || profile.business_name?.charAt(0) || "?"}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate">{profile.business_name || "Unnamed"}</p>
                  <p className="text-xs text-muted-foreground">{profile.contact_name}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  {profile.current_tier && (
                    <Badge variant="outline" className={`text-[10px] ${tierColor[profile.current_tier] || ""}`}>
                      <CreditCard className="h-2.5 w-2.5 mr-0.5" />
                      {profile.current_tier}
                    </Badge>
                  )}
                  {profile.trial_status && (
                    <Badge variant="outline" className="text-[10px]">{profile.trial_status}</Badge>
                  )}
                </div>
              </div>
              <div className="space-y-1 text-xs text-muted-foreground">
                {profile.contact_email && (
                  <p className="flex items-center gap-2">
                    <Mail className="h-3 w-3 shrink-0" />
                    <span className="truncate">{profile.contact_email}</span>
                  </p>
                )}
                {profile.contact_phone && (
                  <p className="flex items-center gap-2">
                    <Phone className="h-3 w-3 shrink-0" />
                    <span>{profile.contact_phone}</span>
                  </p>
                )}
                {profile.industry && (
                  <p className="flex items-center gap-2">
                    <Building className="h-3 w-3 shrink-0" /> {profile.industry}
                  </p>
                )}
              </div>
              <div className="flex items-center justify-between mt-3 pt-2 border-t border-border/30">
                <span className="text-[10px] text-muted-foreground">
                  Since {format(new Date(profile.created_at), "MMM d, yyyy")}
                </span>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
