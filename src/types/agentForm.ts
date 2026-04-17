export interface AgentFormData {
  name: string;
  role: string;
  description: string;
  system_prompt: string;
  avatar_url: string;
  primary_color: string;
  secondary_color: string;
  glow_color: string;
  voice_provider: string;
  voice_name: string;
  context_fields: Array<{
    field_key: string;
    field_label: string;
    field_type: string;
    is_required: boolean;
  }>;
}
