export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      activities: {
        Row: {
          activity_type: string
          body: string | null
          channel: string | null
          client_profile_id: string | null
          created_at: string
          deal_id: string | null
          direction: string | null
          id: string
          lead_id: string | null
          metadata: Json | null
          performed_by: string | null
          subject: string | null
        }
        Insert: {
          activity_type: string
          body?: string | null
          channel?: string | null
          client_profile_id?: string | null
          created_at?: string
          deal_id?: string | null
          direction?: string | null
          id?: string
          lead_id?: string | null
          metadata?: Json | null
          performed_by?: string | null
          subject?: string | null
        }
        Update: {
          activity_type?: string
          body?: string | null
          channel?: string | null
          client_profile_id?: string | null
          created_at?: string
          deal_id?: string | null
          direction?: string | null
          id?: string
          lead_id?: string | null
          metadata?: Json | null
          performed_by?: string | null
          subject?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "activities_client_profile_id_fkey"
            columns: ["client_profile_id"]
            isOneToOne: false
            referencedRelation: "client_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_notifications: {
        Row: {
          created_at: string
          dismissed: boolean | null
          entity_id: string | null
          entity_type: string | null
          id: string
          is_read: boolean | null
          message: string | null
          metadata: Json | null
          read_at: string | null
          severity: string
          title: string
          type: string
        }
        Insert: {
          created_at?: string
          dismissed?: boolean | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          is_read?: boolean | null
          message?: string | null
          metadata?: Json | null
          read_at?: string | null
          severity?: string
          title: string
          type: string
        }
        Update: {
          created_at?: string
          dismissed?: boolean | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          is_read?: boolean | null
          message?: string | null
          metadata?: Json | null
          read_at?: string | null
          severity?: string
          title?: string
          type?: string
        }
        Relationships: []
      }
      agent_advanced_settings: {
        Row: {
          agent_id: string | null
          audio_format: string | null
          audio_recording_enabled: boolean | null
          auto_latency_mode: boolean | null
          barge_in_enabled: boolean | null
          barge_in_grace_ms: number | null
          created_at: string | null
          first_message: string | null
          first_message_mode: string | null
          greeting_delay_ms: number | null
          hipaa_compliant: boolean | null
          id: string
          keypad_actions: Json | null
          keypad_input_enabled: boolean | null
          max_call_duration_seconds: number | null
          max_tokens: number | null
          silence_timeout_seconds: number | null
          sms_enabled: boolean | null
          sms_follow_up_template: string | null
          start_speaking_plan: Json | null
          stop_speaking_plan: Json | null
          temperature: number | null
          transcript_logging_enabled: boolean | null
          updated_at: string | null
          vad_silence_threshold_ms: number | null
          video_recording_enabled: boolean | null
          voicemail_detection_enabled: boolean | null
          voicemail_message: string | null
        }
        Insert: {
          agent_id?: string | null
          audio_format?: string | null
          audio_recording_enabled?: boolean | null
          auto_latency_mode?: boolean | null
          barge_in_enabled?: boolean | null
          barge_in_grace_ms?: number | null
          created_at?: string | null
          first_message?: string | null
          first_message_mode?: string | null
          greeting_delay_ms?: number | null
          hipaa_compliant?: boolean | null
          id?: string
          keypad_actions?: Json | null
          keypad_input_enabled?: boolean | null
          max_call_duration_seconds?: number | null
          max_tokens?: number | null
          silence_timeout_seconds?: number | null
          sms_enabled?: boolean | null
          sms_follow_up_template?: string | null
          start_speaking_plan?: Json | null
          stop_speaking_plan?: Json | null
          temperature?: number | null
          transcript_logging_enabled?: boolean | null
          updated_at?: string | null
          vad_silence_threshold_ms?: number | null
          video_recording_enabled?: boolean | null
          voicemail_detection_enabled?: boolean | null
          voicemail_message?: string | null
        }
        Update: {
          agent_id?: string | null
          audio_format?: string | null
          audio_recording_enabled?: boolean | null
          auto_latency_mode?: boolean | null
          barge_in_enabled?: boolean | null
          barge_in_grace_ms?: number | null
          created_at?: string | null
          first_message?: string | null
          first_message_mode?: string | null
          greeting_delay_ms?: number | null
          hipaa_compliant?: boolean | null
          id?: string
          keypad_actions?: Json | null
          keypad_input_enabled?: boolean | null
          max_call_duration_seconds?: number | null
          max_tokens?: number | null
          silence_timeout_seconds?: number | null
          sms_enabled?: boolean | null
          sms_follow_up_template?: string | null
          start_speaking_plan?: Json | null
          stop_speaking_plan?: Json | null
          temperature?: number | null
          transcript_logging_enabled?: boolean | null
          updated_at?: string | null
          vad_silence_threshold_ms?: number | null
          video_recording_enabled?: boolean | null
          voicemail_detection_enabled?: boolean | null
          voicemail_message?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agent_advanced_settings_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: true
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_advanced_settings_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: true
            referencedRelation: "personality_card_full"
            referencedColumns: ["agent_id"]
          },
        ]
      }
      agent_behavior_profiles: {
        Row: {
          created_at: string | null
          description: string | null
          field_priority_order: string[] | null
          id: string
          name: string
          tone_mode: string | null
          tool_usage_template: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          field_priority_order?: string[] | null
          id?: string
          name: string
          tone_mode?: string | null
          tool_usage_template: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          field_priority_order?: string[] | null
          id?: string
          name?: string
          tone_mode?: string | null
          tool_usage_template?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      agent_functions: {
        Row: {
          agent_id: string | null
          auto_trigger: boolean | null
          created_at: string | null
          description: string
          display_name: string
          execution_count: number | null
          function_type: string | null
          ghl_action: string | null
          ghl_location_id: string | null
          id: string
          is_active: boolean | null
          last_executed_at: string | null
          name: string
          parameters_schema: Json
          requires_confirmation: boolean | null
          trigger_phrases: string[] | null
          updated_at: string | null
          webhook_headers: Json | null
          webhook_method: string | null
          webhook_url: string | null
        }
        Insert: {
          agent_id?: string | null
          auto_trigger?: boolean | null
          created_at?: string | null
          description: string
          display_name: string
          execution_count?: number | null
          function_type?: string | null
          ghl_action?: string | null
          ghl_location_id?: string | null
          id?: string
          is_active?: boolean | null
          last_executed_at?: string | null
          name: string
          parameters_schema?: Json
          requires_confirmation?: boolean | null
          trigger_phrases?: string[] | null
          updated_at?: string | null
          webhook_headers?: Json | null
          webhook_method?: string | null
          webhook_url?: string | null
        }
        Update: {
          agent_id?: string | null
          auto_trigger?: boolean | null
          created_at?: string | null
          description?: string
          display_name?: string
          execution_count?: number | null
          function_type?: string | null
          ghl_action?: string | null
          ghl_location_id?: string | null
          id?: string
          is_active?: boolean | null
          last_executed_at?: string | null
          name?: string
          parameters_schema?: Json
          requires_confirmation?: boolean | null
          trigger_phrases?: string[] | null
          updated_at?: string | null
          webhook_headers?: Json | null
          webhook_method?: string | null
          webhook_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agent_functions_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_functions_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "personality_card_full"
            referencedColumns: ["agent_id"]
          },
        ]
      }
      agent_spaces: {
        Row: {
          agent_id: string
          created_at: string
          id: string
          role: string
          space_id: string
        }
        Insert: {
          agent_id: string
          created_at?: string
          id?: string
          role?: string
          space_id: string
        }
        Update: {
          agent_id?: string
          created_at?: string
          id?: string
          role?: string
          space_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_spaces_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_spaces_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "personality_card_full"
            referencedColumns: ["agent_id"]
          },
          {
            foreignKeyName: "agent_spaces_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      agents: {
        Row: {
          agent_type: string
          avatar_url: string | null
          behavior_profile_id: string | null
          context_keys: string[] | null
          created_at: string | null
          description: string | null
          feature_priority: number | null
          glow_color: string | null
          id: string
          is_active: boolean | null
          is_featured: boolean | null
          is_public: boolean | null
          is_solutions_showcase: boolean | null
          name: string
          operator_notify_phone: string | null
          owner_id: string | null
          personality_description: string | null
          personality_traits: string[] | null
          phone_routing_config: Json | null
          primary_color: string | null
          role: string
          secondary_color: string | null
          sms_notifications_enabled: boolean | null
          solutions_priority: number | null
          system_prompt: string
          template_slug: string | null
          updated_at: string | null
          voice_intro_url: string | null
          voice_name: string | null
        }
        Insert: {
          agent_type?: string
          avatar_url?: string | null
          behavior_profile_id?: string | null
          context_keys?: string[] | null
          created_at?: string | null
          description?: string | null
          feature_priority?: number | null
          glow_color?: string | null
          id?: string
          is_active?: boolean | null
          is_featured?: boolean | null
          is_public?: boolean | null
          is_solutions_showcase?: boolean | null
          name: string
          operator_notify_phone?: string | null
          owner_id?: string | null
          personality_description?: string | null
          personality_traits?: string[] | null
          phone_routing_config?: Json | null
          primary_color?: string | null
          role: string
          secondary_color?: string | null
          sms_notifications_enabled?: boolean | null
          solutions_priority?: number | null
          system_prompt: string
          template_slug?: string | null
          updated_at?: string | null
          voice_intro_url?: string | null
          voice_name?: string | null
        }
        Update: {
          agent_type?: string
          avatar_url?: string | null
          behavior_profile_id?: string | null
          context_keys?: string[] | null
          created_at?: string | null
          description?: string | null
          feature_priority?: number | null
          glow_color?: string | null
          id?: string
          is_active?: boolean | null
          is_featured?: boolean | null
          is_public?: boolean | null
          is_solutions_showcase?: boolean | null
          name?: string
          operator_notify_phone?: string | null
          owner_id?: string | null
          personality_description?: string | null
          personality_traits?: string[] | null
          phone_routing_config?: Json | null
          primary_color?: string | null
          role?: string
          secondary_color?: string | null
          sms_notifications_enabled?: boolean | null
          solutions_priority?: number | null
          system_prompt?: string
          template_slug?: string | null
          updated_at?: string | null
          voice_intro_url?: string | null
          voice_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agents_behavior_profile_id_fkey"
            columns: ["behavior_profile_id"]
            isOneToOne: false
            referencedRelation: "agent_behavior_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      analysis_config: {
        Row: {
          agent_id: string | null
          created_at: string | null
          custom_analysis_prompts: Json | null
          id: string
          sentiment_tracking: boolean | null
          success_criteria: string | null
          success_eval_enabled: boolean | null
          success_rubric: Json | null
          summary_enabled: boolean | null
          summary_prompt: string | null
          updated_at: string | null
        }
        Insert: {
          agent_id?: string | null
          created_at?: string | null
          custom_analysis_prompts?: Json | null
          id?: string
          sentiment_tracking?: boolean | null
          success_criteria?: string | null
          success_eval_enabled?: boolean | null
          success_rubric?: Json | null
          summary_enabled?: boolean | null
          summary_prompt?: string | null
          updated_at?: string | null
        }
        Update: {
          agent_id?: string | null
          created_at?: string | null
          custom_analysis_prompts?: Json | null
          id?: string
          sentiment_tracking?: boolean | null
          success_criteria?: string | null
          success_eval_enabled?: boolean | null
          success_rubric?: Json | null
          summary_enabled?: boolean | null
          summary_prompt?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "analysis_config_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: true
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "analysis_config_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: true
            referencedRelation: "personality_card_full"
            referencedColumns: ["agent_id"]
          },
        ]
      }
      appointments: {
        Row: {
          appointment_type: string | null
          canceled_at: string | null
          client_profile_id: string | null
          confirmed_at: string | null
          created_at: string
          deal_id: string | null
          description: string | null
          end_time: string
          google_event_id: string | null
          id: string
          lead_id: string | null
          location: string | null
          meeting_url: string | null
          no_show: boolean | null
          notes: string | null
          reminder_sent: boolean | null
          reminder_sent_at: string | null
          start_time: string
          status: string
          timezone: string | null
          title: string
          updated_at: string
        }
        Insert: {
          appointment_type?: string | null
          canceled_at?: string | null
          client_profile_id?: string | null
          confirmed_at?: string | null
          created_at?: string
          deal_id?: string | null
          description?: string | null
          end_time: string
          google_event_id?: string | null
          id?: string
          lead_id?: string | null
          location?: string | null
          meeting_url?: string | null
          no_show?: boolean | null
          notes?: string | null
          reminder_sent?: boolean | null
          reminder_sent_at?: string | null
          start_time: string
          status?: string
          timezone?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          appointment_type?: string | null
          canceled_at?: string | null
          client_profile_id?: string | null
          confirmed_at?: string | null
          created_at?: string
          deal_id?: string | null
          description?: string | null
          end_time?: string
          google_event_id?: string | null
          id?: string
          lead_id?: string | null
          location?: string | null
          meeting_url?: string | null
          no_show?: boolean | null
          notes?: string | null
          reminder_sent?: boolean | null
          reminder_sent_at?: string | null
          start_time?: string
          status?: string
          timezone?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointments_client_profile_id_fkey"
            columns: ["client_profile_id"]
            isOneToOne: false
            referencedRelation: "client_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      approval_patterns: {
        Row: {
          agent_id: string | null
          avg_approved_confidence: number | null
          avg_rejected_confidence: number | null
          category: Database["public"]["Enums"]["knowledge_category"] | null
          id: string
          last_updated: string | null
          total_approved: number | null
          total_edited: number | null
          total_rejected: number | null
        }
        Insert: {
          agent_id?: string | null
          avg_approved_confidence?: number | null
          avg_rejected_confidence?: number | null
          category?: Database["public"]["Enums"]["knowledge_category"] | null
          id?: string
          last_updated?: string | null
          total_approved?: number | null
          total_edited?: number | null
          total_rejected?: number | null
        }
        Update: {
          agent_id?: string | null
          avg_approved_confidence?: number | null
          avg_rejected_confidence?: number | null
          category?: Database["public"]["Enums"]["knowledge_category"] | null
          id?: string
          last_updated?: string | null
          total_approved?: number | null
          total_edited?: number | null
          total_rejected?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "approval_patterns_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approval_patterns_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "personality_card_full"
            referencedColumns: ["agent_id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          created_at: string
          details: Json | null
          entity_id: string | null
          entity_name: string | null
          entity_type: string | null
          id: string
          ip_address: string | null
          user_email: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_name?: string | null
          entity_type?: string | null
          id?: string
          ip_address?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_name?: string | null
          entity_type?: string | null
          id?: string
          ip_address?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      avatar_profiles: {
        Row: {
          age_range: string | null
          gender_tendency: string | null
          id: string
          job_title_analog: string | null
          operation_id: string
          personality_traits: string[] | null
          vibe: string[] | null
          voice_style: string[] | null
        }
        Insert: {
          age_range?: string | null
          gender_tendency?: string | null
          id?: string
          job_title_analog?: string | null
          operation_id: string
          personality_traits?: string[] | null
          vibe?: string[] | null
          voice_style?: string[] | null
        }
        Update: {
          age_range?: string | null
          gender_tendency?: string | null
          id?: string
          job_title_analog?: string | null
          operation_id?: string
          personality_traits?: string[] | null
          vibe?: string[] | null
          voice_style?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "avatar_profiles_operation_id_fkey"
            columns: ["operation_id"]
            isOneToOne: true
            referencedRelation: "dashboard_cost"
            referencedColumns: ["operation_id"]
          },
          {
            foreignKeyName: "avatar_profiles_operation_id_fkey"
            columns: ["operation_id"]
            isOneToOne: true
            referencedRelation: "dashboard_health"
            referencedColumns: ["operation_id"]
          },
          {
            foreignKeyName: "avatar_profiles_operation_id_fkey"
            columns: ["operation_id"]
            isOneToOne: true
            referencedRelation: "operations"
            referencedColumns: ["id"]
          },
        ]
      }
      bb_contacts: {
        Row: {
          chat_guid: string | null
          client_profile_id: string | null
          created_at: string
          display_name: string | null
          id: string
          last_message_at: string | null
          phone: string
          updated_at: string
          voice_mode_until: string | null
        }
        Insert: {
          chat_guid?: string | null
          client_profile_id?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          last_message_at?: string | null
          phone: string
          updated_at?: string
          voice_mode_until?: string | null
        }
        Update: {
          chat_guid?: string | null
          client_profile_id?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          last_message_at?: string | null
          phone?: string
          updated_at?: string
          voice_mode_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bb_contacts_client_profile_id_fkey"
            columns: ["client_profile_id"]
            isOneToOne: false
            referencedRelation: "client_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      bb_conversation_messages: {
        Row: {
          client_profile_id: string | null
          content: string
          created_at: string
          id: string
          inbound_message_id: string | null
          metadata: Json | null
          role: string
          sender_phone: string | null
          thread_id: string
        }
        Insert: {
          client_profile_id?: string | null
          content: string
          created_at?: string
          id?: string
          inbound_message_id?: string | null
          metadata?: Json | null
          role: string
          sender_phone?: string | null
          thread_id: string
        }
        Update: {
          client_profile_id?: string | null
          content?: string
          created_at?: string
          id?: string
          inbound_message_id?: string | null
          metadata?: Json | null
          role?: string
          sender_phone?: string | null
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bb_conversation_messages_client_profile_id_fkey"
            columns: ["client_profile_id"]
            isOneToOne: false
            referencedRelation: "client_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bb_conversation_messages_inbound_message_id_fkey"
            columns: ["inbound_message_id"]
            isOneToOne: false
            referencedRelation: "inbound_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      bb_reply_config: {
        Row: {
          created_at: string
          enabled: boolean
          id: string
          max_history_messages: number
          model: string
          provider: string
          system_prompt: string
          updated_at: string
          voice_id: string | null
          voice_memo_enabled: boolean | null
        }
        Insert: {
          created_at?: string
          enabled?: boolean
          id?: string
          max_history_messages?: number
          model?: string
          provider?: string
          system_prompt?: string
          updated_at?: string
          voice_id?: string | null
          voice_memo_enabled?: boolean | null
        }
        Update: {
          created_at?: string
          enabled?: boolean
          id?: string
          max_history_messages?: number
          model?: string
          provider?: string
          system_prompt?: string
          updated_at?: string
          voice_id?: string | null
          voice_memo_enabled?: boolean | null
        }
        Relationships: []
      }
      business_pages: {
        Row: {
          about_content: string | null
          about_headline: string | null
          agent_id: string | null
          business_name: string
          contact_address: string | null
          contact_email: string | null
          contact_form_enabled: boolean | null
          contact_phone: string | null
          created_at: string
          cta_button_color: string | null
          cta_button_radius: string | null
          cta_button_style: string | null
          favicon_url: string | null
          font_family: string | null
          footer_text: string | null
          hero_cta_text: string | null
          hero_cta_url: string | null
          hero_headline: string | null
          hero_image_opacity: number | null
          hero_image_size: number | null
          hero_image_url: string | null
          hero_subheadline: string | null
          id: string
          is_published: boolean
          logo_height: number | null
          logo_url: string | null
          meta_description: string | null
          meta_title: string | null
          og_image_url: string | null
          primary_color: string | null
          schema_markup: Json | null
          secondary_color: string | null
          services: Json | null
          show_name_in_header: boolean | null
          show_powered_badge: boolean | null
          show_team_photos: boolean | null
          slug: string
          social_links: Json | null
          space_id: string | null
          team_members: Json | null
          theme_mode: string
          updated_at: string
        }
        Insert: {
          about_content?: string | null
          about_headline?: string | null
          agent_id?: string | null
          business_name: string
          contact_address?: string | null
          contact_email?: string | null
          contact_form_enabled?: boolean | null
          contact_phone?: string | null
          created_at?: string
          cta_button_color?: string | null
          cta_button_radius?: string | null
          cta_button_style?: string | null
          favicon_url?: string | null
          font_family?: string | null
          footer_text?: string | null
          hero_cta_text?: string | null
          hero_cta_url?: string | null
          hero_headline?: string | null
          hero_image_opacity?: number | null
          hero_image_size?: number | null
          hero_image_url?: string | null
          hero_subheadline?: string | null
          id?: string
          is_published?: boolean
          logo_height?: number | null
          logo_url?: string | null
          meta_description?: string | null
          meta_title?: string | null
          og_image_url?: string | null
          primary_color?: string | null
          schema_markup?: Json | null
          secondary_color?: string | null
          services?: Json | null
          show_name_in_header?: boolean | null
          show_powered_badge?: boolean | null
          show_team_photos?: boolean | null
          slug: string
          social_links?: Json | null
          space_id?: string | null
          team_members?: Json | null
          theme_mode?: string
          updated_at?: string
        }
        Update: {
          about_content?: string | null
          about_headline?: string | null
          agent_id?: string | null
          business_name?: string
          contact_address?: string | null
          contact_email?: string | null
          contact_form_enabled?: boolean | null
          contact_phone?: string | null
          created_at?: string
          cta_button_color?: string | null
          cta_button_radius?: string | null
          cta_button_style?: string | null
          favicon_url?: string | null
          font_family?: string | null
          footer_text?: string | null
          hero_cta_text?: string | null
          hero_cta_url?: string | null
          hero_headline?: string | null
          hero_image_opacity?: number | null
          hero_image_size?: number | null
          hero_image_url?: string | null
          hero_subheadline?: string | null
          id?: string
          is_published?: boolean
          logo_height?: number | null
          logo_url?: string | null
          meta_description?: string | null
          meta_title?: string | null
          og_image_url?: string | null
          primary_color?: string | null
          schema_markup?: Json | null
          secondary_color?: string | null
          services?: Json | null
          show_name_in_header?: boolean | null
          show_powered_badge?: boolean | null
          show_team_photos?: boolean | null
          slug?: string
          social_links?: Json | null
          space_id?: string | null
          team_members?: Json | null
          theme_mode?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_pages_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_pages_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "personality_card_full"
            referencedColumns: ["agent_id"]
          },
          {
            foreignKeyName: "business_pages_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      call_analysis: {
        Row: {
          agent_id: string | null
          analyzed_at: string | null
          buying_signals: string[] | null
          conversation_id: string | null
          created_at: string | null
          customer_type: string | null
          duration_seconds: number | null
          ghl_payload: Json | null
          ghl_ready: boolean | null
          ghl_tags: string[] | null
          id: string
          items_learned: Json | null
          key_questions: string[] | null
          objections: string[] | null
          outcome: Database["public"]["Enums"]["call_outcome"] | null
          pain_points: string[] | null
          raw_analysis: Json | null
          sentiment: Database["public"]["Enums"]["sentiment_type"] | null
          successful_patterns: string[] | null
          topics_discussed: string[] | null
        }
        Insert: {
          agent_id?: string | null
          analyzed_at?: string | null
          buying_signals?: string[] | null
          conversation_id?: string | null
          created_at?: string | null
          customer_type?: string | null
          duration_seconds?: number | null
          ghl_payload?: Json | null
          ghl_ready?: boolean | null
          ghl_tags?: string[] | null
          id?: string
          items_learned?: Json | null
          key_questions?: string[] | null
          objections?: string[] | null
          outcome?: Database["public"]["Enums"]["call_outcome"] | null
          pain_points?: string[] | null
          raw_analysis?: Json | null
          sentiment?: Database["public"]["Enums"]["sentiment_type"] | null
          successful_patterns?: string[] | null
          topics_discussed?: string[] | null
        }
        Update: {
          agent_id?: string | null
          analyzed_at?: string | null
          buying_signals?: string[] | null
          conversation_id?: string | null
          created_at?: string | null
          customer_type?: string | null
          duration_seconds?: number | null
          ghl_payload?: Json | null
          ghl_ready?: boolean | null
          ghl_tags?: string[] | null
          id?: string
          items_learned?: Json | null
          key_questions?: string[] | null
          objections?: string[] | null
          outcome?: Database["public"]["Enums"]["call_outcome"] | null
          pain_points?: string[] | null
          raw_analysis?: Json | null
          sentiment?: Database["public"]["Enums"]["sentiment_type"] | null
          successful_patterns?: string[] | null
          topics_discussed?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "call_analysis_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_analysis_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "personality_card_full"
            referencedColumns: ["agent_id"]
          },
          {
            foreignKeyName: "call_analysis_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      call_diagnostics: {
        Row: {
          agent_id: string | null
          client_timestamp: string | null
          created_at: string
          event_data: Json | null
          event_type: string
          id: string
          session_id: string
        }
        Insert: {
          agent_id?: string | null
          client_timestamp?: string | null
          created_at?: string
          event_data?: Json | null
          event_type: string
          id?: string
          session_id: string
        }
        Update: {
          agent_id?: string | null
          client_timestamp?: string | null
          created_at?: string
          event_data?: Json | null
          event_type?: string
          id?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "call_diagnostics_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_diagnostics_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "personality_card_full"
            referencedColumns: ["agent_id"]
          },
        ]
      }
      call_events: {
        Row: {
          call_id: string | null
          created_at: string | null
          details: Json | null
          event_type: string
          id: string
          session_id: string
        }
        Insert: {
          call_id?: string | null
          created_at?: string | null
          details?: Json | null
          event_type: string
          id?: string
          session_id: string
        }
        Update: {
          call_id?: string | null
          created_at?: string | null
          details?: Json | null
          event_type?: string
          id?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "call_events_call_id_fkey"
            columns: ["call_id"]
            isOneToOne: false
            referencedRelation: "calls"
            referencedColumns: ["id"]
          },
        ]
      }
      call_operator_messages: {
        Row: {
          acknowledged: boolean | null
          call_id: string
          created_at: string
          id: string
          message: string
          sent_by: string | null
        }
        Insert: {
          acknowledged?: boolean | null
          call_id: string
          created_at?: string
          id?: string
          message: string
          sent_by?: string | null
        }
        Update: {
          acknowledged?: boolean | null
          call_id?: string
          created_at?: string
          id?: string
          message?: string
          sent_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "call_operator_messages_call_id_fkey"
            columns: ["call_id"]
            isOneToOne: false
            referencedRelation: "calls"
            referencedColumns: ["id"]
          },
        ]
      }
      call_optimizations: {
        Row: {
          change_description: string
          change_details: Json
          change_type: string
          created_at: string | null
          hypothesis: string | null
          id: string
          improvement: number | null
          result_template_id: string
          score_after: number | null
          score_before: number | null
          source_template_id: string
          status: string
        }
        Insert: {
          change_description: string
          change_details: Json
          change_type: string
          created_at?: string | null
          hypothesis?: string | null
          id?: string
          improvement?: number | null
          result_template_id: string
          score_after?: number | null
          score_before?: number | null
          source_template_id: string
          status?: string
        }
        Update: {
          change_description?: string
          change_details?: Json
          change_type?: string
          created_at?: string | null
          hypothesis?: string | null
          id?: string
          improvement?: number | null
          result_template_id?: string
          score_after?: number | null
          score_before?: number | null
          source_template_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "call_optimizations_result_template_id_fkey"
            columns: ["result_template_id"]
            isOneToOne: false
            referencedRelation: "call_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_optimizations_source_template_id_fkey"
            columns: ["source_template_id"]
            isOneToOne: false
            referencedRelation: "call_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      call_shield_calls: {
        Row: {
          ai_summary: string | null
          blocked: boolean | null
          caller_name: string | null
          caller_phone: string | null
          created_at: string | null
          decision: string | null
          duration_seconds: number | null
          ended_at: string | null
          id: string
          intent: string | null
          opt_out_delivered: boolean | null
          provider_call_sid: string | null
          sentiment: string | null
          shield_user_id: string
          started_at: string | null
          status: string | null
          transcript: Json | null
        }
        Insert: {
          ai_summary?: string | null
          blocked?: boolean | null
          caller_name?: string | null
          caller_phone?: string | null
          created_at?: string | null
          decision?: string | null
          duration_seconds?: number | null
          ended_at?: string | null
          id?: string
          intent?: string | null
          opt_out_delivered?: boolean | null
          provider_call_sid?: string | null
          sentiment?: string | null
          shield_user_id: string
          started_at?: string | null
          status?: string | null
          transcript?: Json | null
        }
        Update: {
          ai_summary?: string | null
          blocked?: boolean | null
          caller_name?: string | null
          caller_phone?: string | null
          created_at?: string | null
          decision?: string | null
          duration_seconds?: number | null
          ended_at?: string | null
          id?: string
          intent?: string | null
          opt_out_delivered?: boolean | null
          provider_call_sid?: string | null
          sentiment?: string | null
          shield_user_id?: string
          started_at?: string | null
          status?: string | null
          transcript?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "call_shield_calls_shield_user_id_fkey"
            columns: ["shield_user_id"]
            isOneToOne: false
            referencedRelation: "call_shield_users"
            referencedColumns: ["id"]
          },
        ]
      }
      call_shield_users: {
        Row: {
          created_at: string | null
          custom_instructions: string | null
          forwarding_number: string | null
          greeting_name: string | null
          id: string
          is_active: boolean | null
          provider: string | null
          provider_number: string | null
          shield_active: boolean | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          custom_instructions?: string | null
          forwarding_number?: string | null
          greeting_name?: string | null
          id?: string
          is_active?: boolean | null
          provider?: string | null
          provider_number?: string | null
          shield_active?: boolean | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          custom_instructions?: string | null
          forwarding_number?: string | null
          greeting_name?: string | null
          id?: string
          is_active?: boolean | null
          provider?: string | null
          provider_number?: string | null
          shield_active?: boolean | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      call_template_cues: {
        Row: {
          content: string
          created_at: string
          cue_type: string
          id: string
          is_active: boolean
          label: string
          phase: string
          position: number
          template_id: string
          updated_at: string
        }
        Insert: {
          content: string
          created_at?: string
          cue_type?: string
          id?: string
          is_active?: boolean
          label: string
          phase: string
          position?: number
          template_id: string
          updated_at?: string
        }
        Update: {
          content?: string
          created_at?: string
          cue_type?: string
          id?: string
          is_active?: boolean
          label?: string
          phase?: string
          position?: number
          template_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "call_template_cues_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "call_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      call_template_fields: {
        Row: {
          display_order: number
          field_key: string
          field_label: string
          field_type: string | null
          icon_name: string | null
          id: string
          is_during_call: boolean | null
          is_required: boolean | null
          phase: string | null
          priority_order: number | null
          question_prompt: string | null
          template_id: string
          weight: number | null
        }
        Insert: {
          display_order: number
          field_key: string
          field_label: string
          field_type?: string | null
          icon_name?: string | null
          id?: string
          is_during_call?: boolean | null
          is_required?: boolean | null
          phase?: string | null
          priority_order?: number | null
          question_prompt?: string | null
          template_id: string
          weight?: number | null
        }
        Update: {
          display_order?: number
          field_key?: string
          field_label?: string
          field_type?: string | null
          icon_name?: string | null
          id?: string
          is_during_call?: boolean | null
          is_required?: boolean | null
          phase?: string | null
          priority_order?: number | null
          question_prompt?: string | null
          template_id?: string
          weight?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "call_template_fields_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "call_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      call_template_packages: {
        Row: {
          created_at: string | null
          id: string
          industry_tags: string[] | null
          install_count: number | null
          is_published: boolean | null
          package_description: string | null
          package_name: string
          pinned_template_id: string | null
          price_monthly: number | null
          quality_threshold: number | null
          template_slug: string
          tier_required: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          industry_tags?: string[] | null
          install_count?: number | null
          is_published?: boolean | null
          package_description?: string | null
          package_name: string
          pinned_template_id?: string | null
          price_monthly?: number | null
          quality_threshold?: number | null
          template_slug: string
          tier_required?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          industry_tags?: string[] | null
          install_count?: number | null
          is_published?: boolean | null
          package_description?: string | null
          package_name?: string
          pinned_template_id?: string | null
          price_monthly?: number | null
          quality_threshold?: number | null
          template_slug?: string
          tier_required?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "call_template_packages_pinned_template_id_fkey"
            columns: ["pinned_template_id"]
            isOneToOne: false
            referencedRelation: "call_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      call_templates: {
        Row: {
          auto_optimize: boolean | null
          auto_optimize_config: Json | null
          conversion_rate: number | null
          created_at: string | null
          description: string | null
          id: string
          industry_tags: string[] | null
          name: string
          pacing: Json | null
          parent_id: string | null
          promoted_at: string | null
          quality_score: number | null
          slug: string
          status: string
          system_prompt: string
          test_run_count: number | null
          tone_cues: Json | null
          tool_config: Json | null
          updated_at: string | null
          version: number
        }
        Insert: {
          auto_optimize?: boolean | null
          auto_optimize_config?: Json | null
          conversion_rate?: number | null
          created_at?: string | null
          description?: string | null
          id?: string
          industry_tags?: string[] | null
          name: string
          pacing?: Json | null
          parent_id?: string | null
          promoted_at?: string | null
          quality_score?: number | null
          slug: string
          status?: string
          system_prompt: string
          test_run_count?: number | null
          tone_cues?: Json | null
          tool_config?: Json | null
          updated_at?: string | null
          version?: number
        }
        Update: {
          auto_optimize?: boolean | null
          auto_optimize_config?: Json | null
          conversion_rate?: number | null
          created_at?: string | null
          description?: string | null
          id?: string
          industry_tags?: string[] | null
          name?: string
          pacing?: Json | null
          parent_id?: string | null
          promoted_at?: string | null
          quality_score?: number | null
          slug?: string
          status?: string
          system_prompt?: string
          test_run_count?: number | null
          tone_cues?: Json | null
          tool_config?: Json | null
          updated_at?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "call_templates_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "call_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      call_test_runs: {
        Row: {
          avg_field_capture_seconds: number | null
          call_id: string | null
          completion_rate: number
          conversation_id: string | null
          conversion_score: number | null
          created_at: string | null
          diagnostics_summary: Json | null
          disconnections: number | null
          experiment_id: string | null
          experiment_type: string | null
          fields_captured: number
          fields_total: number
          graded_by: string | null
          id: string
          naturalness_feedback: Json | null
          naturalness_score: number | null
          per_field_timing: Json | null
          per_turn_analysis: Json | null
          quality_score: number | null
          recommendations: Json | null
          scenario_id: string | null
          status: string | null
          template_id: string
          template_snapshot: Json | null
          test_bot_profile_id: string | null
          test_caller_model: string | null
          test_tier: string | null
          thinking_timeouts: number | null
          total_duration_seconds: number | null
          transcript: Json | null
        }
        Insert: {
          avg_field_capture_seconds?: number | null
          call_id?: string | null
          completion_rate: number
          conversation_id?: string | null
          conversion_score?: number | null
          created_at?: string | null
          diagnostics_summary?: Json | null
          disconnections?: number | null
          experiment_id?: string | null
          experiment_type?: string | null
          fields_captured: number
          fields_total: number
          graded_by?: string | null
          id?: string
          naturalness_feedback?: Json | null
          naturalness_score?: number | null
          per_field_timing?: Json | null
          per_turn_analysis?: Json | null
          quality_score?: number | null
          recommendations?: Json | null
          scenario_id?: string | null
          status?: string | null
          template_id: string
          template_snapshot?: Json | null
          test_bot_profile_id?: string | null
          test_caller_model?: string | null
          test_tier?: string | null
          thinking_timeouts?: number | null
          total_duration_seconds?: number | null
          transcript?: Json | null
        }
        Update: {
          avg_field_capture_seconds?: number | null
          call_id?: string | null
          completion_rate?: number
          conversation_id?: string | null
          conversion_score?: number | null
          created_at?: string | null
          diagnostics_summary?: Json | null
          disconnections?: number | null
          experiment_id?: string | null
          experiment_type?: string | null
          fields_captured?: number
          fields_total?: number
          graded_by?: string | null
          id?: string
          naturalness_feedback?: Json | null
          naturalness_score?: number | null
          per_field_timing?: Json | null
          per_turn_analysis?: Json | null
          quality_score?: number | null
          recommendations?: Json | null
          scenario_id?: string | null
          status?: string | null
          template_id?: string
          template_snapshot?: Json | null
          test_bot_profile_id?: string | null
          test_caller_model?: string | null
          test_tier?: string | null
          thinking_timeouts?: number | null
          total_duration_seconds?: number | null
          transcript?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "call_test_runs_scenario_id_fkey"
            columns: ["scenario_id"]
            isOneToOne: false
            referencedRelation: "call_test_scenarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_test_runs_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "call_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_test_runs_test_bot_profile_id_fkey"
            columns: ["test_bot_profile_id"]
            isOneToOne: false
            referencedRelation: "test_bot_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      call_test_scenarios: {
        Row: {
          created_at: string | null
          difficulty: string
          expected_fields: string[] | null
          id: string
          is_active: boolean | null
          name: string
          persona_prompt: string
          tags: string[] | null
          test_bot_profile_id: string | null
          test_caller_config: Json | null
        }
        Insert: {
          created_at?: string | null
          difficulty: string
          expected_fields?: string[] | null
          id?: string
          is_active?: boolean | null
          name: string
          persona_prompt: string
          tags?: string[] | null
          test_bot_profile_id?: string | null
          test_caller_config?: Json | null
        }
        Update: {
          created_at?: string | null
          difficulty?: string
          expected_fields?: string[] | null
          id?: string
          is_active?: boolean | null
          name?: string
          persona_prompt?: string
          tags?: string[] | null
          test_bot_profile_id?: string | null
          test_caller_config?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "call_test_scenarios_test_bot_profile_id_fkey"
            columns: ["test_bot_profile_id"]
            isOneToOne: false
            referencedRelation: "test_bot_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      calls: {
        Row: {
          agent_id: string | null
          ai_summary: string | null
          answered_at: string | null
          call_control_id: string | null
          caller_email: string | null
          caller_name: string | null
          caller_phone: string | null
          caller_reason: string | null
          captured_data: Json | null
          conference_id: string | null
          created_at: string
          direction: string
          disposition: string | null
          duration_seconds: number | null
          ended_at: string | null
          forwarded_at: string | null
          forwarded_to: string | null
          id: string
          operator_call_control_id: string | null
          provider: string | null
          provider_call_sid: string | null
          recording_duration_seconds: number | null
          recording_url: string | null
          session_id: string | null
          space_id: string | null
          started_at: string
          status: string
          stream_sid: string | null
          test_run_id: string | null
          transcript: Json | null
          twilio_call_sid: string | null
          updated_at: string
        }
        Insert: {
          agent_id?: string | null
          ai_summary?: string | null
          answered_at?: string | null
          call_control_id?: string | null
          caller_email?: string | null
          caller_name?: string | null
          caller_phone?: string | null
          caller_reason?: string | null
          captured_data?: Json | null
          conference_id?: string | null
          created_at?: string
          direction?: string
          disposition?: string | null
          duration_seconds?: number | null
          ended_at?: string | null
          forwarded_at?: string | null
          forwarded_to?: string | null
          id?: string
          operator_call_control_id?: string | null
          provider?: string | null
          provider_call_sid?: string | null
          recording_duration_seconds?: number | null
          recording_url?: string | null
          session_id?: string | null
          space_id?: string | null
          started_at?: string
          status?: string
          stream_sid?: string | null
          test_run_id?: string | null
          transcript?: Json | null
          twilio_call_sid?: string | null
          updated_at?: string
        }
        Update: {
          agent_id?: string | null
          ai_summary?: string | null
          answered_at?: string | null
          call_control_id?: string | null
          caller_email?: string | null
          caller_name?: string | null
          caller_phone?: string | null
          caller_reason?: string | null
          captured_data?: Json | null
          conference_id?: string | null
          created_at?: string
          direction?: string
          disposition?: string | null
          duration_seconds?: number | null
          ended_at?: string | null
          forwarded_at?: string | null
          forwarded_to?: string | null
          id?: string
          operator_call_control_id?: string | null
          provider?: string | null
          provider_call_sid?: string | null
          recording_duration_seconds?: number | null
          recording_url?: string | null
          session_id?: string | null
          space_id?: string | null
          started_at?: string
          status?: string
          stream_sid?: string | null
          test_run_id?: string | null
          transcript?: Json | null
          twilio_call_sid?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "calls_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calls_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "personality_card_full"
            referencedColumns: ["agent_id"]
          },
          {
            foreignKeyName: "calls_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      client_agents: {
        Row: {
          agent_emoji: string | null
          agent_name: string
          agent_personality: string | null
          agent_role: string | null
          client_goals: Json | null
          client_preferences: Json | null
          id: string
          last_interaction: string
          promises_kept: number | null
          promises_made: number | null
          relationship_started: string
          total_conversations: number | null
          total_tasks_completed: number | null
          user_id: string
        }
        Insert: {
          agent_emoji?: string | null
          agent_name?: string
          agent_personality?: string | null
          agent_role?: string | null
          client_goals?: Json | null
          client_preferences?: Json | null
          id?: string
          last_interaction?: string
          promises_kept?: number | null
          promises_made?: number | null
          relationship_started?: string
          total_conversations?: number | null
          total_tasks_completed?: number | null
          user_id: string
        }
        Update: {
          agent_emoji?: string | null
          agent_name?: string
          agent_personality?: string | null
          agent_role?: string | null
          client_goals?: Json | null
          client_preferences?: Json | null
          id?: string
          last_interaction?: string
          promises_kept?: number | null
          promises_made?: number | null
          relationship_started?: string
          total_conversations?: number | null
          total_tasks_completed?: number | null
          user_id?: string
        }
        Relationships: []
      }
      client_calendar_events: {
        Row: {
          agent_id: string | null
          all_day: boolean
          created_at: string
          description: string | null
          end_at: string | null
          event_type: string
          external_id: string | null
          id: string
          location: string | null
          notes: string | null
          recurrence: string | null
          source: string
          start_at: string
          status: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          agent_id?: string | null
          all_day?: boolean
          created_at?: string
          description?: string | null
          end_at?: string | null
          event_type?: string
          external_id?: string | null
          id?: string
          location?: string | null
          notes?: string | null
          recurrence?: string | null
          source?: string
          start_at: string
          status?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          agent_id?: string | null
          all_day?: boolean
          created_at?: string
          description?: string | null
          end_at?: string | null
          event_type?: string
          external_id?: string | null
          id?: string
          location?: string | null
          notes?: string | null
          recurrence?: string | null
          source?: string
          start_at?: string
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_calendar_events_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "client_agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_calendar_events_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "dashboard_summary"
            referencedColumns: ["agent_id"]
          },
        ]
      }
      client_card_settings: {
        Row: {
          card_key: string
          id: string
          settings: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          card_key: string
          id?: string
          settings?: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          card_key?: string
          id?: string
          settings?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      client_commitments: {
        Row: {
          agent_id: string
          commitment_text: string
          delivered_at: string | null
          due_by: string | null
          id: string
          made_at: string
          made_in_conversation_id: string | null
          proof_links: string[] | null
          proof_text: string | null
          status: string
          task_id: string | null
        }
        Insert: {
          agent_id: string
          commitment_text: string
          delivered_at?: string | null
          due_by?: string | null
          id?: string
          made_at?: string
          made_in_conversation_id?: string | null
          proof_links?: string[] | null
          proof_text?: string | null
          status?: string
          task_id?: string | null
        }
        Update: {
          agent_id?: string
          commitment_text?: string
          delivered_at?: string | null
          due_by?: string | null
          id?: string
          made_at?: string
          made_in_conversation_id?: string | null
          proof_links?: string[] | null
          proof_text?: string | null
          status?: string
          task_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_commitments_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "client_agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_commitments_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "dashboard_summary"
            referencedColumns: ["agent_id"]
          },
          {
            foreignKeyName: "client_commitments_made_in_conversation_id_fkey"
            columns: ["made_in_conversation_id"]
            isOneToOne: false
            referencedRelation: "client_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_commitments_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "client_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      client_contacts: {
        Row: {
          agent_id: string | null
          anniversary: string | null
          avatar_url: string | null
          bio: string | null
          birthday: string | null
          city: string | null
          company: string | null
          country: string | null
          created_at: string
          dedup_key: string | null
          department: string | null
          do_not_contact: boolean | null
          email: string | null
          facebook_url: string | null
          first_name: string
          id: string
          industry: string | null
          instagram_handle: string | null
          job_title: string | null
          last_contacted_at: string | null
          last_name: string | null
          lead_score: number | null
          lead_status: string | null
          linkedin_url: string | null
          metadata: Json | null
          nickname: string | null
          notes: string | null
          phone: string | null
          preferred_contact_method: string | null
          prefix: string | null
          role: string | null
          source: string
          state: string | null
          street_address: string | null
          suffix: string | null
          tags: string[] | null
          tiktok_handle: string | null
          twitter_handle: string | null
          updated_at: string
          user_id: string
          website: string | null
          zip_code: string | null
        }
        Insert: {
          agent_id?: string | null
          anniversary?: string | null
          avatar_url?: string | null
          bio?: string | null
          birthday?: string | null
          city?: string | null
          company?: string | null
          country?: string | null
          created_at?: string
          dedup_key?: string | null
          department?: string | null
          do_not_contact?: boolean | null
          email?: string | null
          facebook_url?: string | null
          first_name: string
          id?: string
          industry?: string | null
          instagram_handle?: string | null
          job_title?: string | null
          last_contacted_at?: string | null
          last_name?: string | null
          lead_score?: number | null
          lead_status?: string | null
          linkedin_url?: string | null
          metadata?: Json | null
          nickname?: string | null
          notes?: string | null
          phone?: string | null
          preferred_contact_method?: string | null
          prefix?: string | null
          role?: string | null
          source?: string
          state?: string | null
          street_address?: string | null
          suffix?: string | null
          tags?: string[] | null
          tiktok_handle?: string | null
          twitter_handle?: string | null
          updated_at?: string
          user_id: string
          website?: string | null
          zip_code?: string | null
        }
        Update: {
          agent_id?: string | null
          anniversary?: string | null
          avatar_url?: string | null
          bio?: string | null
          birthday?: string | null
          city?: string | null
          company?: string | null
          country?: string | null
          created_at?: string
          dedup_key?: string | null
          department?: string | null
          do_not_contact?: boolean | null
          email?: string | null
          facebook_url?: string | null
          first_name?: string
          id?: string
          industry?: string | null
          instagram_handle?: string | null
          job_title?: string | null
          last_contacted_at?: string | null
          last_name?: string | null
          lead_score?: number | null
          lead_status?: string | null
          linkedin_url?: string | null
          metadata?: Json | null
          nickname?: string | null
          notes?: string | null
          phone?: string | null
          preferred_contact_method?: string | null
          prefix?: string | null
          role?: string | null
          source?: string
          state?: string | null
          street_address?: string | null
          suffix?: string | null
          tags?: string[] | null
          tiktok_handle?: string | null
          twitter_handle?: string | null
          updated_at?: string
          user_id?: string
          website?: string | null
          zip_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_contacts_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "client_agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_contacts_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "dashboard_summary"
            referencedColumns: ["agent_id"]
          },
        ]
      }
      client_conversations: {
        Row: {
          action_items: string[] | null
          agent_id: string
          channel: string | null
          client_profile_id: string | null
          conversation_date: string
          ended_at: string | null
          id: string
          key_decisions: string[] | null
          message_count: number | null
          messages: Json | null
          started_at: string
          summary: string | null
          tasks_extracted_count: number | null
          thread_id: string | null
          topics_discussed: string[] | null
        }
        Insert: {
          action_items?: string[] | null
          agent_id: string
          channel?: string | null
          client_profile_id?: string | null
          conversation_date: string
          ended_at?: string | null
          id?: string
          key_decisions?: string[] | null
          message_count?: number | null
          messages?: Json | null
          started_at?: string
          summary?: string | null
          tasks_extracted_count?: number | null
          thread_id?: string | null
          topics_discussed?: string[] | null
        }
        Update: {
          action_items?: string[] | null
          agent_id?: string
          channel?: string | null
          client_profile_id?: string | null
          conversation_date?: string
          ended_at?: string | null
          id?: string
          key_decisions?: string[] | null
          message_count?: number | null
          messages?: Json | null
          started_at?: string
          summary?: string | null
          tasks_extracted_count?: number | null
          thread_id?: string | null
          topics_discussed?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "client_conversations_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "client_agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_conversations_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "dashboard_summary"
            referencedColumns: ["agent_id"]
          },
          {
            foreignKeyName: "client_conversations_client_profile_id_fkey"
            columns: ["client_profile_id"]
            isOneToOne: false
            referencedRelation: "client_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      client_email_drafts: {
        Row: {
          attachments: Json | null
          bcc: string | null
          body: string
          cc: string | null
          client_profile_id: string | null
          created_at: string
          email_account_id: string | null
          id: string
          in_reply_to_message_id: string | null
          is_html: boolean | null
          source: string
          status: string
          subject: string
          to_email: string
          updated_at: string
          user_id: string
        }
        Insert: {
          attachments?: Json | null
          bcc?: string | null
          body?: string
          cc?: string | null
          client_profile_id?: string | null
          created_at?: string
          email_account_id?: string | null
          id?: string
          in_reply_to_message_id?: string | null
          is_html?: boolean | null
          source?: string
          status?: string
          subject?: string
          to_email?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          attachments?: Json | null
          bcc?: string | null
          body?: string
          cc?: string | null
          client_profile_id?: string | null
          created_at?: string
          email_account_id?: string | null
          id?: string
          in_reply_to_message_id?: string | null
          is_html?: boolean | null
          source?: string
          status?: string
          subject?: string
          to_email?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_email_drafts_client_profile_id_fkey"
            columns: ["client_profile_id"]
            isOneToOne: false
            referencedRelation: "client_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_email_drafts_email_account_id_fkey"
            columns: ["email_account_id"]
            isOneToOne: false
            referencedRelation: "email_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      client_emails: {
        Row: {
          agent_id: string | null
          body_preview: string | null
          client_profile_id: string | null
          created_at: string
          direction: string
          email_account_id: string | null
          external_id: string | null
          has_attachment: boolean | null
          id: string
          in_reply_to: string | null
          is_starred: boolean | null
          labels: string[] | null
          metadata: Json | null
          provider: string | null
          read_at: string | null
          recipient_email: string | null
          recipient_name: string | null
          related_conversation_id: string | null
          related_lead_id: string | null
          sender_email: string | null
          sender_name: string | null
          sent_at: string | null
          space_id: string | null
          status: string
          subject: string | null
          thread_id: string | null
          updated_at: string
        }
        Insert: {
          agent_id?: string | null
          body_preview?: string | null
          client_profile_id?: string | null
          created_at?: string
          direction?: string
          email_account_id?: string | null
          external_id?: string | null
          has_attachment?: boolean | null
          id?: string
          in_reply_to?: string | null
          is_starred?: boolean | null
          labels?: string[] | null
          metadata?: Json | null
          provider?: string | null
          read_at?: string | null
          recipient_email?: string | null
          recipient_name?: string | null
          related_conversation_id?: string | null
          related_lead_id?: string | null
          sender_email?: string | null
          sender_name?: string | null
          sent_at?: string | null
          space_id?: string | null
          status?: string
          subject?: string | null
          thread_id?: string | null
          updated_at?: string
        }
        Update: {
          agent_id?: string | null
          body_preview?: string | null
          client_profile_id?: string | null
          created_at?: string
          direction?: string
          email_account_id?: string | null
          external_id?: string | null
          has_attachment?: boolean | null
          id?: string
          in_reply_to?: string | null
          is_starred?: boolean | null
          labels?: string[] | null
          metadata?: Json | null
          provider?: string | null
          read_at?: string | null
          recipient_email?: string | null
          recipient_name?: string | null
          related_conversation_id?: string | null
          related_lead_id?: string | null
          sender_email?: string | null
          sender_name?: string | null
          sent_at?: string | null
          space_id?: string | null
          status?: string
          subject?: string | null
          thread_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_emails_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_emails_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "personality_card_full"
            referencedColumns: ["agent_id"]
          },
          {
            foreignKeyName: "client_emails_client_profile_id_fkey"
            columns: ["client_profile_id"]
            isOneToOne: false
            referencedRelation: "client_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_emails_email_account_id_fkey"
            columns: ["email_account_id"]
            isOneToOne: false
            referencedRelation: "email_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_emails_related_conversation_id_fkey"
            columns: ["related_conversation_id"]
            isOneToOne: false
            referencedRelation: "client_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_emails_related_lead_id_fkey"
            columns: ["related_lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_emails_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      client_engagement_dna: {
        Row: {
          agent_autonomy: string | null
          ai_comfort_level: string | null
          channel_priority: string[] | null
          client_profile_id: string | null
          communication_tone: string | null
          contact_days: string[] | null
          contact_frequency: string | null
          contact_time_end: string | null
          contact_time_start: string | null
          created_at: string
          decision_style: string | null
          energy_peak: string | null
          family_context: string | null
          focus_blocks: string | null
          id: string
          information_style: string | null
          meeting_load: string | null
          personality_type: string | null
          preferred_channel: string | null
          rapport_hooks: string[] | null
          timezone: string | null
          updated_at: string
          weekend_available: boolean | null
          work_schedule: string | null
        }
        Insert: {
          agent_autonomy?: string | null
          ai_comfort_level?: string | null
          channel_priority?: string[] | null
          client_profile_id?: string | null
          communication_tone?: string | null
          contact_days?: string[] | null
          contact_frequency?: string | null
          contact_time_end?: string | null
          contact_time_start?: string | null
          created_at?: string
          decision_style?: string | null
          energy_peak?: string | null
          family_context?: string | null
          focus_blocks?: string | null
          id?: string
          information_style?: string | null
          meeting_load?: string | null
          personality_type?: string | null
          preferred_channel?: string | null
          rapport_hooks?: string[] | null
          timezone?: string | null
          updated_at?: string
          weekend_available?: boolean | null
          work_schedule?: string | null
        }
        Update: {
          agent_autonomy?: string | null
          ai_comfort_level?: string | null
          channel_priority?: string[] | null
          client_profile_id?: string | null
          communication_tone?: string | null
          contact_days?: string[] | null
          contact_frequency?: string | null
          contact_time_end?: string | null
          contact_time_start?: string | null
          created_at?: string
          decision_style?: string | null
          energy_peak?: string | null
          family_context?: string | null
          focus_blocks?: string | null
          id?: string
          information_style?: string | null
          meeting_load?: string | null
          personality_type?: string | null
          preferred_channel?: string | null
          rapport_hooks?: string[] | null
          timezone?: string | null
          updated_at?: string
          weekend_available?: boolean | null
          work_schedule?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_engagement_dna_client_profile_id_fkey"
            columns: ["client_profile_id"]
            isOneToOne: true
            referencedRelation: "client_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      client_identity_entries: {
        Row: {
          client_profile_id: string | null
          created_at: string
          field_key: string
          field_value: string | null
          id: string
          section: string
          source: string | null
          updated_at: string
        }
        Insert: {
          client_profile_id?: string | null
          created_at?: string
          field_key: string
          field_value?: string | null
          id?: string
          section?: string
          source?: string | null
          updated_at?: string
        }
        Update: {
          client_profile_id?: string | null
          created_at?: string
          field_key?: string
          field_value?: string | null
          id?: string
          section?: string
          source?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_identity_entries_client_profile_id_fkey"
            columns: ["client_profile_id"]
            isOneToOne: false
            referencedRelation: "client_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      client_identity_history: {
        Row: {
          client_profile_id: string | null
          created_at: string
          field_key: string
          id: string
          new_value: string | null
          old_value: string | null
          source: string | null
        }
        Insert: {
          client_profile_id?: string | null
          created_at?: string
          field_key: string
          id?: string
          new_value?: string | null
          old_value?: string | null
          source?: string | null
        }
        Update: {
          client_profile_id?: string | null
          created_at?: string
          field_key?: string
          id?: string
          new_value?: string | null
          old_value?: string | null
          source?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_identity_history_client_profile_id_fkey"
            columns: ["client_profile_id"]
            isOneToOne: false
            referencedRelation: "client_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      client_identity_profile: {
        Row: {
          biggest_pain_point: string | null
          client_profile_id: string | null
          communication_style_notes: string | null
          company: string | null
          created_at: string
          display_name: string | null
          favorite_color: string | null
          id: string
          industry: string | null
          location: string | null
          personal_context: string | null
          photo_source: string | null
          photo_url: string | null
          role: string | null
          success_definition_90d: string | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          biggest_pain_point?: string | null
          client_profile_id?: string | null
          communication_style_notes?: string | null
          company?: string | null
          created_at?: string
          display_name?: string | null
          favorite_color?: string | null
          id?: string
          industry?: string | null
          location?: string | null
          personal_context?: string | null
          photo_source?: string | null
          photo_url?: string | null
          role?: string | null
          success_definition_90d?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          biggest_pain_point?: string | null
          client_profile_id?: string | null
          communication_style_notes?: string | null
          company?: string | null
          created_at?: string
          display_name?: string | null
          favorite_color?: string | null
          id?: string
          industry?: string | null
          location?: string | null
          personal_context?: string | null
          photo_source?: string | null
          photo_url?: string | null
          role?: string | null
          success_definition_90d?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_identity_profile_client_profile_id_fkey"
            columns: ["client_profile_id"]
            isOneToOne: true
            referencedRelation: "client_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      client_intake_documents: {
        Row: {
          client_profile_id: string | null
          extracted_content: string | null
          extracted_fields: Json | null
          extraction_error: string | null
          extraction_status: string | null
          file_name: string
          file_size: number | null
          file_type: string | null
          file_url: string | null
          folder_path: string
          id: string
          knowledge_doc_id: string | null
          processed_at: string | null
          summary: string | null
          uploaded_at: string
        }
        Insert: {
          client_profile_id?: string | null
          extracted_content?: string | null
          extracted_fields?: Json | null
          extraction_error?: string | null
          extraction_status?: string | null
          file_name: string
          file_size?: number | null
          file_type?: string | null
          file_url?: string | null
          folder_path?: string
          id?: string
          knowledge_doc_id?: string | null
          processed_at?: string | null
          summary?: string | null
          uploaded_at?: string
        }
        Update: {
          client_profile_id?: string | null
          extracted_content?: string | null
          extracted_fields?: Json | null
          extraction_error?: string | null
          extraction_status?: string | null
          file_name?: string
          file_size?: number | null
          file_type?: string | null
          file_url?: string | null
          folder_path?: string
          id?: string
          knowledge_doc_id?: string | null
          processed_at?: string | null
          summary?: string | null
          uploaded_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_intake_documents_client_profile_id_fkey"
            columns: ["client_profile_id"]
            isOneToOne: false
            referencedRelation: "client_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_intake_documents_knowledge_doc_id_fkey"
            columns: ["knowledge_doc_id"]
            isOneToOne: false
            referencedRelation: "knowledge_docs"
            referencedColumns: ["id"]
          },
        ]
      }
      client_memory: {
        Row: {
          agent_id: string
          content: string
          created_at: string
          id: string
          importance: number | null
          last_referenced: string | null
          learned_from_conversation_id: string | null
          memory_type: string
          tags: string[] | null
          title: string
        }
        Insert: {
          agent_id: string
          content: string
          created_at?: string
          id?: string
          importance?: number | null
          last_referenced?: string | null
          learned_from_conversation_id?: string | null
          memory_type: string
          tags?: string[] | null
          title: string
        }
        Update: {
          agent_id?: string
          content?: string
          created_at?: string
          id?: string
          importance?: number | null
          last_referenced?: string | null
          learned_from_conversation_id?: string | null
          memory_type?: string
          tags?: string[] | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_memory_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "client_agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_memory_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "dashboard_summary"
            referencedColumns: ["agent_id"]
          },
          {
            foreignKeyName: "client_memory_learned_from_conversation_id_fkey"
            columns: ["learned_from_conversation_id"]
            isOneToOne: false
            referencedRelation: "client_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      client_memory_entries: {
        Row: {
          access_count: number | null
          agent_id: string | null
          category: string | null
          client_profile_id: string
          confidence: number | null
          content: string
          created_at: string
          embedding: string | null
          id: string
          last_accessed: string | null
          media_metadata: Json | null
          media_url: string | null
          modality: string | null
          source: string | null
          tags: string[] | null
        }
        Insert: {
          access_count?: number | null
          agent_id?: string | null
          category?: string | null
          client_profile_id: string
          confidence?: number | null
          content: string
          created_at?: string
          embedding?: string | null
          id?: string
          last_accessed?: string | null
          media_metadata?: Json | null
          media_url?: string | null
          modality?: string | null
          source?: string | null
          tags?: string[] | null
        }
        Update: {
          access_count?: number | null
          agent_id?: string | null
          category?: string | null
          client_profile_id?: string
          confidence?: number | null
          content?: string
          created_at?: string
          embedding?: string | null
          id?: string
          last_accessed?: string | null
          media_metadata?: Json | null
          media_url?: string | null
          modality?: string | null
          source?: string | null
          tags?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "client_memory_entries_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_memory_entries_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "personality_card_full"
            referencedColumns: ["agent_id"]
          },
          {
            foreignKeyName: "client_memory_entries_client_profile_id_fkey"
            columns: ["client_profile_id"]
            isOneToOne: false
            referencedRelation: "client_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      client_notes: {
        Row: {
          agent_id: string | null
          category: string | null
          client_profile_id: string | null
          created_at: string
          id: string
          session_id: string | null
          source: string | null
          text: string
        }
        Insert: {
          agent_id?: string | null
          category?: string | null
          client_profile_id?: string | null
          created_at?: string
          id?: string
          session_id?: string | null
          source?: string | null
          text: string
        }
        Update: {
          agent_id?: string | null
          category?: string | null
          client_profile_id?: string | null
          created_at?: string
          id?: string
          session_id?: string | null
          source?: string | null
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_notes_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_notes_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "personality_card_full"
            referencedColumns: ["agent_id"]
          },
          {
            foreignKeyName: "client_notes_client_profile_id_fkey"
            columns: ["client_profile_id"]
            isOneToOne: false
            referencedRelation: "client_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      client_products: {
        Row: {
          activated_at: string | null
          agent_id: string
          client_profile_id: string | null
          created_at: string | null
          delivery_notes: string | null
          expires_at: string | null
          id: string
          product_id: string
          purchased_at: string | null
          setup_data: Json | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          activated_at?: string | null
          agent_id: string
          client_profile_id?: string | null
          created_at?: string | null
          delivery_notes?: string | null
          expires_at?: string | null
          id?: string
          product_id: string
          purchased_at?: string | null
          setup_data?: Json | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          activated_at?: string | null
          agent_id?: string
          client_profile_id?: string | null
          created_at?: string | null
          delivery_notes?: string | null
          expires_at?: string | null
          id?: string
          product_id?: string
          purchased_at?: string | null
          setup_data?: Json | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_products_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "client_agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_products_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "dashboard_summary"
            referencedColumns: ["agent_id"]
          },
          {
            foreignKeyName: "client_products_client_profile_id_fkey"
            columns: ["client_profile_id"]
            isOneToOne: false
            referencedRelation: "client_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_products_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "product_catalog"
            referencedColumns: ["id"]
          },
        ]
      }
      client_profiles: {
        Row: {
          address: string | null
          agent_id: string | null
          avatar_url: string | null
          brand_voice: string | null
          business_hours: Json | null
          business_name: string | null
          city: string | null
          communication_notes: string | null
          completion_percentage: number | null
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          conversion_date: string | null
          created_at: string
          current_tier: string | null
          dns_hosting_notes: string | null
          draft_profile: Json | null
          email: string | null
          enriched_at: string | null
          enrichment_data: Json | null
          enrichment_status: string | null
          facebook_url: string | null
          google_business_url: string | null
          google_data: Json | null
          has_technical_access: boolean | null
          id: string
          industry: string | null
          instagram_url: string | null
          intake_status: string | null
          intake_token: string
          key_facts: Json | null
          languages: string[] | null
          last_interaction_summary: string | null
          linkedin_data: Json | null
          linkedin_url: string | null
          location: string | null
          main_email: string | null
          main_phone: string | null
          metadata: Json | null
          next_best_action: string | null
          objections_noted: string[] | null
          onboarding_phase: string | null
          onboarding_started_at: string | null
          package_tier: string | null
          pain_points: string[] | null
          personal_context: string | null
          phone: string | null
          preferences: Json | null
          preferred_greeting: string | null
          preferred_tone: string | null
          primary_goal: string | null
          products_purchased: string[] | null
          profile_sources: Json | null
          purchase_history: Json | null
          role: string | null
          routing_preferences: Json | null
          secondary_goals: string[] | null
          services_offered: string[] | null
          signup_source: Database["public"]["Enums"]["signup_source"] | null
          signup_token: string | null
          site_generated_at: string | null
          site_manager: string | null
          site_slug: string | null
          site_url: string | null
          social_handles: Json | null
          special_offers: string | null
          state: string | null
          stripe_customer_id: string | null
          subscription_status: string | null
          success_definition: string | null
          team_members: Json | null
          technical_contact_email: string | null
          technical_contact_name: string | null
          tier_history: Json | null
          tiktok_url: string | null
          trial_end_date: string | null
          trial_start_date: string | null
          trial_started_at: string | null
          trial_status: Database["public"]["Enums"]["trial_status"] | null
          trigger_phrases: string[] | null
          twitter_url: string | null
          typical_customer_questions: string[] | null
          updated_at: string
          user_id: string | null
          voice_session_id: string | null
          voice_transcript: string | null
          website_platform: string | null
          website_url: string | null
          yelp_url: string | null
          youtube_url: string | null
          zip: string | null
        }
        Insert: {
          address?: string | null
          agent_id?: string | null
          avatar_url?: string | null
          brand_voice?: string | null
          business_hours?: Json | null
          business_name?: string | null
          city?: string | null
          communication_notes?: string | null
          completion_percentage?: number | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          conversion_date?: string | null
          created_at?: string
          current_tier?: string | null
          dns_hosting_notes?: string | null
          draft_profile?: Json | null
          email?: string | null
          enriched_at?: string | null
          enrichment_data?: Json | null
          enrichment_status?: string | null
          facebook_url?: string | null
          google_business_url?: string | null
          google_data?: Json | null
          has_technical_access?: boolean | null
          id?: string
          industry?: string | null
          instagram_url?: string | null
          intake_status?: string | null
          intake_token?: string
          key_facts?: Json | null
          languages?: string[] | null
          last_interaction_summary?: string | null
          linkedin_data?: Json | null
          linkedin_url?: string | null
          location?: string | null
          main_email?: string | null
          main_phone?: string | null
          metadata?: Json | null
          next_best_action?: string | null
          objections_noted?: string[] | null
          onboarding_phase?: string | null
          onboarding_started_at?: string | null
          package_tier?: string | null
          pain_points?: string[] | null
          personal_context?: string | null
          phone?: string | null
          preferences?: Json | null
          preferred_greeting?: string | null
          preferred_tone?: string | null
          primary_goal?: string | null
          products_purchased?: string[] | null
          profile_sources?: Json | null
          purchase_history?: Json | null
          role?: string | null
          routing_preferences?: Json | null
          secondary_goals?: string[] | null
          services_offered?: string[] | null
          signup_source?: Database["public"]["Enums"]["signup_source"] | null
          signup_token?: string | null
          site_generated_at?: string | null
          site_manager?: string | null
          site_slug?: string | null
          site_url?: string | null
          social_handles?: Json | null
          special_offers?: string | null
          state?: string | null
          stripe_customer_id?: string | null
          subscription_status?: string | null
          success_definition?: string | null
          team_members?: Json | null
          technical_contact_email?: string | null
          technical_contact_name?: string | null
          tier_history?: Json | null
          tiktok_url?: string | null
          trial_end_date?: string | null
          trial_start_date?: string | null
          trial_started_at?: string | null
          trial_status?: Database["public"]["Enums"]["trial_status"] | null
          trigger_phrases?: string[] | null
          twitter_url?: string | null
          typical_customer_questions?: string[] | null
          updated_at?: string
          user_id?: string | null
          voice_session_id?: string | null
          voice_transcript?: string | null
          website_platform?: string | null
          website_url?: string | null
          yelp_url?: string | null
          youtube_url?: string | null
          zip?: string | null
        }
        Update: {
          address?: string | null
          agent_id?: string | null
          avatar_url?: string | null
          brand_voice?: string | null
          business_hours?: Json | null
          business_name?: string | null
          city?: string | null
          communication_notes?: string | null
          completion_percentage?: number | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          conversion_date?: string | null
          created_at?: string
          current_tier?: string | null
          dns_hosting_notes?: string | null
          draft_profile?: Json | null
          email?: string | null
          enriched_at?: string | null
          enrichment_data?: Json | null
          enrichment_status?: string | null
          facebook_url?: string | null
          google_business_url?: string | null
          google_data?: Json | null
          has_technical_access?: boolean | null
          id?: string
          industry?: string | null
          instagram_url?: string | null
          intake_status?: string | null
          intake_token?: string
          key_facts?: Json | null
          languages?: string[] | null
          last_interaction_summary?: string | null
          linkedin_data?: Json | null
          linkedin_url?: string | null
          location?: string | null
          main_email?: string | null
          main_phone?: string | null
          metadata?: Json | null
          next_best_action?: string | null
          objections_noted?: string[] | null
          onboarding_phase?: string | null
          onboarding_started_at?: string | null
          package_tier?: string | null
          pain_points?: string[] | null
          personal_context?: string | null
          phone?: string | null
          preferences?: Json | null
          preferred_greeting?: string | null
          preferred_tone?: string | null
          primary_goal?: string | null
          products_purchased?: string[] | null
          profile_sources?: Json | null
          purchase_history?: Json | null
          role?: string | null
          routing_preferences?: Json | null
          secondary_goals?: string[] | null
          services_offered?: string[] | null
          signup_source?: Database["public"]["Enums"]["signup_source"] | null
          signup_token?: string | null
          site_generated_at?: string | null
          site_manager?: string | null
          site_slug?: string | null
          site_url?: string | null
          social_handles?: Json | null
          special_offers?: string | null
          state?: string | null
          stripe_customer_id?: string | null
          subscription_status?: string | null
          success_definition?: string | null
          team_members?: Json | null
          technical_contact_email?: string | null
          technical_contact_name?: string | null
          tier_history?: Json | null
          tiktok_url?: string | null
          trial_end_date?: string | null
          trial_start_date?: string | null
          trial_started_at?: string | null
          trial_status?: Database["public"]["Enums"]["trial_status"] | null
          trigger_phrases?: string[] | null
          twitter_url?: string | null
          typical_customer_questions?: string[] | null
          updated_at?: string
          user_id?: string | null
          voice_session_id?: string | null
          voice_transcript?: string | null
          website_platform?: string | null
          website_url?: string | null
          yelp_url?: string | null
          youtube_url?: string | null
          zip?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_profiles_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_profiles_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "personality_card_full"
            referencedColumns: ["agent_id"]
          },
        ]
      }
      client_soul_documents: {
        Row: {
          agent_id: string | null
          client_profile_id: string
          communication_style: Json | null
          completion_score: number | null
          core_promises: Json | null
          created_at: string | null
          document: Json | null
          generated_at: string | null
          generated_from: Json | null
          generation_model: string | null
          id: string
          interaction_count: number | null
          last_generated_at: string | null
          last_interaction_at: string | null
          learning_patterns: Json | null
          next_best_action: string | null
          personality_snapshot: Json | null
          proactive_actions_completed: number | null
          relationship_phase: string | null
          relationship_stage: string | null
          soul_essence: string | null
          token_cost: number | null
          updated_at: string | null
          user_id: string | null
          version: number | null
          visual_context: Json | null
        }
        Insert: {
          agent_id?: string | null
          client_profile_id: string
          communication_style?: Json | null
          completion_score?: number | null
          core_promises?: Json | null
          created_at?: string | null
          document?: Json | null
          generated_at?: string | null
          generated_from?: Json | null
          generation_model?: string | null
          id?: string
          interaction_count?: number | null
          last_generated_at?: string | null
          last_interaction_at?: string | null
          learning_patterns?: Json | null
          next_best_action?: string | null
          personality_snapshot?: Json | null
          proactive_actions_completed?: number | null
          relationship_phase?: string | null
          relationship_stage?: string | null
          soul_essence?: string | null
          token_cost?: number | null
          updated_at?: string | null
          user_id?: string | null
          version?: number | null
          visual_context?: Json | null
        }
        Update: {
          agent_id?: string | null
          client_profile_id?: string
          communication_style?: Json | null
          completion_score?: number | null
          core_promises?: Json | null
          created_at?: string | null
          document?: Json | null
          generated_at?: string | null
          generated_from?: Json | null
          generation_model?: string | null
          id?: string
          interaction_count?: number | null
          last_generated_at?: string | null
          last_interaction_at?: string | null
          learning_patterns?: Json | null
          next_best_action?: string | null
          personality_snapshot?: Json | null
          proactive_actions_completed?: number | null
          relationship_phase?: string | null
          relationship_stage?: string | null
          soul_essence?: string | null
          token_cost?: number | null
          updated_at?: string | null
          user_id?: string | null
          version?: number | null
          visual_context?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "client_soul_documents_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: true
            referencedRelation: "client_agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_soul_documents_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: true
            referencedRelation: "dashboard_summary"
            referencedColumns: ["agent_id"]
          },
          {
            foreignKeyName: "client_soul_documents_client_profile_id_fkey"
            columns: ["client_profile_id"]
            isOneToOne: false
            referencedRelation: "client_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      client_tasks: {
        Row: {
          agent_id: string
          category: string | null
          completed_at: string | null
          context: Json | null
          conversation_id: string | null
          created_at: string
          deliverables: string[] | null
          description: string | null
          goal_id: string | null
          id: string
          outcome: string | null
          owner: string | null
          priority: number | null
          sort_order: number | null
          source: string | null
          source_reference: string | null
          started_at: string | null
          status: string
          task_type: string | null
          title: string
          triaged_action: string | null
          triaged_at: string | null
          triaged_by: string | null
          waiting_on: string | null
        }
        Insert: {
          agent_id: string
          category?: string | null
          completed_at?: string | null
          context?: Json | null
          conversation_id?: string | null
          created_at?: string
          deliverables?: string[] | null
          description?: string | null
          goal_id?: string | null
          id?: string
          outcome?: string | null
          owner?: string | null
          priority?: number | null
          sort_order?: number | null
          source?: string | null
          source_reference?: string | null
          started_at?: string | null
          status?: string
          task_type?: string | null
          title: string
          triaged_action?: string | null
          triaged_at?: string | null
          triaged_by?: string | null
          waiting_on?: string | null
        }
        Update: {
          agent_id?: string
          category?: string | null
          completed_at?: string | null
          context?: Json | null
          conversation_id?: string | null
          created_at?: string
          deliverables?: string[] | null
          description?: string | null
          goal_id?: string | null
          id?: string
          outcome?: string | null
          owner?: string | null
          priority?: number | null
          sort_order?: number | null
          source?: string | null
          source_reference?: string | null
          started_at?: string | null
          status?: string
          task_type?: string | null
          title?: string
          triaged_action?: string | null
          triaged_at?: string | null
          triaged_by?: string | null
          waiting_on?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_tasks_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "client_agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_tasks_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "dashboard_summary"
            referencedColumns: ["agent_id"]
          },
          {
            foreignKeyName: "client_tasks_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "client_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      commitments: {
        Row: {
          agent_id: string
          commitment_text: string
          delivered_at: string | null
          due_by: string | null
          id: string
          made_at: string
          made_in_conversation_id: string | null
          proof_links: string[] | null
          proof_text: string | null
          status: string
          task_id: string | null
        }
        Insert: {
          agent_id: string
          commitment_text: string
          delivered_at?: string | null
          due_by?: string | null
          id?: string
          made_at?: string
          made_in_conversation_id?: string | null
          proof_links?: string[] | null
          proof_text?: string | null
          status?: string
          task_id?: string | null
        }
        Update: {
          agent_id?: string
          commitment_text?: string
          delivered_at?: string | null
          due_by?: string | null
          id?: string
          made_at?: string
          made_in_conversation_id?: string | null
          proof_links?: string[] | null
          proof_text?: string | null
          status?: string
          task_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "commitments_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "client_agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commitments_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "dashboard_summary"
            referencedColumns: ["agent_id"]
          },
          {
            foreignKeyName: "commitments_made_in_conversation_id_fkey"
            columns: ["made_in_conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      connected_tokens: {
        Row: {
          access_token: string
          client_profile_id: string | null
          created_at: string | null
          email: string | null
          expires_at: string | null
          id: string
          provider: string
          refresh_token: string | null
          scopes: string[] | null
          token_type: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          access_token: string
          client_profile_id?: string | null
          created_at?: string | null
          email?: string | null
          expires_at?: string | null
          id?: string
          provider: string
          refresh_token?: string | null
          scopes?: string[] | null
          token_type?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          access_token?: string
          client_profile_id?: string | null
          created_at?: string | null
          email?: string | null
          expires_at?: string | null
          id?: string
          provider?: string
          refresh_token?: string | null
          scopes?: string[] | null
          token_type?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "connected_tokens_client_profile_id_fkey"
            columns: ["client_profile_id"]
            isOneToOne: false
            referencedRelation: "client_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      context_fields: {
        Row: {
          agent_id: string | null
          created_at: string | null
          display_order: number | null
          field_key: string
          field_label: string
          field_type: string | null
          id: string
          is_required: boolean | null
        }
        Insert: {
          agent_id?: string | null
          created_at?: string | null
          display_order?: number | null
          field_key: string
          field_label: string
          field_type?: string | null
          id?: string
          is_required?: boolean | null
        }
        Update: {
          agent_id?: string | null
          created_at?: string | null
          display_order?: number | null
          field_key?: string
          field_label?: string
          field_type?: string | null
          id?: string
          is_required?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "context_fields_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "context_fields_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "personality_card_full"
            referencedColumns: ["agent_id"]
          },
        ]
      }
      conversation_analysis: {
        Row: {
          agent_id: string | null
          analyzed_at: string | null
          conversation_id: string | null
          custom_analysis: Json | null
          id: string
          sentiment_label: string | null
          sentiment_score: number | null
          structured_outputs: Json | null
          success_evaluation: string | null
          success_score: number | null
          summary: string | null
        }
        Insert: {
          agent_id?: string | null
          analyzed_at?: string | null
          conversation_id?: string | null
          custom_analysis?: Json | null
          id?: string
          sentiment_label?: string | null
          sentiment_score?: number | null
          structured_outputs?: Json | null
          success_evaluation?: string | null
          success_score?: number | null
          summary?: string | null
        }
        Update: {
          agent_id?: string | null
          analyzed_at?: string | null
          conversation_id?: string | null
          custom_analysis?: Json | null
          id?: string
          sentiment_label?: string | null
          sentiment_score?: number | null
          structured_outputs?: Json | null
          success_evaluation?: string | null
          success_score?: number | null
          summary?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conversation_analysis_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_analysis_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "personality_card_full"
            referencedColumns: ["agent_id"]
          },
          {
            foreignKeyName: "conversation_analysis_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      conversation_logs: {
        Row: {
          agent_id: string
          created_at: string
          ended_at: string | null
          id: string
          messages: Json
          session_id: string
          started_at: string
        }
        Insert: {
          agent_id: string
          created_at?: string
          ended_at?: string | null
          id?: string
          messages?: Json
          session_id: string
          started_at?: string
        }
        Update: {
          agent_id?: string
          created_at?: string
          ended_at?: string | null
          id?: string
          messages?: Json
          session_id?: string
          started_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_logs_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_logs_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "personality_card_full"
            referencedColumns: ["agent_id"]
          },
        ]
      }
      conversations: {
        Row: {
          agent_id: string | null
          context_data: Json | null
          created_at: string | null
          duration_seconds: number | null
          ended_at: string | null
          id: string
          session_id: string | null
          space_id: string | null
          status: string | null
          transcript: Json | null
        }
        Insert: {
          agent_id?: string | null
          context_data?: Json | null
          created_at?: string | null
          duration_seconds?: number | null
          ended_at?: string | null
          id?: string
          session_id?: string | null
          space_id?: string | null
          status?: string | null
          transcript?: Json | null
        }
        Update: {
          agent_id?: string | null
          context_data?: Json | null
          created_at?: string | null
          duration_seconds?: number | null
          ended_at?: string | null
          id?: string
          session_id?: string | null
          space_id?: string | null
          status?: string | null
          transcript?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "conversations_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "personality_card_full"
            referencedColumns: ["agent_id"]
          },
          {
            foreignKeyName: "conversations_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_stage_history: {
        Row: {
          changed_by: string | null
          created_at: string
          deal_id: string
          from_stage: string | null
          id: string
          notes: string | null
          to_stage: string
        }
        Insert: {
          changed_by?: string | null
          created_at?: string
          deal_id: string
          from_stage?: string | null
          id?: string
          notes?: string | null
          to_stage: string
        }
        Update: {
          changed_by?: string | null
          created_at?: string
          deal_id?: string
          from_stage?: string | null
          id?: string
          notes?: string | null
          to_stage?: string
        }
        Relationships: [
          {
            foreignKeyName: "deal_stage_history_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
        ]
      }
      deals: {
        Row: {
          actual_close_date: string | null
          assigned_to: string | null
          client_profile_id: string | null
          closed_at: string | null
          created_at: string
          currency: string | null
          expected_close_date: string | null
          id: string
          lead_id: string | null
          lost_reason: string | null
          metadata: Json | null
          notes: string | null
          pipeline: string | null
          probability: number | null
          source: string | null
          stage: string
          title: string
          updated_at: string
          value: number | null
        }
        Insert: {
          actual_close_date?: string | null
          assigned_to?: string | null
          client_profile_id?: string | null
          closed_at?: string | null
          created_at?: string
          currency?: string | null
          expected_close_date?: string | null
          id?: string
          lead_id?: string | null
          lost_reason?: string | null
          metadata?: Json | null
          notes?: string | null
          pipeline?: string | null
          probability?: number | null
          source?: string | null
          stage?: string
          title: string
          updated_at?: string
          value?: number | null
        }
        Update: {
          actual_close_date?: string | null
          assigned_to?: string | null
          client_profile_id?: string | null
          closed_at?: string | null
          created_at?: string
          currency?: string | null
          expected_close_date?: string | null
          id?: string
          lead_id?: string | null
          lost_reason?: string | null
          metadata?: Json | null
          notes?: string | null
          pipeline?: string | null
          probability?: number | null
          source?: string | null
          stage?: string
          title?: string
          updated_at?: string
          value?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "deals_client_profile_id_fkey"
            columns: ["client_profile_id"]
            isOneToOne: false
            referencedRelation: "client_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deals_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      design_config: {
        Row: {
          category: string
          created_at: string
          description: string | null
          id: string
          key: string
          updated_at: string
          value: Json
        }
        Insert: {
          category: string
          created_at?: string
          description?: string | null
          id?: string
          key: string
          updated_at?: string
          value: Json
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          key?: string
          updated_at?: string
          value?: Json
        }
        Relationships: []
      }
      email_account_spaces: {
        Row: {
          created_at: string | null
          email_account_id: string
          id: string
          space_id: string
        }
        Insert: {
          created_at?: string | null
          email_account_id: string
          id?: string
          space_id: string
        }
        Update: {
          created_at?: string | null
          email_account_id?: string
          id?: string
          space_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_account_spaces_email_account_id_fkey"
            columns: ["email_account_id"]
            isOneToOne: false
            referencedRelation: "email_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_account_spaces_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      email_accounts: {
        Row: {
          capabilities: Json | null
          connected_token_id: string | null
          created_at: string | null
          display_name: string | null
          email_address: string
          id: string
          is_default: boolean | null
          last_synced_at: string | null
          provider: string
          space_id: string | null
          sync_status: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          capabilities?: Json | null
          connected_token_id?: string | null
          created_at?: string | null
          display_name?: string | null
          email_address: string
          id?: string
          is_default?: boolean | null
          last_synced_at?: string | null
          provider: string
          space_id?: string | null
          sync_status?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          capabilities?: Json | null
          connected_token_id?: string | null
          created_at?: string | null
          display_name?: string | null
          email_address?: string
          id?: string
          is_default?: boolean | null
          last_synced_at?: string | null
          provider?: string
          space_id?: string | null
          sync_status?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_accounts_connected_token_id_fkey"
            columns: ["connected_token_id"]
            isOneToOne: false
            referencedRelation: "connected_tokens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_accounts_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      entity_tags: {
        Row: {
          applied_at: string
          applied_by: string | null
          entity_id: string
          entity_type: string
          id: string
          tag_id: string
        }
        Insert: {
          applied_at?: string
          applied_by?: string | null
          entity_id: string
          entity_type: string
          id?: string
          tag_id: string
        }
        Update: {
          applied_at?: string
          applied_by?: string | null
          entity_id?: string
          entity_type?: string
          id?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "entity_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
        ]
      }
      escalated_items: {
        Row: {
          client_profile_id: string
          conversation_context: Json | null
          created_at: string
          escalation_reason: string
          id: string
          original_message: string
          resolution: string | null
          resolution_message_id: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: string
          tier: number
          updated_at: string
        }
        Insert: {
          client_profile_id: string
          conversation_context?: Json | null
          created_at?: string
          escalation_reason?: string
          id?: string
          original_message: string
          resolution?: string | null
          resolution_message_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          tier?: number
          updated_at?: string
        }
        Update: {
          client_profile_id?: string
          conversation_context?: Json | null
          created_at?: string
          escalation_reason?: string
          id?: string
          original_message?: string
          resolution?: string | null
          resolution_message_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          tier?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "escalated_items_client_profile_id_fkey"
            columns: ["client_profile_id"]
            isOneToOne: false
            referencedRelation: "client_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      failed_webhooks: {
        Row: {
          created_at: string | null
          destination: string
          error_message: string | null
          id: string
          last_retry_at: string | null
          payload: Json
          retry_count: number | null
          status_code: number | null
        }
        Insert: {
          created_at?: string | null
          destination: string
          error_message?: string | null
          id?: string
          last_retry_at?: string | null
          payload: Json
          retry_count?: number | null
          status_code?: number | null
        }
        Update: {
          created_at?: string | null
          destination?: string
          error_message?: string | null
          id?: string
          last_retry_at?: string | null
          payload?: Json
          retry_count?: number | null
          status_code?: number | null
        }
        Relationships: []
      }
      forwarding_verifications: {
        Row: {
          agent_id: string | null
          business_phone: string
          carrier: string | null
          created_at: string
          dial_code_sent: boolean | null
          dial_code_sent_at: string | null
          failure_reason: string | null
          id: string
          provider: string | null
          provider_call_sid: string | null
          provider_number: string
          updated_at: string
          user_id: string
          verification_status: string
          verified_at: string | null
        }
        Insert: {
          agent_id?: string | null
          business_phone: string
          carrier?: string | null
          created_at?: string
          dial_code_sent?: boolean | null
          dial_code_sent_at?: string | null
          failure_reason?: string | null
          id?: string
          provider?: string | null
          provider_call_sid?: string | null
          provider_number: string
          updated_at?: string
          user_id: string
          verification_status?: string
          verified_at?: string | null
        }
        Update: {
          agent_id?: string | null
          business_phone?: string
          carrier?: string | null
          created_at?: string
          dial_code_sent?: boolean | null
          dial_code_sent_at?: string | null
          failure_reason?: string | null
          id?: string
          provider?: string | null
          provider_call_sid?: string | null
          provider_number?: string
          updated_at?: string
          user_id?: string
          verification_status?: string
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "forwarding_verifications_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "forwarding_verifications_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "personality_card_full"
            referencedColumns: ["agent_id"]
          },
        ]
      }
      function_executions: {
        Row: {
          agent_id: string | null
          conversation_id: string | null
          duration_ms: number | null
          error_message: string | null
          executed_at: string | null
          function_id: string | null
          id: string
          input_params: Json | null
          output_response: Json | null
          status: string | null
        }
        Insert: {
          agent_id?: string | null
          conversation_id?: string | null
          duration_ms?: number | null
          error_message?: string | null
          executed_at?: string | null
          function_id?: string | null
          id?: string
          input_params?: Json | null
          output_response?: Json | null
          status?: string | null
        }
        Update: {
          agent_id?: string | null
          conversation_id?: string | null
          duration_ms?: number | null
          error_message?: string | null
          executed_at?: string | null
          function_id?: string | null
          id?: string
          input_params?: Json | null
          output_response?: Json | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "function_executions_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "function_executions_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "personality_card_full"
            referencedColumns: ["agent_id"]
          },
          {
            foreignKeyName: "function_executions_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "function_executions_function_id_fkey"
            columns: ["function_id"]
            isOneToOne: false
            referencedRelation: "agent_functions"
            referencedColumns: ["id"]
          },
        ]
      }
      function_parameters: {
        Row: {
          created_at: string | null
          default_value: string | null
          description: string | null
          display_name: string
          display_order: number | null
          enum_values: string[] | null
          extraction_prompt: string | null
          function_id: string | null
          id: string
          is_required: boolean | null
          name: string
          param_type: string
        }
        Insert: {
          created_at?: string | null
          default_value?: string | null
          description?: string | null
          display_name: string
          display_order?: number | null
          enum_values?: string[] | null
          extraction_prompt?: string | null
          function_id?: string | null
          id?: string
          is_required?: boolean | null
          name: string
          param_type: string
        }
        Update: {
          created_at?: string | null
          default_value?: string | null
          description?: string | null
          display_name?: string
          display_order?: number | null
          enum_values?: string[] | null
          extraction_prompt?: string | null
          function_id?: string | null
          id?: string
          is_required?: boolean | null
          name?: string
          param_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "function_parameters_function_id_fkey"
            columns: ["function_id"]
            isOneToOne: false
            referencedRelation: "agent_functions"
            referencedColumns: ["id"]
          },
        ]
      }
      ghl_integrations: {
        Row: {
          agent_id: string | null
          api_key: string
          auto_tag_rules: Json | null
          contact_field_mappings: Json | null
          created_at: string | null
          default_pipeline_id: string | null
          default_tags: string[] | null
          enabled: boolean | null
          id: string
          last_sync_at: string | null
          location_id: string
          pipeline_stage_rules: Json | null
          sync_mode: string | null
          total_synced: number | null
          updated_at: string | null
        }
        Insert: {
          agent_id?: string | null
          api_key: string
          auto_tag_rules?: Json | null
          contact_field_mappings?: Json | null
          created_at?: string | null
          default_pipeline_id?: string | null
          default_tags?: string[] | null
          enabled?: boolean | null
          id?: string
          last_sync_at?: string | null
          location_id: string
          pipeline_stage_rules?: Json | null
          sync_mode?: string | null
          total_synced?: number | null
          updated_at?: string | null
        }
        Update: {
          agent_id?: string | null
          api_key?: string
          auto_tag_rules?: Json | null
          contact_field_mappings?: Json | null
          created_at?: string | null
          default_pipeline_id?: string | null
          default_tags?: string[] | null
          enabled?: boolean | null
          id?: string
          last_sync_at?: string | null
          location_id?: string
          pipeline_stage_rules?: Json | null
          sync_mode?: string | null
          total_synced?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ghl_integrations_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: true
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ghl_integrations_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: true
            referencedRelation: "personality_card_full"
            referencedColumns: ["agent_id"]
          },
        ]
      }
      ghl_sync_logs: {
        Row: {
          agent_id: string | null
          contact_ghl_id: string | null
          conversation_id: string | null
          created_at: string | null
          error_message: string | null
          id: string
          request_payload: Json | null
          response_payload: Json | null
          retry_count: number | null
          status: string | null
          sync_type: string
        }
        Insert: {
          agent_id?: string | null
          contact_ghl_id?: string | null
          conversation_id?: string | null
          created_at?: string | null
          error_message?: string | null
          id?: string
          request_payload?: Json | null
          response_payload?: Json | null
          retry_count?: number | null
          status?: string | null
          sync_type: string
        }
        Update: {
          agent_id?: string | null
          contact_ghl_id?: string | null
          conversation_id?: string | null
          created_at?: string | null
          error_message?: string | null
          id?: string
          request_payload?: Json | null
          response_payload?: Json | null
          retry_count?: number | null
          status?: string | null
          sync_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "ghl_sync_logs_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ghl_sync_logs_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "personality_card_full"
            referencedColumns: ["agent_id"]
          },
          {
            foreignKeyName: "ghl_sync_logs_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      google_reviews: {
        Row: {
          client_profile_id: string | null
          comment: string | null
          created_at: string
          google_review_id: string | null
          id: string
          is_new: boolean | null
          metadata: Json | null
          rating: number
          replied_at: string | null
          reply: string | null
          review_time: string
          reviewer_name: string | null
          reviewer_photo_url: string | null
          sentiment: string | null
          updated_at: string
        }
        Insert: {
          client_profile_id?: string | null
          comment?: string | null
          created_at?: string
          google_review_id?: string | null
          id?: string
          is_new?: boolean | null
          metadata?: Json | null
          rating: number
          replied_at?: string | null
          reply?: string | null
          review_time?: string
          reviewer_name?: string | null
          reviewer_photo_url?: string | null
          sentiment?: string | null
          updated_at?: string
        }
        Update: {
          client_profile_id?: string | null
          comment?: string | null
          created_at?: string
          google_review_id?: string | null
          id?: string
          is_new?: boolean | null
          metadata?: Json | null
          rating?: number
          replied_at?: string | null
          reply?: string | null
          review_time?: string
          reviewer_name?: string | null
          reviewer_photo_url?: string | null
          sentiment?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "google_reviews_client_profile_id_fkey"
            columns: ["client_profile_id"]
            isOneToOne: false
            referencedRelation: "client_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      inbound_messages: {
        Row: {
          attachments: Json | null
          client_profile_id: string | null
          created_at: string
          date_created: string | null
          external_guid: string
          id: string
          is_from_me: boolean
          message_text: string | null
          processed: boolean
          raw_payload: Json | null
          sender_name: string | null
          sender_phone: string
          space_id: string | null
          thread_id: string | null
        }
        Insert: {
          attachments?: Json | null
          client_profile_id?: string | null
          created_at?: string
          date_created?: string | null
          external_guid: string
          id?: string
          is_from_me?: boolean
          message_text?: string | null
          processed?: boolean
          raw_payload?: Json | null
          sender_name?: string | null
          sender_phone: string
          space_id?: string | null
          thread_id?: string | null
        }
        Update: {
          attachments?: Json | null
          client_profile_id?: string | null
          created_at?: string
          date_created?: string | null
          external_guid?: string
          id?: string
          is_from_me?: boolean
          message_text?: string | null
          processed?: boolean
          raw_payload?: Json | null
          sender_name?: string | null
          sender_phone?: string
          space_id?: string | null
          thread_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inbound_messages_client_profile_id_fkey"
            columns: ["client_profile_id"]
            isOneToOne: false
            referencedRelation: "client_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inbound_messages_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      industry_patterns: {
        Row: {
          confidence: number
          created_at: string | null
          evidence: Json
          id: string
          industry: string
          pattern_data: Json
          pattern_description: string
          pattern_type: string
          updated_at: string | null
        }
        Insert: {
          confidence: number
          created_at?: string | null
          evidence: Json
          id?: string
          industry: string
          pattern_data: Json
          pattern_description: string
          pattern_type: string
          updated_at?: string | null
        }
        Update: {
          confidence?: number
          created_at?: string | null
          evidence?: Json
          id?: string
          industry?: string
          pattern_data?: Json
          pattern_description?: string
          pattern_type?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      integration_health: {
        Row: {
          created_at: string
          id: string
          last_check_at: string | null
          last_error: string | null
          last_success_at: string | null
          metadata: Json | null
          provider: string
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          last_check_at?: string | null
          last_error?: string | null
          last_success_at?: string | null
          metadata?: Json | null
          provider: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          last_check_at?: string | null
          last_error?: string | null
          last_success_at?: string | null
          metadata?: Json | null
          provider?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      invoices: {
        Row: {
          amount_due: number | null
          amount_paid: number | null
          created_at: string
          currency: string | null
          due_date: string | null
          hosted_invoice_url: string | null
          id: string
          invoice_url: string | null
          metadata: Json | null
          paid_at: string | null
          status: string
          stripe_customer_id: string | null
          stripe_invoice_id: string
          subscription_id: string | null
        }
        Insert: {
          amount_due?: number | null
          amount_paid?: number | null
          created_at?: string
          currency?: string | null
          due_date?: string | null
          hosted_invoice_url?: string | null
          id?: string
          invoice_url?: string | null
          metadata?: Json | null
          paid_at?: string | null
          status?: string
          stripe_customer_id?: string | null
          stripe_invoice_id: string
          subscription_id?: string | null
        }
        Update: {
          amount_due?: number | null
          amount_paid?: number | null
          created_at?: string
          currency?: string | null
          due_date?: string | null
          hosted_invoice_url?: string | null
          id?: string
          invoice_url?: string | null
          metadata?: Json | null
          paid_at?: string | null
          status?: string
          stripe_customer_id?: string | null
          stripe_invoice_id?: string
          subscription_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invoices_stripe_customer_id_fkey"
            columns: ["stripe_customer_id"]
            isOneToOne: false
            referencedRelation: "stripe_customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_docs: {
        Row: {
          agent_id: string | null
          category: Database["public"]["Enums"]["knowledge_category"] | null
          content: string | null
          created_at: string | null
          embedding_status: string | null
          file_type: string | null
          file_url: string | null
          ghl_sync_category: string | null
          id: string
          is_active: boolean | null
          is_shared: boolean | null
          last_scraped_at: string | null
          scrape_frequency: string | null
          source_type: string | null
          source_url: string | null
          title: string
          updated_at: string | null
          version: number | null
          word_count: number | null
        }
        Insert: {
          agent_id?: string | null
          category?: Database["public"]["Enums"]["knowledge_category"] | null
          content?: string | null
          created_at?: string | null
          embedding_status?: string | null
          file_type?: string | null
          file_url?: string | null
          ghl_sync_category?: string | null
          id?: string
          is_active?: boolean | null
          is_shared?: boolean | null
          last_scraped_at?: string | null
          scrape_frequency?: string | null
          source_type?: string | null
          source_url?: string | null
          title: string
          updated_at?: string | null
          version?: number | null
          word_count?: number | null
        }
        Update: {
          agent_id?: string | null
          category?: Database["public"]["Enums"]["knowledge_category"] | null
          content?: string | null
          created_at?: string | null
          embedding_status?: string | null
          file_type?: string | null
          file_url?: string | null
          ghl_sync_category?: string | null
          id?: string
          is_active?: boolean | null
          is_shared?: boolean | null
          last_scraped_at?: string | null
          scrape_frequency?: string | null
          source_type?: string | null
          source_url?: string | null
          title?: string
          updated_at?: string | null
          version?: number | null
          word_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_docs_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_docs_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "personality_card_full"
            referencedColumns: ["agent_id"]
          },
        ]
      }
      knowledge_insights: {
        Row: {
          agent_id: string
          created_at: string | null
          id: string
          insight_text: string
          source_id: string | null
          source_type: string
        }
        Insert: {
          agent_id: string
          created_at?: string | null
          id?: string
          insight_text: string
          source_id?: string | null
          source_type: string
        }
        Update: {
          agent_id?: string
          created_at?: string | null
          id?: string
          insight_text?: string
          source_id?: string | null
          source_type?: string
        }
        Relationships: []
      }
      knowledge_items: {
        Row: {
          category: string | null
          confidence_score: number | null
          content: string | null
          created_at: string | null
          embedding_status: string | null
          id: string
          is_active: boolean | null
          last_verified_at: string | null
          owner_id: string
          source_ref: string | null
          source_type: string
          source_url: string | null
          space_id: string | null
          tags: string[] | null
          title: string
          updated_at: string | null
        }
        Insert: {
          category?: string | null
          confidence_score?: number | null
          content?: string | null
          created_at?: string | null
          embedding_status?: string | null
          id?: string
          is_active?: boolean | null
          last_verified_at?: string | null
          owner_id: string
          source_ref?: string | null
          source_type: string
          source_url?: string | null
          space_id?: string | null
          tags?: string[] | null
          title: string
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          confidence_score?: number | null
          content?: string | null
          created_at?: string | null
          embedding_status?: string | null
          id?: string
          is_active?: boolean | null
          last_verified_at?: string | null
          owner_id?: string
          source_ref?: string | null
          source_type?: string
          source_url?: string | null
          space_id?: string | null
          tags?: string[] | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_items_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_scores: {
        Row: {
          agent_id: string
          conversations_count: number | null
          created_at: string | null
          current_level: number | null
          documents_count: number | null
          id: string
          level_name: string | null
          manual_entries_count: number | null
          total_score: number | null
          updated_at: string | null
          urls_count: number | null
          voice_notes_count: number | null
        }
        Insert: {
          agent_id: string
          conversations_count?: number | null
          created_at?: string | null
          current_level?: number | null
          documents_count?: number | null
          id?: string
          level_name?: string | null
          manual_entries_count?: number | null
          total_score?: number | null
          updated_at?: string | null
          urls_count?: number | null
          voice_notes_count?: number | null
        }
        Update: {
          agent_id?: string
          conversations_count?: number | null
          created_at?: string | null
          current_level?: number | null
          documents_count?: number | null
          id?: string
          level_name?: string | null
          manual_entries_count?: number | null
          total_score?: number | null
          updated_at?: string | null
          urls_count?: number | null
          voice_notes_count?: number | null
        }
        Relationships: []
      }
      knowledge_suggestions: {
        Row: {
          agent_id: string | null
          ai_reasoning: string | null
          call_analysis_id: string | null
          category: Database["public"]["Enums"]["knowledge_category"]
          confidence_score: number | null
          content: string
          conversation_id: string | null
          created_at: string | null
          edited_content: string | null
          id: string
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          source_excerpt: string | null
          source_timestamp: string | null
          status: Database["public"]["Enums"]["suggestion_status"] | null
          title: string
          updated_at: string | null
        }
        Insert: {
          agent_id?: string | null
          ai_reasoning?: string | null
          call_analysis_id?: string | null
          category: Database["public"]["Enums"]["knowledge_category"]
          confidence_score?: number | null
          content: string
          conversation_id?: string | null
          created_at?: string | null
          edited_content?: string | null
          id?: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          source_excerpt?: string | null
          source_timestamp?: string | null
          status?: Database["public"]["Enums"]["suggestion_status"] | null
          title: string
          updated_at?: string | null
        }
        Update: {
          agent_id?: string | null
          ai_reasoning?: string | null
          call_analysis_id?: string | null
          category?: Database["public"]["Enums"]["knowledge_category"]
          confidence_score?: number | null
          content?: string
          conversation_id?: string | null
          created_at?: string | null
          edited_content?: string | null
          id?: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          source_excerpt?: string | null
          source_timestamp?: string | null
          status?: Database["public"]["Enums"]["suggestion_status"] | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_suggestions_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_suggestions_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "personality_card_full"
            referencedColumns: ["agent_id"]
          },
          {
            foreignKeyName: "knowledge_suggestions_call_analysis_id_fkey"
            columns: ["call_analysis_id"]
            isOneToOne: false
            referencedRelation: "call_analysis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_suggestions_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_versions: {
        Row: {
          change_reason: string | null
          changed_by: string | null
          content: string | null
          created_at: string | null
          file_url: string | null
          id: string
          knowledge_doc_id: string | null
          title: string
          version_number: number
        }
        Insert: {
          change_reason?: string | null
          changed_by?: string | null
          content?: string | null
          created_at?: string | null
          file_url?: string | null
          id?: string
          knowledge_doc_id?: string | null
          title: string
          version_number: number
        }
        Update: {
          change_reason?: string | null
          changed_by?: string | null
          content?: string | null
          created_at?: string | null
          file_url?: string | null
          id?: string
          knowledge_doc_id?: string | null
          title?: string
          version_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_versions_knowledge_doc_id_fkey"
            columns: ["knowledge_doc_id"]
            isOneToOne: false
            referencedRelation: "knowledge_docs"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          address: string | null
          agent_id: string | null
          assigned_to: string | null
          business_name: string | null
          call_id: string | null
          challenge: string | null
          classification: string | null
          classification_reason: string | null
          client_profile_id: string | null
          company_size: string | null
          converted_at: string | null
          created_at: string
          crm_contact_id: string | null
          crm_provider: string | null
          crm_response: Json | null
          crm_status: string | null
          crm_synced_at: string | null
          deal_id: string | null
          deal_probability: number | null
          deal_stage: string | null
          deal_value: number | null
          email: string | null
          expected_close_date: string | null
          first_name: string | null
          id: string
          industry: string | null
          last_name: string | null
          lead_score: number | null
          lost_reason: string | null
          metadata: Json | null
          persona: string | null
          phone: string | null
          pipeline_notes: string | null
          qualification_notes: string | null
          qualified_at: string | null
          source: string | null
          space_id: string | null
          status: string
          submitted_at: string
          tier: string | null
          track: string | null
          website: string | null
        }
        Insert: {
          address?: string | null
          agent_id?: string | null
          assigned_to?: string | null
          business_name?: string | null
          call_id?: string | null
          challenge?: string | null
          classification?: string | null
          classification_reason?: string | null
          client_profile_id?: string | null
          company_size?: string | null
          converted_at?: string | null
          created_at?: string
          crm_contact_id?: string | null
          crm_provider?: string | null
          crm_response?: Json | null
          crm_status?: string | null
          crm_synced_at?: string | null
          deal_id?: string | null
          deal_probability?: number | null
          deal_stage?: string | null
          deal_value?: number | null
          email?: string | null
          expected_close_date?: string | null
          first_name?: string | null
          id?: string
          industry?: string | null
          last_name?: string | null
          lead_score?: number | null
          lost_reason?: string | null
          metadata?: Json | null
          persona?: string | null
          phone?: string | null
          pipeline_notes?: string | null
          qualification_notes?: string | null
          qualified_at?: string | null
          source?: string | null
          space_id?: string | null
          status?: string
          submitted_at?: string
          tier?: string | null
          track?: string | null
          website?: string | null
        }
        Update: {
          address?: string | null
          agent_id?: string | null
          assigned_to?: string | null
          business_name?: string | null
          call_id?: string | null
          challenge?: string | null
          classification?: string | null
          classification_reason?: string | null
          client_profile_id?: string | null
          company_size?: string | null
          converted_at?: string | null
          created_at?: string
          crm_contact_id?: string | null
          crm_provider?: string | null
          crm_response?: Json | null
          crm_status?: string | null
          crm_synced_at?: string | null
          deal_id?: string | null
          deal_probability?: number | null
          deal_stage?: string | null
          deal_value?: number | null
          email?: string | null
          expected_close_date?: string | null
          first_name?: string | null
          id?: string
          industry?: string | null
          last_name?: string | null
          lead_score?: number | null
          lost_reason?: string | null
          metadata?: Json | null
          persona?: string | null
          phone?: string | null
          pipeline_notes?: string | null
          qualification_notes?: string | null
          qualified_at?: string | null
          source?: string | null
          space_id?: string | null
          status?: string
          submitted_at?: string
          tier?: string | null
          track?: string | null
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "leads_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "personality_card_full"
            referencedColumns: ["agent_id"]
          },
          {
            foreignKeyName: "leads_call_id_fkey"
            columns: ["call_id"]
            isOneToOne: false
            referencedRelation: "calls"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_client_profile_id_fkey"
            columns: ["client_profile_id"]
            isOneToOne: false
            referencedRelation: "client_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_embeddings: {
        Row: {
          agent_id: string
          call_analysis_id: string | null
          caller_phone: string | null
          category: string | null
          confidence: number | null
          content: string
          conversation_id: string | null
          created_at: string | null
          embedding: string | null
          id: string
          learning_id: string
          source_id: string | null
          source_table: string | null
          source_type: string
          space_id: string | null
        }
        Insert: {
          agent_id: string
          call_analysis_id?: string | null
          caller_phone?: string | null
          category?: string | null
          confidence?: number | null
          content: string
          conversation_id?: string | null
          created_at?: string | null
          embedding?: string | null
          id?: string
          learning_id: string
          source_id?: string | null
          source_table?: string | null
          source_type?: string
          space_id?: string | null
        }
        Update: {
          agent_id?: string
          call_analysis_id?: string | null
          caller_phone?: string | null
          category?: string | null
          confidence?: number | null
          content?: string
          conversation_id?: string | null
          created_at?: string | null
          embedding?: string | null
          id?: string
          learning_id?: string
          source_id?: string | null
          source_table?: string | null
          source_type?: string
          space_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "learning_embeddings_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_embeddings_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "personality_card_full"
            referencedColumns: ["agent_id"]
          },
          {
            foreignKeyName: "learning_embeddings_call_analysis_id_fkey"
            columns: ["call_analysis_id"]
            isOneToOne: false
            referencedRelation: "call_analysis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_embeddings_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      life_goals: {
        Row: {
          created_at: string | null
          current_value: number
          description: string | null
          entity_type: string | null
          id: string
          period: string
          space_id: string | null
          target_value: number
          title: string
          unit: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          current_value?: number
          description?: string | null
          entity_type?: string | null
          id?: string
          period?: string
          space_id?: string | null
          target_value?: number
          title: string
          unit?: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          current_value?: number
          description?: string | null
          entity_type?: string | null
          id?: string
          period?: string
          space_id?: string | null
          target_value?: number
          title?: string
          unit?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "life_goals_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      message_delivery_logs: {
        Row: {
          client_profile_id: string | null
          created_at: string
          direction: string
          error_message: string | null
          error_text: string | null
          id: string
          message_type: string
          provider: string
          provider_attempted: string | null
          provider_selected: string | null
          recipient_phone: string
          request_payload_redacted: Json | null
          response_data: string | null
          response_payload: Json | null
          retry_count: number
          success: boolean
          to_number: string | null
        }
        Insert: {
          client_profile_id?: string | null
          created_at?: string
          direction?: string
          error_message?: string | null
          error_text?: string | null
          id?: string
          message_type?: string
          provider: string
          provider_attempted?: string | null
          provider_selected?: string | null
          recipient_phone: string
          request_payload_redacted?: Json | null
          response_data?: string | null
          response_payload?: Json | null
          retry_count?: number
          success?: boolean
          to_number?: string | null
        }
        Update: {
          client_profile_id?: string | null
          created_at?: string
          direction?: string
          error_message?: string | null
          error_text?: string | null
          id?: string
          message_type?: string
          provider?: string
          provider_attempted?: string | null
          provider_selected?: string | null
          recipient_phone?: string
          request_payload_redacted?: Json | null
          response_data?: string | null
          response_payload?: Json | null
          retry_count?: number
          success?: boolean
          to_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "message_delivery_logs_client_profile_id_fkey"
            columns: ["client_profile_id"]
            isOneToOne: false
            referencedRelation: "client_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_events: {
        Row: {
          client_profile_id: string
          created_at: string
          event_data: Json | null
          event_type: string
          id: string
        }
        Insert: {
          client_profile_id: string
          created_at?: string
          event_data?: Json | null
          event_type: string
          id?: string
        }
        Update: {
          client_profile_id?: string
          created_at?: string
          event_data?: Json | null
          event_type?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_events_client_profile_id_fkey"
            columns: ["client_profile_id"]
            isOneToOne: false
            referencedRelation: "client_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      operation_dependencies: {
        Row: {
          dependency_type: string
          depends_on_id: string
          id: string
          operation_id: string
        }
        Insert: {
          dependency_type?: string
          depends_on_id: string
          id?: string
          operation_id: string
        }
        Update: {
          dependency_type?: string
          depends_on_id?: string
          id?: string
          operation_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "operation_dependencies_depends_on_id_fkey"
            columns: ["depends_on_id"]
            isOneToOne: false
            referencedRelation: "dashboard_cost"
            referencedColumns: ["operation_id"]
          },
          {
            foreignKeyName: "operation_dependencies_depends_on_id_fkey"
            columns: ["depends_on_id"]
            isOneToOne: false
            referencedRelation: "dashboard_health"
            referencedColumns: ["operation_id"]
          },
          {
            foreignKeyName: "operation_dependencies_depends_on_id_fkey"
            columns: ["depends_on_id"]
            isOneToOne: false
            referencedRelation: "operations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "operation_dependencies_operation_id_fkey"
            columns: ["operation_id"]
            isOneToOne: false
            referencedRelation: "dashboard_cost"
            referencedColumns: ["operation_id"]
          },
          {
            foreignKeyName: "operation_dependencies_operation_id_fkey"
            columns: ["operation_id"]
            isOneToOne: false
            referencedRelation: "dashboard_health"
            referencedColumns: ["operation_id"]
          },
          {
            foreignKeyName: "operation_dependencies_operation_id_fkey"
            columns: ["operation_id"]
            isOneToOne: false
            referencedRelation: "operations"
            referencedColumns: ["id"]
          },
        ]
      }
      operation_metrics: {
        Row: {
          avg_duration_ms: number | null
          id: string
          operation_id: string
          outcomes: Json | null
          period: string
          period_start: string
          success_rate: number | null
          total_cost_cents: number | null
          total_runs: number | null
        }
        Insert: {
          avg_duration_ms?: number | null
          id?: string
          operation_id: string
          outcomes?: Json | null
          period: string
          period_start: string
          success_rate?: number | null
          total_cost_cents?: number | null
          total_runs?: number | null
        }
        Update: {
          avg_duration_ms?: number | null
          id?: string
          operation_id?: string
          outcomes?: Json | null
          period?: string
          period_start?: string
          success_rate?: number | null
          total_cost_cents?: number | null
          total_runs?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "operation_metrics_operation_id_fkey"
            columns: ["operation_id"]
            isOneToOne: false
            referencedRelation: "dashboard_cost"
            referencedColumns: ["operation_id"]
          },
          {
            foreignKeyName: "operation_metrics_operation_id_fkey"
            columns: ["operation_id"]
            isOneToOne: false
            referencedRelation: "dashboard_health"
            referencedColumns: ["operation_id"]
          },
          {
            foreignKeyName: "operation_metrics_operation_id_fkey"
            columns: ["operation_id"]
            isOneToOne: false
            referencedRelation: "operations"
            referencedColumns: ["id"]
          },
        ]
      }
      operation_package_items: {
        Row: {
          card_id: string | null
          id: string
          operation_id: string | null
          package_id: string
        }
        Insert: {
          card_id?: string | null
          id?: string
          operation_id?: string | null
          package_id: string
        }
        Update: {
          card_id?: string | null
          id?: string
          operation_id?: string | null
          package_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "operation_package_items_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "personality_card_full"
            referencedColumns: ["card_id"]
          },
          {
            foreignKeyName: "operation_package_items_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "personality_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "operation_package_items_operation_id_fkey"
            columns: ["operation_id"]
            isOneToOne: false
            referencedRelation: "dashboard_cost"
            referencedColumns: ["operation_id"]
          },
          {
            foreignKeyName: "operation_package_items_operation_id_fkey"
            columns: ["operation_id"]
            isOneToOne: false
            referencedRelation: "dashboard_health"
            referencedColumns: ["operation_id"]
          },
          {
            foreignKeyName: "operation_package_items_operation_id_fkey"
            columns: ["operation_id"]
            isOneToOne: false
            referencedRelation: "operations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "operation_package_items_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "operation_packages"
            referencedColumns: ["id"]
          },
        ]
      }
      operation_packages: {
        Row: {
          active: boolean | null
          created_at: string | null
          description: string | null
          id: string
          landing_page_style: string | null
          name: string
          package_type: string
          price_cents: number | null
          product_catalog_id: string | null
          slug: string
        }
        Insert: {
          active?: boolean | null
          created_at?: string | null
          description?: string | null
          id?: string
          landing_page_style?: string | null
          name: string
          package_type: string
          price_cents?: number | null
          product_catalog_id?: string | null
          slug: string
        }
        Update: {
          active?: boolean | null
          created_at?: string | null
          description?: string | null
          id?: string
          landing_page_style?: string | null
          name?: string
          package_type?: string
          price_cents?: number | null
          product_catalog_id?: string | null
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "operation_packages_product_catalog_id_fkey"
            columns: ["product_catalog_id"]
            isOneToOne: false
            referencedRelation: "product_catalog"
            referencedColumns: ["id"]
          },
        ]
      }
      operations: {
        Row: {
          active: boolean | null
          cadence: string
          cost_tier: number
          created_at: string | null
          cron_expression: string | null
          department: string
          description: string | null
          expected_duration_ms: number | null
          function_tags: string[]
          id: string
          max_cost_cents: number | null
          name: string
          outcomes: string[] | null
          output_types: string[]
          packaging: string[] | null
          retry_policy: Json | null
          skill_md: string | null
          slug: string
          time_window: string | null
          tools: string[]
          updated_at: string | null
        }
        Insert: {
          active?: boolean | null
          cadence: string
          cost_tier?: number
          created_at?: string | null
          cron_expression?: string | null
          department: string
          description?: string | null
          expected_duration_ms?: number | null
          function_tags: string[]
          id?: string
          max_cost_cents?: number | null
          name: string
          outcomes?: string[] | null
          output_types: string[]
          packaging?: string[] | null
          retry_policy?: Json | null
          skill_md?: string | null
          slug: string
          time_window?: string | null
          tools: string[]
          updated_at?: string | null
        }
        Update: {
          active?: boolean | null
          cadence?: string
          cost_tier?: number
          created_at?: string | null
          cron_expression?: string | null
          department?: string
          description?: string | null
          expected_duration_ms?: number | null
          function_tags?: string[]
          id?: string
          max_cost_cents?: number | null
          name?: string
          outcomes?: string[] | null
          output_types?: string[]
          packaging?: string[] | null
          retry_policy?: Json | null
          skill_md?: string | null
          slug?: string
          time_window?: string | null
          tools?: string[]
          updated_at?: string | null
        }
        Relationships: []
      }
      payment_events: {
        Row: {
          amount: number | null
          client_profile_id: string | null
          created_at: string
          currency: string | null
          event_type: string
          id: string
          payload: Json
          processed: boolean | null
          processed_at: string | null
          status: string | null
          stripe_customer_id: string | null
          stripe_event_id: string
        }
        Insert: {
          amount?: number | null
          client_profile_id?: string | null
          created_at?: string
          currency?: string | null
          event_type: string
          id?: string
          payload?: Json
          processed?: boolean | null
          processed_at?: string | null
          status?: string | null
          stripe_customer_id?: string | null
          stripe_event_id: string
        }
        Update: {
          amount?: number | null
          client_profile_id?: string | null
          created_at?: string
          currency?: string | null
          event_type?: string
          id?: string
          payload?: Json
          processed?: boolean | null
          processed_at?: string | null
          status?: string | null
          stripe_customer_id?: string | null
          stripe_event_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_events_client_profile_id_fkey"
            columns: ["client_profile_id"]
            isOneToOne: false
            referencedRelation: "client_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      pending_operator_joins: {
        Row: {
          call_id: string
          conference_id: string
          created_at: string | null
          error: string | null
          id: string
          operator_call_control_id: string | null
          role: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          call_id: string
          conference_id: string
          created_at?: string | null
          error?: string | null
          id?: string
          operator_call_control_id?: string | null
          role?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          call_id?: string
          conference_id?: string
          created_at?: string | null
          error?: string | null
          id?: string
          operator_call_control_id?: string | null
          role?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      pending_vcard_sends: {
        Row: {
          client_profile_id: string | null
          created_at: string
          id: string
          phone_number: string
          sent_at: string | null
          status: string
          vcard_storage_path: string
        }
        Insert: {
          client_profile_id?: string | null
          created_at?: string
          id?: string
          phone_number: string
          sent_at?: string | null
          status?: string
          vcard_storage_path: string
        }
        Update: {
          client_profile_id?: string | null
          created_at?: string
          id?: string
          phone_number?: string
          sent_at?: string | null
          status?: string
          vcard_storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "pending_vcard_sends_client_profile_id_fkey"
            columns: ["client_profile_id"]
            isOneToOne: false
            referencedRelation: "client_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      personality_card_operations: {
        Row: {
          card_id: string
          id: string
          is_primary: boolean | null
          operation_id: string
        }
        Insert: {
          card_id: string
          id?: string
          is_primary?: boolean | null
          operation_id: string
        }
        Update: {
          card_id?: string
          id?: string
          is_primary?: boolean | null
          operation_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "personality_card_operations_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "personality_card_full"
            referencedColumns: ["card_id"]
          },
          {
            foreignKeyName: "personality_card_operations_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "personality_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "personality_card_operations_operation_id_fkey"
            columns: ["operation_id"]
            isOneToOne: false
            referencedRelation: "dashboard_cost"
            referencedColumns: ["operation_id"]
          },
          {
            foreignKeyName: "personality_card_operations_operation_id_fkey"
            columns: ["operation_id"]
            isOneToOne: false
            referencedRelation: "dashboard_health"
            referencedColumns: ["operation_id"]
          },
          {
            foreignKeyName: "personality_card_operations_operation_id_fkey"
            columns: ["operation_id"]
            isOneToOne: false
            referencedRelation: "operations"
            referencedColumns: ["id"]
          },
        ]
      }
      personality_cards: {
        Row: {
          active: boolean | null
          age_presentation: string | null
          agent_id: string | null
          avatar_url: string | null
          bio: string | null
          communication_style: string | null
          created_at: string | null
          department: string
          gender: string | null
          id: string
          name: string
          personality_summary: string | null
          primary_color: string | null
          slug: string
          title: string
          tuning: Json | null
          updated_at: string | null
          voice_id: string | null
        }
        Insert: {
          active?: boolean | null
          age_presentation?: string | null
          agent_id?: string | null
          avatar_url?: string | null
          bio?: string | null
          communication_style?: string | null
          created_at?: string | null
          department: string
          gender?: string | null
          id?: string
          name: string
          personality_summary?: string | null
          primary_color?: string | null
          slug: string
          title: string
          tuning?: Json | null
          updated_at?: string | null
          voice_id?: string | null
        }
        Update: {
          active?: boolean | null
          age_presentation?: string | null
          agent_id?: string | null
          avatar_url?: string | null
          bio?: string | null
          communication_style?: string | null
          created_at?: string | null
          department?: string
          gender?: string | null
          id?: string
          name?: string
          personality_summary?: string | null
          primary_color?: string | null
          slug?: string
          title?: string
          tuning?: Json | null
          updated_at?: string | null
          voice_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "personality_cards_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "personality_cards_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "personality_card_full"
            referencedColumns: ["agent_id"]
          },
        ]
      }
      phone_number_pool: {
        Row: {
          assigned_at: string | null
          assigned_user_id: string | null
          created_at: string | null
          friendly_name: string | null
          id: string
          last_recycled_at: string | null
          phone_number: string
          provider: string | null
          provider_sid: string
          status: string | null
          updated_at: string | null
        }
        Insert: {
          assigned_at?: string | null
          assigned_user_id?: string | null
          created_at?: string | null
          friendly_name?: string | null
          id?: string
          last_recycled_at?: string | null
          phone_number: string
          provider?: string | null
          provider_sid: string
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          assigned_at?: string | null
          assigned_user_id?: string | null
          created_at?: string | null
          friendly_name?: string | null
          id?: string
          last_recycled_at?: string | null
          phone_number?: string
          provider?: string | null
          provider_sid?: string
          status?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      pre_provisioned_accounts: {
        Row: {
          assigned_at: string | null
          assigned_email: string | null
          created_at: string | null
          ghl_contact_id: string | null
          id: string
          placeholder_email: string
          status: string | null
          trial_expires_at: string | null
          twilio_number_id: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          assigned_at?: string | null
          assigned_email?: string | null
          created_at?: string | null
          ghl_contact_id?: string | null
          id?: string
          placeholder_email: string
          status?: string | null
          trial_expires_at?: string | null
          twilio_number_id?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          assigned_at?: string | null
          assigned_email?: string | null
          created_at?: string | null
          ghl_contact_id?: string | null
          id?: string
          placeholder_email?: string
          status?: string | null
          trial_expires_at?: string | null
          twilio_number_id?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pre_provisioned_accounts_twilio_number_id_fkey"
            columns: ["twilio_number_id"]
            isOneToOne: true
            referencedRelation: "phone_number_pool"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pre_provisioned_accounts_twilio_number_id_fkey"
            columns: ["twilio_number_id"]
            isOneToOne: true
            referencedRelation: "twilio_number_pool"
            referencedColumns: ["id"]
          },
        ]
      }
      proactive_actions: {
        Row: {
          action_type: string
          agent_id: string
          client_profile_id: string | null
          content: Json
          created_at: string | null
          delivery_result: Json | null
          error_message: string | null
          executed_at: string | null
          id: string
          priority: number | null
          processed_at: string | null
          retry_count: number | null
          scheduled_for: string | null
          soul_doc_version: number | null
          status: string | null
          trigger_event: string | null
          triggered_by: string | null
          updated_at: string | null
        }
        Insert: {
          action_type: string
          agent_id: string
          client_profile_id?: string | null
          content: Json
          created_at?: string | null
          delivery_result?: Json | null
          error_message?: string | null
          executed_at?: string | null
          id?: string
          priority?: number | null
          processed_at?: string | null
          retry_count?: number | null
          scheduled_for?: string | null
          soul_doc_version?: number | null
          status?: string | null
          trigger_event?: string | null
          triggered_by?: string | null
          updated_at?: string | null
        }
        Update: {
          action_type?: string
          agent_id?: string
          client_profile_id?: string | null
          content?: Json
          created_at?: string | null
          delivery_result?: Json | null
          error_message?: string | null
          executed_at?: string | null
          id?: string
          priority?: number | null
          processed_at?: string | null
          retry_count?: number | null
          scheduled_for?: string | null
          soul_doc_version?: number | null
          status?: string | null
          trigger_event?: string | null
          triggered_by?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "proactive_actions_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "client_agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proactive_actions_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "dashboard_summary"
            referencedColumns: ["agent_id"]
          },
          {
            foreignKeyName: "proactive_actions_client_profile_id_fkey"
            columns: ["client_profile_id"]
            isOneToOne: false
            referencedRelation: "client_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      product_catalog: {
        Row: {
          created_at: string | null
          delivery_type: string | null
          description: string | null
          display_order: number | null
          features: Json | null
          id: string
          is_active: boolean | null
          is_live: boolean | null
          is_role: boolean | null
          launch_date: string | null
          name: string
          package_tier: string | null
          pricing_model: string | null
          requires_info: Json | null
          role_category: string | null
          setup_time_minutes: number | null
          slug: string | null
          tier_level: number | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          delivery_type?: string | null
          description?: string | null
          display_order?: number | null
          features?: Json | null
          id?: string
          is_active?: boolean | null
          is_live?: boolean | null
          is_role?: boolean | null
          launch_date?: string | null
          name: string
          package_tier?: string | null
          pricing_model?: string | null
          requires_info?: Json | null
          role_category?: string | null
          setup_time_minutes?: number | null
          slug?: string | null
          tier_level?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          delivery_type?: string | null
          description?: string | null
          display_order?: number | null
          features?: Json | null
          id?: string
          is_active?: boolean | null
          is_live?: boolean | null
          is_role?: boolean | null
          launch_date?: string | null
          name?: string
          package_tier?: string | null
          pricing_model?: string | null
          requires_info?: Json | null
          role_category?: string | null
          setup_time_minutes?: number | null
          slug?: string | null
          tier_level?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      product_context_fields: {
        Row: {
          created_at: string
          field_description: string | null
          field_key: string
          field_label: string
          field_order: number
          ghl_field_mapping: string | null
          id: string
          insight_trigger: string | null
          product_id: string | null
          required: boolean
        }
        Insert: {
          created_at?: string
          field_description?: string | null
          field_key: string
          field_label: string
          field_order?: number
          ghl_field_mapping?: string | null
          id?: string
          insight_trigger?: string | null
          product_id?: string | null
          required?: boolean
        }
        Update: {
          created_at?: string
          field_description?: string | null
          field_key?: string
          field_label?: string
          field_order?: number
          ghl_field_mapping?: string | null
          id?: string
          insight_trigger?: string | null
          product_id?: string | null
          required?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "product_context_fields_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_insight_rules: {
        Row: {
          created_at: string
          field_key: string
          id: string
          insight_config: Json
          insight_type: string
          is_active: boolean
          match_type: string
          match_value: string | null
          priority: number
          product_id: string | null
          rule_name: string
        }
        Insert: {
          created_at?: string
          field_key: string
          id?: string
          insight_config?: Json
          insight_type: string
          is_active?: boolean
          match_type?: string
          match_value?: string | null
          priority?: number
          product_id?: string | null
          rule_name: string
        }
        Update: {
          created_at?: string
          field_key?: string
          id?: string
          insight_config?: Json
          insight_type?: string
          is_active?: boolean
          match_type?: string
          match_value?: string | null
          priority?: number
          product_id?: string | null
          rule_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_insight_rules_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          created_at: string | null
          ghl_workflow_id: string | null
          id: string
          is_active: boolean | null
          name: string
          price: string | null
          sequence: number | null
          strategic_reasoning: string | null
          tier: string | null
          timing: string | null
        }
        Insert: {
          created_at?: string | null
          ghl_workflow_id?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          price?: string | null
          sequence?: number | null
          strategic_reasoning?: string | null
          tier?: string | null
          timing?: string | null
        }
        Update: {
          created_at?: string | null
          ghl_workflow_id?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          price?: string | null
          sequence?: number | null
          strategic_reasoning?: string | null
          tier?: string | null
          timing?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          email: string | null
          full_name: string | null
          id: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      prospect_analyses: {
        Row: {
          agent_config_id: string | null
          brand_extraction: Json | null
          business_name: string | null
          chain_status: string | null
          competitors: Json | null
          content_extraction: Json | null
          converted_at: string | null
          created_at: string | null
          created_by: string | null
          crm_workspace_id: string | null
          delivery_email_id: string | null
          deployed_url: string | null
          engine_id: string | null
          findings: Json | null
          geo_data: Json | null
          geo_score: number | null
          grade_geo: string | null
          grade_overall: string | null
          grade_seo: string | null
          id: string
          industry: string | null
          lead_id: string | null
          location: Json | null
          page_builder_id: string | null
          projected_geo: number | null
          projected_grade: string | null
          projected_overall: number | null
          projected_seo: number | null
          prospect_url: string
          quick_wins: Json | null
          raw_markdown: string | null
          report_html_url: string | null
          report_pdf_url: string | null
          revenue_impact: Json | null
          score_content: number | null
          score_conversion: number | null
          score_design: number | null
          score_geo_readiness: number | null
          score_mobile: number | null
          score_overall: number | null
          score_performance: number | null
          score_security: number | null
          score_seo: number | null
          scraped_pages: Json | null
          seo_score: number | null
          technical_data: Json | null
          trial_end_date: string | null
          trial_start_date: string | null
          updated_at: string | null
        }
        Insert: {
          agent_config_id?: string | null
          brand_extraction?: Json | null
          business_name?: string | null
          chain_status?: string | null
          competitors?: Json | null
          content_extraction?: Json | null
          converted_at?: string | null
          created_at?: string | null
          created_by?: string | null
          crm_workspace_id?: string | null
          delivery_email_id?: string | null
          deployed_url?: string | null
          engine_id?: string | null
          findings?: Json | null
          geo_data?: Json | null
          geo_score?: number | null
          grade_geo?: string | null
          grade_overall?: string | null
          grade_seo?: string | null
          id?: string
          industry?: string | null
          lead_id?: string | null
          location?: Json | null
          page_builder_id?: string | null
          projected_geo?: number | null
          projected_grade?: string | null
          projected_overall?: number | null
          projected_seo?: number | null
          prospect_url: string
          quick_wins?: Json | null
          raw_markdown?: string | null
          report_html_url?: string | null
          report_pdf_url?: string | null
          revenue_impact?: Json | null
          score_content?: number | null
          score_conversion?: number | null
          score_design?: number | null
          score_geo_readiness?: number | null
          score_mobile?: number | null
          score_overall?: number | null
          score_performance?: number | null
          score_security?: number | null
          score_seo?: number | null
          scraped_pages?: Json | null
          seo_score?: number | null
          technical_data?: Json | null
          trial_end_date?: string | null
          trial_start_date?: string | null
          updated_at?: string | null
        }
        Update: {
          agent_config_id?: string | null
          brand_extraction?: Json | null
          business_name?: string | null
          chain_status?: string | null
          competitors?: Json | null
          content_extraction?: Json | null
          converted_at?: string | null
          created_at?: string | null
          created_by?: string | null
          crm_workspace_id?: string | null
          delivery_email_id?: string | null
          deployed_url?: string | null
          engine_id?: string | null
          findings?: Json | null
          geo_data?: Json | null
          geo_score?: number | null
          grade_geo?: string | null
          grade_overall?: string | null
          grade_seo?: string | null
          id?: string
          industry?: string | null
          lead_id?: string | null
          location?: Json | null
          page_builder_id?: string | null
          projected_geo?: number | null
          projected_grade?: string | null
          projected_overall?: number | null
          projected_seo?: number | null
          prospect_url?: string
          quick_wins?: Json | null
          raw_markdown?: string | null
          report_html_url?: string | null
          report_pdf_url?: string | null
          revenue_impact?: Json | null
          score_content?: number | null
          score_conversion?: number | null
          score_design?: number | null
          score_geo_readiness?: number | null
          score_mobile?: number | null
          score_overall?: number | null
          score_performance?: number | null
          score_security?: number | null
          score_seo?: number | null
          scraped_pages?: Json | null
          seo_score?: number | null
          technical_data?: Json | null
          trial_end_date?: string | null
          trial_start_date?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "prospect_analyses_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      push_tokens: {
        Row: {
          created_at: string | null
          device_token: string
          id: string
          platform: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          device_token: string
          id?: string
          platform: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          device_token?: string
          id?: string
          platform?: string
          user_id?: string
        }
        Relationships: []
      }
      saved_segments: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          entity_type: string
          filters: Json
          id: string
          is_dynamic: boolean | null
          name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          entity_type?: string
          filters?: Json
          id?: string
          is_dynamic?: boolean | null
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          entity_type?: string
          filters?: Json
          id?: string
          is_dynamic?: boolean | null
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      sequence_enrollments: {
        Row: {
          client_profile_id: string | null
          completed_at: string | null
          current_step: number | null
          enrolled_at: string
          id: string
          last_step_sent_at: string | null
          lead_id: string | null
          metadata: Json | null
          next_step_due_at: string | null
          paused_at: string | null
          sequence_id: string
          status: string
          unsubscribed_at: string | null
        }
        Insert: {
          client_profile_id?: string | null
          completed_at?: string | null
          current_step?: number | null
          enrolled_at?: string
          id?: string
          last_step_sent_at?: string | null
          lead_id?: string | null
          metadata?: Json | null
          next_step_due_at?: string | null
          paused_at?: string | null
          sequence_id: string
          status?: string
          unsubscribed_at?: string | null
        }
        Update: {
          client_profile_id?: string | null
          completed_at?: string | null
          current_step?: number | null
          enrolled_at?: string
          id?: string
          last_step_sent_at?: string | null
          lead_id?: string | null
          metadata?: Json | null
          next_step_due_at?: string | null
          paused_at?: string | null
          sequence_id?: string
          status?: string
          unsubscribed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sequence_enrollments_client_profile_id_fkey"
            columns: ["client_profile_id"]
            isOneToOne: false
            referencedRelation: "client_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sequence_enrollments_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sequence_enrollments_sequence_id_fkey"
            columns: ["sequence_id"]
            isOneToOne: false
            referencedRelation: "sequences"
            referencedColumns: ["id"]
          },
        ]
      }
      sequence_messages: {
        Row: {
          body: string | null
          bounced_at: string | null
          channel: string
          clicked_at: string | null
          delivered_at: string | null
          enrollment_id: string
          error: string | null
          external_id: string | null
          id: string
          opened_at: string | null
          recipient: string
          scheduled_for: string | null
          sent_at: string
          status: string
          step_id: string
          subject: string | null
        }
        Insert: {
          body?: string | null
          bounced_at?: string | null
          channel?: string
          clicked_at?: string | null
          delivered_at?: string | null
          enrollment_id: string
          error?: string | null
          external_id?: string | null
          id?: string
          opened_at?: string | null
          recipient: string
          scheduled_for?: string | null
          sent_at?: string
          status?: string
          step_id: string
          subject?: string | null
        }
        Update: {
          body?: string | null
          bounced_at?: string | null
          channel?: string
          clicked_at?: string | null
          delivered_at?: string | null
          enrollment_id?: string
          error?: string | null
          external_id?: string | null
          id?: string
          opened_at?: string | null
          recipient?: string
          scheduled_for?: string | null
          sent_at?: string
          status?: string
          step_id?: string
          subject?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sequence_messages_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "sequence_enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sequence_messages_step_id_fkey"
            columns: ["step_id"]
            isOneToOne: false
            referencedRelation: "sequence_steps"
            referencedColumns: ["id"]
          },
        ]
      }
      sequence_steps: {
        Row: {
          body_template: string
          channel: string
          created_at: string
          delay_days: number | null
          delay_hours: number | null
          goal: string | null
          id: string
          is_active: boolean | null
          label: string | null
          metadata: Json | null
          reply_branch_step: number | null
          sequence_id: string
          step_number: number
          subject: string | null
          track: string | null
        }
        Insert: {
          body_template: string
          channel?: string
          created_at?: string
          delay_days?: number | null
          delay_hours?: number | null
          goal?: string | null
          id?: string
          is_active?: boolean | null
          label?: string | null
          metadata?: Json | null
          reply_branch_step?: number | null
          sequence_id: string
          step_number: number
          subject?: string | null
          track?: string | null
        }
        Update: {
          body_template?: string
          channel?: string
          created_at?: string
          delay_days?: number | null
          delay_hours?: number | null
          goal?: string | null
          id?: string
          is_active?: boolean | null
          label?: string | null
          metadata?: Json | null
          reply_branch_step?: number | null
          sequence_id?: string
          step_number?: number
          subject?: string | null
          track?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sequence_steps_sequence_id_fkey"
            columns: ["sequence_id"]
            isOneToOne: false
            referencedRelation: "sequences"
            referencedColumns: ["id"]
          },
        ]
      }
      sequences: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean | null
          name: string
          total_completed: number | null
          total_enrolled: number | null
          total_steps: number | null
          trigger_config: Json | null
          trigger_type: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          total_completed?: number | null
          total_enrolled?: number | null
          total_steps?: number | null
          trigger_config?: Json | null
          trigger_type?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          total_completed?: number | null
          total_enrolled?: number | null
          total_steps?: number | null
          trigger_config?: Json | null
          trigger_type?: string
          updated_at?: string
        }
        Relationships: []
      }
      skills: {
        Row: {
          category: string
          created_at: string | null
          description: string
          detailed_description: string | null
          example_use_cases: string[] | null
          id: string
          input_description: string | null
          is_autonomous: boolean | null
          is_schedulable: boolean | null
          metadata: Json | null
          name: string
          output_description: string | null
          related_skills: string[] | null
          slash_command: string | null
          slug: string
          source_plugin: string | null
          status: string | null
          tags: string[] | null
          updated_at: string | null
        }
        Insert: {
          category: string
          created_at?: string | null
          description: string
          detailed_description?: string | null
          example_use_cases?: string[] | null
          id?: string
          input_description?: string | null
          is_autonomous?: boolean | null
          is_schedulable?: boolean | null
          metadata?: Json | null
          name: string
          output_description?: string | null
          related_skills?: string[] | null
          slash_command?: string | null
          slug: string
          source_plugin?: string | null
          status?: string | null
          tags?: string[] | null
          updated_at?: string | null
        }
        Update: {
          category?: string
          created_at?: string | null
          description?: string
          detailed_description?: string | null
          example_use_cases?: string[] | null
          id?: string
          input_description?: string | null
          is_autonomous?: boolean | null
          is_schedulable?: boolean | null
          metadata?: Json | null
          name?: string
          output_description?: string | null
          related_skills?: string[] | null
          slash_command?: string | null
          slug?: string
          source_plugin?: string | null
          status?: string | null
          tags?: string[] | null
          updated_at?: string | null
        }
        Relationships: []
      }
      social_auth_tokens: {
        Row: {
          access_token: string
          client_profile_id: string
          created_at: string
          expires_at: string | null
          id: string
          provider: string
          raw_profile: Json | null
          refresh_token: string | null
          scopes: string[] | null
          token_type: string | null
          updated_at: string
        }
        Insert: {
          access_token: string
          client_profile_id: string
          created_at?: string
          expires_at?: string | null
          id?: string
          provider: string
          raw_profile?: Json | null
          refresh_token?: string | null
          scopes?: string[] | null
          token_type?: string | null
          updated_at?: string
        }
        Update: {
          access_token?: string
          client_profile_id?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          provider?: string
          raw_profile?: Json | null
          refresh_token?: string | null
          scopes?: string[] | null
          token_type?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "social_auth_tokens_client_profile_id_fkey"
            columns: ["client_profile_id"]
            isOneToOne: false
            referencedRelation: "client_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      space_activity: {
        Row: {
          actor: string | null
          created_at: string | null
          description: string
          id: string
          metadata: Json | null
          owner_id: string
          space_id: string
          type: string
        }
        Insert: {
          actor?: string | null
          created_at?: string | null
          description: string
          id?: string
          metadata?: Json | null
          owner_id: string
          space_id: string
          type: string
        }
        Update: {
          actor?: string | null
          created_at?: string | null
          description?: string
          id?: string
          metadata?: Json | null
          owner_id?: string
          space_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "space_activity_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      space_contacts: {
        Row: {
          avatar_url: string | null
          bio: string | null
          city: string | null
          company: string | null
          country: string | null
          created_at: string | null
          dedup_key: string | null
          email: string | null
          id: string
          industry: string | null
          job_title: string | null
          lead_score: number | null
          linkedin_url: string | null
          metadata: Json | null
          name: string
          owner_id: string
          phone: string | null
          role: string | null
          source: string | null
          space_id: string
          state: string | null
          tags: string[] | null
          updated_at: string | null
          website: string | null
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          city?: string | null
          company?: string | null
          country?: string | null
          created_at?: string | null
          dedup_key?: string | null
          email?: string | null
          id?: string
          industry?: string | null
          job_title?: string | null
          lead_score?: number | null
          linkedin_url?: string | null
          metadata?: Json | null
          name: string
          owner_id: string
          phone?: string | null
          role?: string | null
          source?: string | null
          space_id: string
          state?: string | null
          tags?: string[] | null
          updated_at?: string | null
          website?: string | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          city?: string | null
          company?: string | null
          country?: string | null
          created_at?: string | null
          dedup_key?: string | null
          email?: string | null
          id?: string
          industry?: string | null
          job_title?: string | null
          lead_score?: number | null
          linkedin_url?: string | null
          metadata?: Json | null
          name?: string
          owner_id?: string
          phone?: string | null
          role?: string | null
          source?: string | null
          space_id?: string
          state?: string | null
          tags?: string[] | null
          updated_at?: string | null
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "space_contacts_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      space_events: {
        Row: {
          attendees: string[] | null
          color: string | null
          created_at: string | null
          description: string | null
          end_at: string | null
          event_type: string | null
          external_id: string | null
          id: string
          is_all_day: boolean | null
          location: string | null
          meeting_url: string | null
          owner_id: string
          recurrence_rule: string | null
          reminder_minutes: number[] | null
          space_id: string
          start_at: string
          tags: string[] | null
          title: string
          updated_at: string | null
        }
        Insert: {
          attendees?: string[] | null
          color?: string | null
          created_at?: string | null
          description?: string | null
          end_at?: string | null
          event_type?: string | null
          external_id?: string | null
          id?: string
          is_all_day?: boolean | null
          location?: string | null
          meeting_url?: string | null
          owner_id: string
          recurrence_rule?: string | null
          reminder_minutes?: number[] | null
          space_id: string
          start_at: string
          tags?: string[] | null
          title: string
          updated_at?: string | null
        }
        Update: {
          attendees?: string[] | null
          color?: string | null
          created_at?: string | null
          description?: string | null
          end_at?: string | null
          event_type?: string | null
          external_id?: string | null
          id?: string
          is_all_day?: boolean | null
          location?: string | null
          meeting_url?: string | null
          owner_id?: string
          recurrence_rule?: string | null
          reminder_minutes?: number[] | null
          space_id?: string
          start_at?: string
          tags?: string[] | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "space_events_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      space_files: {
        Row: {
          created_at: string | null
          file_type: string | null
          file_url: string
          folder: string | null
          id: string
          name: string
          owner_id: string
          size_bytes: number | null
          space_id: string
          tags: string[] | null
        }
        Insert: {
          created_at?: string | null
          file_type?: string | null
          file_url: string
          folder?: string | null
          id?: string
          name: string
          owner_id: string
          size_bytes?: number | null
          space_id: string
          tags?: string[] | null
        }
        Update: {
          created_at?: string | null
          file_type?: string | null
          file_url?: string
          folder?: string | null
          id?: string
          name?: string
          owner_id?: string
          size_bytes?: number | null
          space_id?: string
          tags?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "space_files_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      space_notes: {
        Row: {
          content: string | null
          created_at: string | null
          id: string
          owner_id: string
          space_id: string
          tags: string[] | null
          title: string
          updated_at: string | null
        }
        Insert: {
          content?: string | null
          created_at?: string | null
          id?: string
          owner_id: string
          space_id: string
          tags?: string[] | null
          title: string
          updated_at?: string | null
        }
        Update: {
          content?: string | null
          created_at?: string | null
          id?: string
          owner_id?: string
          space_id?: string
          tags?: string[] | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "space_notes_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      space_tasks: {
        Row: {
          archived_at: string | null
          assignee: string | null
          category: string | null
          contact_id: string | null
          created_at: string | null
          description: string | null
          due_date: string | null
          id: string
          owner_id: string
          owner_type: string | null
          priority: string | null
          sort_order: number | null
          space_id: string
          status: string | null
          tags: string[] | null
          task_type: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          archived_at?: string | null
          assignee?: string | null
          category?: string | null
          contact_id?: string | null
          created_at?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          owner_id: string
          owner_type?: string | null
          priority?: string | null
          sort_order?: number | null
          space_id: string
          status?: string | null
          tags?: string[] | null
          task_type?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          archived_at?: string | null
          assignee?: string | null
          category?: string | null
          contact_id?: string | null
          created_at?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          owner_id?: string
          owner_type?: string | null
          priority?: string | null
          sort_order?: number | null
          space_id?: string
          status?: string | null
          tags?: string[] | null
          task_type?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "space_tasks_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "space_contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "space_tasks_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      space_transactions: {
        Row: {
          amount: number
          category: string | null
          created_at: string | null
          currency: string | null
          date: string
          description: string | null
          external_id: string | null
          id: string
          owner_id: string
          space_id: string
          tags: string[] | null
          type: string
        }
        Insert: {
          amount: number
          category?: string | null
          created_at?: string | null
          currency?: string | null
          date: string
          description?: string | null
          external_id?: string | null
          id?: string
          owner_id: string
          space_id: string
          tags?: string[] | null
          type: string
        }
        Update: {
          amount?: number
          category?: string | null
          created_at?: string | null
          currency?: string | null
          date?: string
          description?: string | null
          external_id?: string | null
          id?: string
          owner_id?: string
          space_id?: string
          tags?: string[] | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "space_transactions_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      spaces: {
        Row: {
          avatar_url: string | null
          color: string | null
          contact_info: Json | null
          created_at: string | null
          description: string | null
          goals: Json | null
          hidden_sections: string[] | null
          icon: string | null
          id: string
          is_active: boolean | null
          name: string
          owner_id: string
          parent_space_id: string | null
          sort_order: number | null
          updated_at: string | null
        }
        Insert: {
          avatar_url?: string | null
          color?: string | null
          contact_info?: Json | null
          created_at?: string | null
          description?: string | null
          goals?: Json | null
          hidden_sections?: string[] | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          owner_id: string
          parent_space_id?: string | null
          sort_order?: number | null
          updated_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          color?: string | null
          contact_info?: Json | null
          created_at?: string | null
          description?: string | null
          goals?: Json | null
          hidden_sections?: string[] | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          owner_id?: string
          parent_space_id?: string | null
          sort_order?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "spaces_parent_space_id_fkey"
            columns: ["parent_space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      specialist_bots: {
        Row: {
          active: boolean | null
          card_slug: string
          created_at: string | null
          id: string
          telegram_bot_id: number
          telegram_username: string | null
          token_hash: string
        }
        Insert: {
          active?: boolean | null
          card_slug: string
          created_at?: string | null
          id?: string
          telegram_bot_id: number
          telegram_username?: string | null
          token_hash: string
        }
        Update: {
          active?: boolean | null
          card_slug?: string
          created_at?: string | null
          id?: string
          telegram_bot_id?: number
          telegram_username?: string | null
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "specialist_bots_card_slug_fkey"
            columns: ["card_slug"]
            isOneToOne: false
            referencedRelation: "personality_card_full"
            referencedColumns: ["card_slug"]
          },
          {
            foreignKeyName: "specialist_bots_card_slug_fkey"
            columns: ["card_slug"]
            isOneToOne: false
            referencedRelation: "personality_cards"
            referencedColumns: ["slug"]
          },
        ]
      }
      specialist_conversations: {
        Row: {
          bot_id: string
          content: string
          created_at: string | null
          id: string
          role: string
          telegram_message_id: number | null
          telegram_user_id: number
        }
        Insert: {
          bot_id: string
          content: string
          created_at?: string | null
          id?: string
          role: string
          telegram_message_id?: number | null
          telegram_user_id: number
        }
        Update: {
          bot_id?: string
          content?: string
          created_at?: string | null
          id?: string
          role?: string
          telegram_message_id?: number | null
          telegram_user_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "specialist_conversations_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: false
            referencedRelation: "specialist_bots"
            referencedColumns: ["id"]
          },
        ]
      }
      stripe_customers: {
        Row: {
          client_profile_id: string | null
          created_at: string
          email: string | null
          id: string
          metadata: Json | null
          name: string | null
          stripe_customer_id: string
          updated_at: string
        }
        Insert: {
          client_profile_id?: string | null
          created_at?: string
          email?: string | null
          id?: string
          metadata?: Json | null
          name?: string | null
          stripe_customer_id: string
          updated_at?: string
        }
        Update: {
          client_profile_id?: string | null
          created_at?: string
          email?: string | null
          id?: string
          metadata?: Json | null
          name?: string | null
          stripe_customer_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "stripe_customers_client_profile_id_fkey"
            columns: ["client_profile_id"]
            isOneToOne: false
            referencedRelation: "client_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      structured_outputs: {
        Row: {
          agent_id: string | null
          created_at: string | null
          description: string | null
          display_name: string
          extract_on: string | null
          id: string
          is_active: boolean | null
          name: string
          output_schema: Json
          updated_at: string | null
          webhook_enabled: boolean | null
          webhook_url: string | null
        }
        Insert: {
          agent_id?: string | null
          created_at?: string | null
          description?: string | null
          display_name: string
          extract_on?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          output_schema: Json
          updated_at?: string | null
          webhook_enabled?: boolean | null
          webhook_url?: string | null
        }
        Update: {
          agent_id?: string | null
          created_at?: string | null
          description?: string | null
          display_name?: string
          extract_on?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          output_schema?: Json
          updated_at?: string | null
          webhook_enabled?: boolean | null
          webhook_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "structured_outputs_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "structured_outputs_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "personality_card_full"
            referencedColumns: ["agent_id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          amount: number | null
          cancel_at: string | null
          canceled_at: string | null
          client_profile_id: string | null
          created_at: string
          currency: string | null
          current_period_end: string | null
          current_period_start: string | null
          id: string
          interval: string | null
          metadata: Json | null
          product_id: string | null
          status: string
          stripe_customer_id: string | null
          stripe_price_id: string | null
          stripe_subscription_id: string
          trial_end: string | null
          trial_start: string | null
          updated_at: string
        }
        Insert: {
          amount?: number | null
          cancel_at?: string | null
          canceled_at?: string | null
          client_profile_id?: string | null
          created_at?: string
          currency?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          interval?: string | null
          metadata?: Json | null
          product_id?: string | null
          status?: string
          stripe_customer_id?: string | null
          stripe_price_id?: string | null
          stripe_subscription_id: string
          trial_end?: string | null
          trial_start?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number | null
          cancel_at?: string | null
          canceled_at?: string | null
          client_profile_id?: string | null
          created_at?: string
          currency?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          interval?: string | null
          metadata?: Json | null
          product_id?: string | null
          status?: string
          stripe_customer_id?: string | null
          stripe_price_id?: string | null
          stripe_subscription_id?: string
          trial_end?: string | null
          trial_start?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_client_profile_id_fkey"
            columns: ["client_profile_id"]
            isOneToOne: false
            referencedRelation: "client_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "product_catalog"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_stripe_customer_id_fkey"
            columns: ["stripe_customer_id"]
            isOneToOne: false
            referencedRelation: "stripe_customers"
            referencedColumns: ["id"]
          },
        ]
      }
      tags: {
        Row: {
          category: string | null
          color: string | null
          created_at: string
          description: string | null
          id: string
          name: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          category?: string | null
          color?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          category?: string | null
          color?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      task_runs: {
        Row: {
          completed_at: string | null
          cost_cents: number | null
          created_at: string | null
          duration_ms: number | null
          entity_id: string
          error: string | null
          escalated_to: string | null
          escalation_resolved: boolean | null
          id: string
          output_data: Json | null
          output_summary: string | null
          retry_count: number | null
          started_at: string | null
          status: string
        }
        Insert: {
          completed_at?: string | null
          cost_cents?: number | null
          created_at?: string | null
          duration_ms?: number | null
          entity_id: string
          error?: string | null
          escalated_to?: string | null
          escalation_resolved?: boolean | null
          id?: string
          output_data?: Json | null
          output_summary?: string | null
          retry_count?: number | null
          started_at?: string | null
          status?: string
        }
        Update: {
          completed_at?: string | null
          cost_cents?: number | null
          created_at?: string | null
          duration_ms?: number | null
          entity_id?: string
          error?: string | null
          escalated_to?: string | null
          escalation_resolved?: boolean | null
          id?: string
          output_data?: Json | null
          output_summary?: string | null
          retry_count?: number | null
          started_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_runs_operation_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "dashboard_cost"
            referencedColumns: ["operation_id"]
          },
          {
            foreignKeyName: "task_runs_operation_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "dashboard_health"
            referencedColumns: ["operation_id"]
          },
          {
            foreignKeyName: "task_runs_operation_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "operations"
            referencedColumns: ["id"]
          },
        ]
      }
      telegram_conversations: {
        Row: {
          bot_id: string
          chat_id: number
          content: string | null
          created_at: string | null
          id: string
          metadata: Json | null
          role: string
          session_id: string | null
          tool_calls: Json | null
          tool_results: Json | null
        }
        Insert: {
          bot_id: string
          chat_id: number
          content?: string | null
          created_at?: string | null
          id?: string
          metadata?: Json | null
          role: string
          session_id?: string | null
          tool_calls?: Json | null
          tool_results?: Json | null
        }
        Update: {
          bot_id?: string
          chat_id?: number
          content?: string | null
          created_at?: string | null
          id?: string
          metadata?: Json | null
          role?: string
          session_id?: string | null
          tool_calls?: Json | null
          tool_results?: Json | null
        }
        Relationships: []
      }
      template_suggestions: {
        Row: {
          change_description: string
          change_type: string
          confidence: number
          created_at: string | null
          hypothesis: string
          id: string
          optimization_id: string | null
          priority: string | null
          source: string | null
          status: string | null
          supporting_evidence: Json
          template_id: string
        }
        Insert: {
          change_description: string
          change_type: string
          confidence: number
          created_at?: string | null
          hypothesis: string
          id?: string
          optimization_id?: string | null
          priority?: string | null
          source?: string | null
          status?: string | null
          supporting_evidence?: Json
          template_id: string
        }
        Update: {
          change_description?: string
          change_type?: string
          confidence?: number
          created_at?: string | null
          hypothesis?: string
          id?: string
          optimization_id?: string | null
          priority?: string | null
          source?: string | null
          status?: string | null
          supporting_evidence?: Json
          template_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "template_suggestions_optimization_id_fkey"
            columns: ["optimization_id"]
            isOneToOne: false
            referencedRelation: "call_optimizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "template_suggestions_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "call_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      test_bot_profiles: {
        Row: {
          base_persona: string
          behavior_modifiers: Json | null
          created_at: string | null
          difficulty_range: number[] | null
          effectiveness_score: number | null
          id: string
          is_active: boolean | null
          model: string | null
          name: string
          parent_id: string | null
          test_run_count: number | null
          updated_at: string | null
          version: number | null
          weakness_targets: string[] | null
        }
        Insert: {
          base_persona: string
          behavior_modifiers?: Json | null
          created_at?: string | null
          difficulty_range?: number[] | null
          effectiveness_score?: number | null
          id?: string
          is_active?: boolean | null
          model?: string | null
          name: string
          parent_id?: string | null
          test_run_count?: number | null
          updated_at?: string | null
          version?: number | null
          weakness_targets?: string[] | null
        }
        Update: {
          base_persona?: string
          behavior_modifiers?: Json | null
          created_at?: string | null
          difficulty_range?: number[] | null
          effectiveness_score?: number | null
          id?: string
          is_active?: boolean | null
          model?: string | null
          name?: string
          parent_id?: string | null
          test_run_count?: number | null
          updated_at?: string | null
          version?: number | null
          weakness_targets?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "test_bot_profiles_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "test_bot_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      test_call_transcripts: {
        Row: {
          created_at: string | null
          id: string
          speaker: string
          test_run_id: string
          text: string
          timestamp_ms: number
        }
        Insert: {
          created_at?: string | null
          id?: string
          speaker: string
          test_run_id: string
          text: string
          timestamp_ms: number
        }
        Update: {
          created_at?: string | null
          id?: string
          speaker?: string
          test_run_id?: string
          text?: string
          timestamp_ms?: number
        }
        Relationships: [
          {
            foreignKeyName: "test_call_transcripts_test_run_id_fkey"
            columns: ["test_run_id"]
            isOneToOne: false
            referencedRelation: "call_test_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      trial_signup_tokens: {
        Row: {
          business_name: string | null
          client_profile_id: string | null
          created_at: string | null
          email: string
          expires_at: string
          first_name: string | null
          id: string
          last_name: string | null
          phone: string | null
          redeemed_at: string | null
          source: string
          source_metadata: Json | null
          token: string
          website_url: string | null
        }
        Insert: {
          business_name?: string | null
          client_profile_id?: string | null
          created_at?: string | null
          email: string
          expires_at?: string
          first_name?: string | null
          id?: string
          last_name?: string | null
          phone?: string | null
          redeemed_at?: string | null
          source?: string
          source_metadata?: Json | null
          token?: string
          website_url?: string | null
        }
        Update: {
          business_name?: string | null
          client_profile_id?: string | null
          created_at?: string | null
          email?: string
          expires_at?: string
          first_name?: string | null
          id?: string
          last_name?: string | null
          phone?: string | null
          redeemed_at?: string | null
          source?: string
          source_metadata?: Json | null
          token?: string
          website_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "trial_signup_tokens_client_profile_id_fkey"
            columns: ["client_profile_id"]
            isOneToOne: false
            referencedRelation: "client_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_agent_preferences: {
        Row: {
          created_at: string
          id: string
          preferences: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          preferences?: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          preferences?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vcard_delivery_log: {
        Row: {
          agent_name: string
          avatar_url: string | null
          client_profile_id: string
          created_at: string | null
          error_message: string | null
          id: string
          sent_at: string | null
          status: string
          storage_path: string | null
          triggered_by: string
          vcard_hash: string
        }
        Insert: {
          agent_name: string
          avatar_url?: string | null
          client_profile_id: string
          created_at?: string | null
          error_message?: string | null
          id?: string
          sent_at?: string | null
          status?: string
          storage_path?: string | null
          triggered_by?: string
          vcard_hash: string
        }
        Update: {
          agent_name?: string
          avatar_url?: string | null
          client_profile_id?: string
          created_at?: string | null
          error_message?: string | null
          id?: string
          sent_at?: string | null
          status?: string
          storage_path?: string | null
          triggered_by?: string
          vcard_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "vcard_delivery_log_client_profile_id_fkey"
            columns: ["client_profile_id"]
            isOneToOne: false
            referencedRelation: "client_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      voice_configs: {
        Row: {
          agent_id: string | null
          background_audio_enabled: boolean | null
          background_audio_url: string | null
          created_at: string | null
          filler_words_enabled: boolean | null
          id: string
          similarity_boost: number | null
          speaking_rate: number | null
          stability: number | null
          stt_language: string | null
          stt_provider: string | null
          tts_model: string | null
          tts_provider: string | null
          tts_voice_id: string | null
          updated_at: string | null
        }
        Insert: {
          agent_id?: string | null
          background_audio_enabled?: boolean | null
          background_audio_url?: string | null
          created_at?: string | null
          filler_words_enabled?: boolean | null
          id?: string
          similarity_boost?: number | null
          speaking_rate?: number | null
          stability?: number | null
          stt_language?: string | null
          stt_provider?: string | null
          tts_model?: string | null
          tts_provider?: string | null
          tts_voice_id?: string | null
          updated_at?: string | null
        }
        Update: {
          agent_id?: string | null
          background_audio_enabled?: boolean | null
          background_audio_url?: string | null
          created_at?: string | null
          filler_words_enabled?: boolean | null
          id?: string
          similarity_boost?: number | null
          speaking_rate?: number | null
          stability?: number | null
          stt_language?: string | null
          stt_provider?: string | null
          tts_model?: string | null
          tts_provider?: string | null
          tts_voice_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "voice_configs_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: true
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voice_configs_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: true
            referencedRelation: "personality_card_full"
            referencedColumns: ["agent_id"]
          },
        ]
      }
      webhook_logs: {
        Row: {
          attempt_number: number | null
          created_at: string
          duration_ms: number | null
          endpoint: string
          error_message: string | null
          id: string
          lead_id: string | null
          provider: string
          request_payload: Json | null
          response_body: Json | null
          response_status: number | null
          success: boolean | null
        }
        Insert: {
          attempt_number?: number | null
          created_at?: string
          duration_ms?: number | null
          endpoint: string
          error_message?: string | null
          id?: string
          lead_id?: string | null
          provider: string
          request_payload?: Json | null
          response_body?: Json | null
          response_status?: number | null
          success?: boolean | null
        }
        Update: {
          attempt_number?: number | null
          created_at?: string
          duration_ms?: number | null
          endpoint?: string
          error_message?: string | null
          id?: string
          lead_id?: string | null
          provider?: string
          request_payload?: Json | null
          response_body?: Json | null
          response_status?: number | null
          success?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "webhook_logs_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      webrtc_debug_logs: {
        Row: {
          call_id: string | null
          created_at: string | null
          extra: Json | null
          id: string
          message: string | null
          step: string
          user_agent: string | null
        }
        Insert: {
          call_id?: string | null
          created_at?: string | null
          extra?: Json | null
          id?: string
          message?: string | null
          step: string
          user_agent?: string | null
        }
        Update: {
          call_id?: string | null
          created_at?: string | null
          extra?: Json | null
          id?: string
          message?: string | null
          step?: string
          user_agent?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      dashboard_cost: {
        Row: {
          avg_cost_per_run_cents: number | null
          budget_used_pct: number | null
          cadence: string | null
          cost_30d_cents: number | null
          cost_7d_cents: number | null
          cost_tier: number | null
          cost_today_cents: number | null
          cost_trend_pct: number | null
          department: string | null
          max_cost_cents: number | null
          name: string | null
          operation_id: string | null
          runs_30d: number | null
          runs_7d: number | null
          runs_today: number | null
          slug: string | null
        }
        Relationships: []
      }
      dashboard_department_summary: {
        Row: {
          active_operations: number | null
          avg_success_rate_7d: number | null
          daily_ops: number | null
          department: string | null
          event_driven_ops: number | null
          monthly_ops: number | null
          on_demand_ops: number | null
          personality_cards: number | null
          tier_1_count: number | null
          tier_2_count: number | null
          tier_3_count: number | null
          total_cost_7d_cents: number | null
          total_operations: number | null
          total_runs_7d: number | null
          weekly_ops: number | null
        }
        Relationships: []
      }
      dashboard_health: {
        Row: {
          active: boolean | null
          avg_duration_7d_ms: number | null
          cadence: string | null
          cost_tier: number | null
          department: string | null
          errors_7d: number | null
          health_status: string | null
          last_run_at: string | null
          last_run_duration_ms: number | null
          last_run_error: string | null
          last_run_retries: number | null
          last_run_status: string | null
          name: string | null
          operation_id: string | null
          runs_7d: number | null
          slug: string | null
          success_rate_7d: number | null
          successes_7d: number | null
          total_cost_7d_cents: number | null
        }
        Relationships: []
      }
      dashboard_summary: {
        Row: {
          agent_emoji: string | null
          agent_id: string | null
          agent_name: string | null
          agent_role: string | null
          commitments_active: number | null
          commitments_overdue: number | null
          conversations_this_week: number | null
          goals_tracked: number | null
          last_interaction: string | null
          preferences_learned: number | null
          promises_kept: number | null
          promises_made: number | null
          relationship_days: number | null
          relationship_started: string | null
          tasks_active: number | null
          tasks_completed_this_week: number | null
          tasks_completed_total: number | null
          tasks_planned: number | null
          total_conversations: number | null
          total_memories: number | null
          total_tasks_completed: number | null
          trust_score_percent: number | null
          user_id: string | null
        }
        Relationships: []
      }
      personality_card_full: {
        Row: {
          active: boolean | null
          age_presentation: string | null
          agent_id: string | null
          agent_public: boolean | null
          agent_voice: string | null
          avatar_url: string | null
          bio: string | null
          card_id: string | null
          card_slug: string | null
          communication_style: string | null
          department: string | null
          gender: string | null
          name: string | null
          personality_summary: string | null
          primary_color: string | null
          runs_7d: number | null
          success_rate_7d: number | null
          title: string | null
          total_operations: number | null
          tuning: Json | null
        }
        Relationships: []
      }
      twilio_number_pool: {
        Row: {
          assigned_at: string | null
          assigned_user_id: string | null
          created_at: string | null
          friendly_name: string | null
          id: string | null
          last_recycled_at: string | null
          phone_number: string | null
          provider: string | null
          status: string | null
          twilio_sid: string | null
          updated_at: string | null
        }
        Insert: {
          assigned_at?: string | null
          assigned_user_id?: string | null
          created_at?: string | null
          friendly_name?: string | null
          id?: string | null
          last_recycled_at?: string | null
          phone_number?: string | null
          provider?: string | null
          status?: string | null
          twilio_sid?: string | null
          updated_at?: string | null
        }
        Update: {
          assigned_at?: string | null
          assigned_user_id?: string | null
          created_at?: string | null
          friendly_name?: string | null
          id?: string | null
          last_recycled_at?: string | null
          phone_number?: string | null
          provider?: string | null
          status?: string | null
          twilio_sid?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      aggregate_operation_metrics: {
        Args: { p_date: string; p_period: string }
        Returns: number
      }
      assign_trial_account:
        | {
            Args: { p_ghl_contact_id?: string; p_new_email: string }
            Returns: Json
          }
        | {
            Args: {
              p_ghl_contact_id?: string
              p_new_email: string
              p_user_id?: string
            }
            Returns: Json
          }
      auto_archive_done_space_tasks: { Args: never; Returns: undefined }
      complete_task_run: {
        Args: {
          p_cost_cents?: number
          p_error?: string
          p_escalated_to?: string
          p_output_data?: Json
          p_output_summary?: string
          p_run_id: string
          p_status?: string
        }
        Returns: undefined
      }
      get_clients_without_soul_docs: {
        Args: never
        Returns: {
          id: string
        }[]
      }
      get_next_available_account: {
        Args: never
        Returns: {
          account_id: string
          phone_number: string
          placeholder_email: string
          twilio_sid: string
          user_id: string
        }[]
      }
      get_pool_status: { Args: never; Returns: Json }
      get_profile_by_signup_token: { Args: { p_token: string }; Returns: Json }
      get_profile_for_welcome: { Args: { p_profile_id: string }; Returns: Json }
      get_trial_day: { Args: { profile_id: string }; Returns: number }
      get_trial_signup_token: { Args: { p_token: string }; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_bot_test_count: { Args: { bot_id: string }; Returns: undefined }
      increment_soul_doc_interaction: {
        Args: { p_client_id: string }
        Returns: undefined
      }
      log_task_run: {
        Args: {
          p_cost_cents?: number
          p_duration_ms?: number
          p_error?: string
          p_escalated_to?: string
          p_operation_slug: string
          p_output_data?: Json
          p_output_summary?: string
          p_status?: string
        }
        Returns: string
      }
      recycle_trial_account: { Args: { p_account_id: string }; Returns: Json }
      search_memory_embeddings: {
        Args: {
          p_client_profile_id: string
          p_embedding: string
          p_limit?: number
          p_modality_filter?: string
        }
        Returns: {
          category: string
          confidence: number
          content: string
          created_at: string
          id: string
          media_metadata: Json
          media_url: string
          modality: string
          similarity: number
          source: string
          tags: string[]
        }[]
      }
      search_similar_learnings: {
        Args: { p_agent_ids: string[]; p_limit?: number; p_threshold?: number }
        Returns: {
          similarity: number
          source_id: string
          target_id: string
        }[]
      }
      start_task_run: { Args: { p_operation_slug: string }; Returns: string }
      update_knowledge_score: {
        Args: {
          p_agent_id: string
          p_increment?: number
          p_source_type: string
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
      call_outcome:
        | "booked"
        | "callback"
        | "not_interested"
        | "info_only"
        | "transferred"
        | "voicemail"
      knowledge_category:
        | "faq"
        | "product"
        | "process"
        | "objection"
        | "preference"
        | "general"
      sentiment_type: "positive" | "neutral" | "negative"
      signup_source:
        | "voice_demo"
        | "web_widget"
        | "direct_link"
        | "social_onboard"
        | "website"
        | "auth_page"
        | "trial_signup"
      suggestion_status: "pending" | "approved" | "rejected" | "edited"
      trial_status:
        | "demo"
        | "trial_pending"
        | "trial_active"
        | "trial_expired"
        | "converted"
        | "churned"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user"],
      call_outcome: [
        "booked",
        "callback",
        "not_interested",
        "info_only",
        "transferred",
        "voicemail",
      ],
      knowledge_category: [
        "faq",
        "product",
        "process",
        "objection",
        "preference",
        "general",
      ],
      sentiment_type: ["positive", "neutral", "negative"],
      signup_source: [
        "voice_demo",
        "web_widget",
        "direct_link",
        "social_onboard",
        "website",
        "auth_page",
        "trial_signup",
      ],
      suggestion_status: ["pending", "approved", "rejected", "edited"],
      trial_status: [
        "demo",
        "trial_pending",
        "trial_active",
        "trial_expired",
        "converted",
        "churned",
      ],
    },
  },
} as const
