import { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Loader2, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface GHLFieldMapperProps {
  agentId: string;
  integration: any;
  contextFields: any[];
}

const STANDARD_GHL_FIELDS = [
  { id: 'firstName', name: 'First Name' },
  { id: 'lastName', name: 'Last Name' },
  { id: 'email', name: 'Email' },
  { id: 'phone', name: 'Phone' },
  { id: 'address1', name: 'Address' },
  { id: 'city', name: 'City' },
  { id: 'state', name: 'State' },
  { id: 'postalCode', name: 'Postal Code' },
  { id: 'companyName', name: 'Company Name' },
  { id: 'website', name: 'Website' },
];

const AUTO_MAP_RULES: Record<string, string[]> = {
  firstName: ['first_name', 'firstname', 'name', 'customer_name'],
  lastName: ['last_name', 'lastname', 'surname'],
  email: ['email', 'email_address', 'customer_email'],
  phone: ['phone', 'phone_number', 'telephone', 'mobile', 'customer_phone'],
  companyName: ['company', 'company_name', 'business', 'business_name', 'business_type'],
  address1: ['address', 'street', 'address1'],
  city: ['city'],
  state: ['state', 'province'],
  postalCode: ['zip', 'zipcode', 'postal_code', 'postalcode'],
};

export default function GHLFieldMapper({ agentId, integration, contextFields }: GHLFieldMapperProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [mappings, setMappings] = useState<Record<string, string>>(
    integration?.contact_field_mappings || {}
  );

  // Fetch custom fields from GHL
  const { data: ghlFields, isLoading: loadingFields } = useQuery({
    queryKey: ["ghl-custom-fields", agentId],
    queryFn: async () => {
      if (!integration?.api_key || !integration?.location_id) return { standardFields: STANDARD_GHL_FIELDS, customFields: [] };
      
      const { data, error } = await supabase.functions.invoke("fetch-ghl-custom-fields", {
        body: { apiKey: integration.api_key, locationId: integration.location_id },
      });
      if (error) throw error;
      return data;
    },
    enabled: !!integration?.api_key && !!integration?.location_id,
  });

  const allGhlFields = [
    ...(ghlFields?.standardFields || STANDARD_GHL_FIELDS),
    ...(ghlFields?.customFields || []),
  ];

  const saveMappingsMutation = useMutation({
    mutationFn: async () => {
      if (!integration?.id) {
        throw new Error("Integration not configured");
      }
      
      const { error } = await supabase
        .from("ghl_integrations")
        .update({ contact_field_mappings: mappings })
        .eq("id", integration.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ghl-integration", agentId] });
      toast({
        title: "Mappings Saved",
        description: "Field mappings have been updated",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error Saving",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleAutoMap = () => {
    const newMappings: Record<string, string> = {};
    
    contextFields.forEach(field => {
      const key = field.field_key.toLowerCase();
      
      for (const [ghlField, patterns] of Object.entries(AUTO_MAP_RULES)) {
        if (patterns.some(pattern => key.includes(pattern) || pattern.includes(key))) {
          newMappings[field.field_key] = ghlField;
          break;
        }
      }
    });
    
    setMappings(newMappings);
    toast({
      title: "Auto-Mapped Fields",
      description: `Mapped ${Object.keys(newMappings).length} fields automatically`,
    });
  };

  const updateMapping = (contextFieldKey: string, ghlFieldId: string) => {
    setMappings(prev => ({
      ...prev,
      [contextFieldKey]: ghlFieldId === "none" ? "" : ghlFieldId,
    }));
  };

  if (!integration?.api_key) {
    return (
      <Card className="p-6">
        <div className="text-center py-8 text-muted-foreground">
          Please configure your GHL connection first
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Field Mapping</h2>
          <p className="text-sm text-muted-foreground">
            Map your agent's context fields to GoHighLevel contact fields
          </p>
        </div>
        <Button variant="outline" onClick={handleAutoMap}>
          <Wand2 className="h-4 w-4 mr-2" />
          Auto-Map Fields
        </Button>
      </div>

      {loadingFields ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : contextFields.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          No context fields configured for this agent
        </div>
      ) : (
        <div className="space-y-4">
          {contextFields.map((field) => (
            <div key={field.id} className="flex items-center gap-4 p-3 rounded-lg bg-muted/30">
              <div className="flex-1">
                <Label className="font-medium">{field.field_label}</Label>
                <p className="text-xs text-muted-foreground">{field.field_key}</p>
              </div>
              
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
              
              <div className="flex-1">
                <Select
                  value={mappings[field.field_key] || "none"}
                  onValueChange={(value) => updateMapping(field.field_key, value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select GHL field" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">-- Don't sync --</SelectItem>
                    <SelectItem value="_separator_standard" disabled className="font-semibold text-xs">
                      Standard Fields
                    </SelectItem>
                    {STANDARD_GHL_FIELDS.map((ghlField) => (
                      <SelectItem key={ghlField.id} value={ghlField.id}>
                        {ghlField.name}
                      </SelectItem>
                    ))}
                    {ghlFields?.customFields?.length > 0 && (
                      <>
                        <SelectItem value="_separator_custom" disabled className="font-semibold text-xs">
                          Custom Fields
                        </SelectItem>
                        {ghlFields.customFields.map((ghlField: any) => (
                          <SelectItem key={ghlField.id} value={ghlField.fieldKey}>
                            {ghlField.name}
                          </SelectItem>
                        ))}
                      </>
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex justify-end gap-3 pt-4 border-t">
        <Button
          onClick={() => saveMappingsMutation.mutate()}
          disabled={saveMappingsMutation.isPending}
        >
          {saveMappingsMutation.isPending ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Saving...
            </>
          ) : (
            "Save Mappings"
          )}
        </Button>
      </div>
    </Card>
  );
}
