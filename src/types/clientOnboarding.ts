// Types for client onboarding and delivery workflow

export interface ClientOnboardingData {
  // Business Information (captured by agent)
  business_name: string;
  industry: string;
  website_url?: string;
  contact_name: string;
  contact_email: string;
  contact_phone?: string;
  
  // Goals & Use Case (captured by agent)
  primary_goal: 'bookings' | 'lead_capture' | 'support' | 'sales' | 'other';
  secondary_goals?: string[];
  pain_points?: string[];
  
  // Services/Products (from intake form)
  services_offered?: string[];
  typical_customer_questions?: string[];
  
  // Branding Preferences (from intake form)
  brand_voice?: 'professional' | 'friendly' | 'casual' | 'luxury' | 'energetic';
  preferred_greeting?: string;
  
  // Technical Details (from intake form)
  website_platform?: 'wordpress' | 'shopify' | 'wix' | 'squarespace' | 'godaddy' | 'webflow' | 'custom' | 'unknown';
  has_technical_access?: boolean;
  
  // Status tracking
  intake_status: 'pending' | 'in_progress' | 'completed';
  agent_id?: string;
  created_at?: string;
  completed_at?: string;
}

export interface WelcomePackageData {
  // Client info
  client_name: string;
  business_name: string;
  
  // Agent configuration summary
  agent_name: string;
  agent_role: string;
  agent_avatar_url?: string;
  agent_description?: string;
  
  // Visual branding
  primary_color: string;
  secondary_color?: string;
  
  // Personality & Voice
  personality_summary?: string;
  voice_name?: string;
  greeting_message?: string;
  
  // Knowledge base summary
  knowledge_sources: Array<{
    title: string;
    type: 'url' | 'file' | 'manual';
    category?: string;
  }>;
  
  // Context fields (what the agent captures)
  context_fields: Array<{
    label: string;
    purpose: string;
  }>;
  
  // Goals & metrics
  primary_goal: string;
  success_metrics?: string[];
  
  // Access details
  dashboard_url?: string;
  embed_url: string;
  
  // Support
  support_email?: string;
  support_phone?: string;
}

export interface OnboardingQuestion {
  id: string;
  question: string;
  type: 'text' | 'textarea' | 'select' | 'multiselect' | 'radio';
  options?: string[];
  placeholder?: string;
  required?: boolean;
  category: 'business' | 'goals' | 'branding' | 'technical';
}

// Standard onboarding questions for the intake form
export const ONBOARDING_QUESTIONS: OnboardingQuestion[] = [
  // Business Details
  {
    id: 'services_offered',
    question: 'What are your main services or products?',
    type: 'textarea',
    placeholder: 'e.g., Haircuts, Color treatments, Beard trims...',
    required: true,
    category: 'business',
  },
  {
    id: 'typical_customer_questions',
    question: 'What are the most common questions your customers ask?',
    type: 'textarea',
    placeholder: 'e.g., What are your hours? Do you take walk-ins? How much is a haircut?',
    category: 'business',
  },
  {
    id: 'special_offers',
    question: 'Do you have any current promotions or special offers?',
    type: 'textarea',
    placeholder: 'e.g., 20% off first visit, referral discounts...',
    category: 'business',
  },
  
  // Branding
  {
    id: 'brand_voice',
    question: 'How would you describe your brand personality?',
    type: 'radio',
    options: ['Professional & Polished', 'Friendly & Warm', 'Casual & Relaxed', 'Luxury & Exclusive', 'Energetic & Fun'],
    required: true,
    category: 'branding',
  },
  {
    id: 'preferred_greeting',
    question: 'How should your AI greet customers?',
    type: 'text',
    placeholder: 'e.g., "Hi! Thanks for reaching out to [Business Name]..."',
    category: 'branding',
  },
  
  // Technical
  {
    id: 'website_platform',
    question: 'What platform is your website built on?',
    type: 'select',
    options: ['WordPress', 'Shopify', 'Wix', 'Squarespace', 'GoDaddy', 'Webflow', 'Custom/Other', "I don't know"],
    category: 'technical',
  },
  {
    id: 'has_technical_access',
    question: 'Can you access your website settings to add code?',
    type: 'radio',
    options: ['Yes, I can do this myself', 'No, I have a developer/webmaster', 'I\'m not sure'],
    category: 'technical',
  },
];
