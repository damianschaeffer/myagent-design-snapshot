// Service icons mapping for capability/service display
// Each service gets a meaningful icon for visual identification

import {
  Phone,
  MessageSquare,
  PhoneCall,
  MapPin,
  MessageCircle,
  Inbox,
  Calendar,
  Bell,
  Globe,
  Star,
  FolderSync,
  Reply,
  Users,
  Zap,
  Send,
  Share2,
  Pencil,
  FileText,
  HelpCircle,
  LayoutGrid,
  ClipboardList,
  UserPlus,
  CreditCard,
  FileCheck,
  RotateCcw,
  Wallet,
  Receipt,
  ShoppingCart,
  Tag,
  Smartphone,
  CheckCircle,
  MessagesSquare,
  Bot,
  Voicemail,
  TrendingUp,
  Target,
  FileSignature,
  Upload,
  ListChecks,
  BellRing,
  Crown,
  AppWindow,
  Building2,
  Copy,
  Layers,
  Briefcase,
  GraduationCap,
  Gauge,
  Eye,
  Trophy,
  AlertTriangle,
  BarChart3,
  Mic,
  Cable,
  Server,
  Mail,
  ShieldCheck,
  Mailbox,
  Settings,
  Lock,
  Video,
  Search,
  ShieldAlert,
  Store,
  Clock,
  Cake,
  Languages,
  Scale,
  Wrench,
  Headphones,
  Lightbulb,
  Palette,
  Film,
  MailCheck,
  type LucideIcon,
} from "lucide-react";

// Map service names to icons
export const SERVICE_ICONS: Record<string, LucideIcon> = {
  // Never Miss Revenue
  "24/7 Call Answering": Phone,
  "Instant Text Response": MessageSquare,
  
  // Instant Professional Presence
  "Personalized Phone Setup": PhoneCall,
  "Local Business Number": MapPin,
  "Website Chat Widget": MessageCircle,
  "Unified Message Inbox": Inbox,
  
  // Organized Life & Business
  "Smart Scheduling": Calendar,
  "No-Show Prevention": Bell,
  
  // Digital Front Door
  "Instant Website Launch": Globe,
  
  // Trust & Credibility
  "Auto-Review Requests": Star,
  "Online Directory Sync": FolderSync,
  "Auto-Review Responses": Reply,
  
  // Revenue Reactivation
  "Past Customer Outreach": Users,
  "Instant Lead Connection": Zap,
  "Lead Conversation Assistant": Bot,
  
  // Automated Engagement
  "Automatic Follow-Up": Send,
  
  // Content & Visibility
  "Social Post Scheduler": Share2,
  "Content Writing Assistant": Pencil,
  "Custom Lead Forms": FileText,
  "Interactive Quizzes": HelpCircle,
  
  // Process Excellence
  "Visual Sales Pipeline": LayoutGrid,
  "Fair Lead Distribution": UserPlus,
  
  // Financial Control
  "Text-to-Pay Invoicing": CreditCard,
  "Automatic Invoicing": FileCheck,
  "Recurring Payments": RotateCcw,
  "Deposit Collection": Wallet,
  "Quote Generator": Receipt,
  "Abandoned Cart Recovery": ShoppingCart,
  "Discount Code Manager": Tag,
  "Mobile Card Reader": Smartphone,
  "Automatic Receipts": CheckCircle,
  
  // Revenue Acceleration
  "Google Messages Connection": MessagesSquare,
  "Direct Voicemail Drop": Voicemail,
  "Do-It-Yourself Facebook Ads": TrendingUp,
  "Do-It-Yourself Google Ads": Target,
  
  // Business Orchestration
  "Digital Signatures": FileSignature,
  "Secure Document Upload": Upload,
  "New Client Welcome Sequence": ListChecks,
  "Team Task Assignment": ClipboardList,
  "Team Notifications": BellRing,
  "VIP Priority Line": Crown,
  "Branded Client Portal": AppWindow,
  "Custom Mobile App": Smartphone,
  "Multi-Location System Clone": Copy,
  "White-Label Platform Builder": Layers,
  "Applicant Tracking System": Briefcase,
  "Employee Training Portal": GraduationCap,
  
  // Competitive Intelligence
  "Customer Mood Detection": Gauge,
  "Competitor Monitoring": Eye,
  "Team Performance Leaderboard": Trophy,
  "At-Risk Client Alerts": AlertTriangle,
  "Advanced Performance Analytics": BarChart3,
  
  // Enterprise Infrastructure
  "Call Recording & Quality": Mic,
  "Automation Connection Hub": Cable,
  "Professional Website Hosting": Server,
  "Dedicated Email Server": Mail,
  "Business Text Compliance": ShieldCheck,
  "Automated Postcard Mailings": Mailbox,
  "Smart Decision Engine": Settings,
  "Healthcare Data Protection": Lock,
  "Accessibility Compliance": ShieldAlert,
  "Secure Video Hosting": Video,
  "Local Lead Finder": Search,
  
  // Growth & Partnerships
  "Referral Partner Program": Users,
  
  // Strategic Partnership
  "Security Audit Service": ShieldAlert,
  "Merchandise Store Setup": Store,
  "Waitlist Manager": Clock,
  "Birthday Campaign Automation": Cake,
  "Multi-Language Support": Languages,
  "Legal Policy Generator": Scale,
  "Technical Setup Service": Wrench,
  "Priority Support Access": Headphones,
  "Strategy Consultation": Lightbulb,
  "Graphic Design Service": Palette,
  "Video Production Service": Film,
  "Email Delivery Optimization": MailCheck,
};

// Get icon for a service name, fallback to CheckCircle
export const getServiceIcon = (serviceName: string): LucideIcon => {
  return SERVICE_ICONS[serviceName] || CheckCircle;
};
