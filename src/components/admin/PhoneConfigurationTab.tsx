import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { Phone, Plus, Trash2, Copy, CalendarIcon, Clock, Lightbulb, PhoneForwarded, MessageSquare, PhoneOff, ChevronDown, ExternalLink, AlertCircle, AlertTriangle, Mic, PhoneIncoming, ArrowRight, User, Bot, Eye, ShieldCheck, PhoneOff as PhoneBlock, Send, CheckCircle2, Loader2, XCircle } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { supabase } from "@/integrations/supabase/client";

interface CarrierInfo {
  id: string;
  name: string;
  color: string;
  icon: string;
  immediateSteps: string[];
  conditionalSteps: string[];
  cancelCode: string;
  docUrl: string;
  alternatives: string[];
  troubleshooting: string[];
  businessPBX: boolean;
  businessNote?: string;
  /** How to disable voicemail on this carrier */
  disableVoicemail: {
    steps: string[];
    tip?: string;
  };
}

const CARRIER_INSTRUCTIONS: CarrierInfo[] = [
  {
    id: "verizon",
    name: "Verizon",
    color: "#cd040b",
    icon: "📶",
    immediateSteps: [
      "Open your phone's dialer and type: *72{dialNumber} — all as one continuous string",
      "Press Call — you should hear a confirmation tone or message",
      "That's it! All calls now forward immediately to your agent",
    ],
    conditionalSteps: [
      "Open your phone's dialer and type: *71{dialNumber} — all as one continuous string",
      "Press Call — you should hear a confirmation tone or see a success message",
      "Done! Unanswered calls now forward to your agent",
    ],
    cancelCode: "*73",
    docUrl: "https://www.verizon.com/support/call-forwarding-faqs/",
    alternatives: [
      "Via My Verizon app: Account → Device Settings → Call Forwarding",
      "Online: My Verizon account → Settings → Call Forwarding",
    ],
    troubleshooting: [
      "⚠️ Common mistake: You must type *71 AND the 10-digit number together as one string before pressing Call — don't dial *71 by itself",
      "If you get no confirmation tone, try hanging up and dialing again. Some phones need you to wait 3 seconds.",
      "❌ Do NOT use *61 or ##61# codes — those are GSM codes and do not work on Verizon",
    ],
    disableVoicemail: {
      steps: [
        "Open the My Verizon app → Account → Device Settings → Voicemail",
        "Turn off voicemail (or set to 'Disabled')",
        "Alternatively: Call 611 and ask to 'disable voicemail on my line'",
      ],
      tip: "You can also do this at verizon.com → My Account → Device Settings. Changes take effect immediately.",
    },
    businessPBX: true,
    businessNote: "For Verizon Business lines/extensions, use My Business Portal → Call Forwarding settings",
  },
  {
    id: "att",
    name: "AT&T",
    color: "#009fdb",
    icon: "🌐",
    immediateSteps: [
      "Open your phone's dialer and type: *72{dialNumber} — all as one continuous string",
      "Press Call and wait for confirmation",
      "All calls now forward immediately to your agent",
    ],
    conditionalSteps: [
      "Open your phone's dialer and type: *71{dialNumber} — all as one continuous string",
      "Press Call — you should hear a confirmation tone",
      "Done! Unanswered calls now forward to your agent when you don't answer",
    ],
    cancelCode: "*73",
    docUrl: "https://www.att.com/support/article/wireless-call-forwarding/",
    alternatives: [
      "Via myAT&T app: Settings → Call Settings → Call Forwarding",
      "Online: AT&T account → Wireless → Call Forwarding",
    ],
    troubleshooting: [
      "⚠️ Common mistake: Type the code AND number together before pressing Call — don't dial the code by itself",
      "If *71 doesn't work, try **61*1{dialNumber}# instead",
      "Some AT&T accounts may have different codes—check your bill or use the app",
    ],
    disableVoicemail: {
      steps: [
        "Open the myAT&T app → Account → Device Settings → Voicemail",
        "Turn off voicemail",
        "Or dial ##004# to deactivate all conditional forwarding (including voicemail)",
        "Alternatively: Call 611 and ask to 'disable voicemail on my line'",
      ],
      tip: "Disabling voicemail ensures your agent always catches unanswered calls with no competition.",
    },
    businessPBX: true,
    businessNote: "For AT&T Business lines, log into AT&T Business Portal for per-extension settings",
  },
  {
    id: "tmobile",
    name: "T-Mobile",
    color: "#e20074",
    icon: "📱",
    immediateSteps: [
      "Open your phone's dialer and type: **21*{dialNumber}# — all as one continuous string",
      "Press Call and wait for confirmation",
      "All calls now forward immediately to your agent",
    ],
    conditionalSteps: [
      "Open your phone's dialer and type: *71{dialNumber} — all as one continuous string",
      "Press Call — you'll see a confirmation",
      "Done! Unanswered calls now forward to your agent when you don't answer",
    ],
    cancelCode: "*73",
    docUrl: "https://www.t-mobile.com/support/calls/call-forwarding",
    alternatives: [
      "Via T-Mobile app: Settings → Call Forwarding → Enable and add number",
      "Online: T-Mobile account → Settings → Call Management",
    ],
    troubleshooting: [
      "⚠️ Common mistake: Type the entire string before pressing Call — don't dial the code by itself",
      "If *71 doesn't work, try **61*1{dialNumber}# instead",
    ],
    disableVoicemail: {
      steps: [
        "Open the T-Mobile app → More → Profile Settings → Voicemail",
        "Turn off voicemail",
        "Or dial ##002# to deactivate all forwarding/voicemail, then re-activate just call forwarding",
        "Alternatively: Call 611 and ask to 'disable voicemail on my line'",
      ],
      tip: "T-Mobile's app is the fastest way to toggle voicemail off. Takes effect immediately.",
    },
    businessPBX: true,
    businessNote: "T-Mobile Business customers: use T-Mobile Business app or My Account portal",
  },
  {
    id: "sprint",
    name: "Sprint",
    color: "#fade00",
    icon: "⚡",
    immediateSteps: [
      "Open your phone's dialer and type: *72{dialNumber} — all as one continuous string",
      "Press Call — wait for confirmation tone",
      "All calls now forward immediately",
    ],
    conditionalSteps: [
      "Most Sprint lines have migrated to T-Mobile — use the T-Mobile instructions above",
      "If still on Sprint: dial *71{dialNumber} — all as one continuous string",
      "Press Call — you should hear a confirmation",
    ],
    cancelCode: "*73",
    docUrl: "https://support.t-mobile.com/articles/115032876828-call-forwarding",
    alternatives: [
      "Most Sprint lines have migrated to T-Mobile—use T-Mobile codes instead",
    ],
    troubleshooting: [
      "Sprint was acquired by T-Mobile—if codes fail, try T-Mobile codes instead",
      "Contact T-Mobile support to confirm your line migration status",
    ],
    disableVoicemail: {
      steps: [
        "Sprint lines are now on T-Mobile — use the T-Mobile app to disable voicemail",
        "Or call 611 and ask to 'disable voicemail on my line'",
      ],
    },
    businessPBX: false,
  },
  {
    id: "xfinity",
    name: "Xfinity",
    color: "#6138f5",
    icon: "🔗",
    immediateSteps: [
      "Open your phone's dialer and type: *72{dialNumber} — all as one continuous string",
      "Press Call — you should hear two short tones confirming activation",
      "All calls now forward immediately to your agent",
    ],
    conditionalSteps: [
      "Open your phone's dialer and type: *71{dialNumber} — all as one continuous string",
      "Press Call — you should hear a confirmation tone",
      "Done! Calls will forward when you don't answer",
    ],
    cancelCode: "*73",
    docUrl: "https://www.xfinity.com/support/articles/forwarding-calls-voip",
    alternatives: [
      "Via Xfinity app: Account → Manage Services → Phone Settings",
      "Online: Xfinity.com → Account → Phone settings",
    ],
    troubleshooting: [
      "⚠️ Common mistake: Type the code AND number together — don't dial *72 by itself",
      "Contact 1-855-707-7328 if issues persist",
    ],
    disableVoicemail: {
      steps: [
        "Log into Xfinity.com → Account → Phone Settings → Voicemail → Disable",
        "Or via the Xfinity app: Account → Manage Services → Voicemail → Turn Off",
        "Or call 1-855-707-7328 and ask to disable voicemail",
      ],
    },
    businessPBX: true,
    businessNote: "Business Xfinity lines: use the Business Control Center for call forwarding per line",
  },
  {
    id: "spectrum",
    name: "Spectrum",
    color: "#0078d4",
    icon: "📡",
    immediateSteps: [
      "Open your phone's dialer and type: *72{dialNumber} — all as one continuous string",
      "Press Call — wait for confirmation tone or announcement",
      "All calls now forward immediately to your agent",
    ],
    conditionalSteps: [
      "Open your phone's dialer and type: *71{dialNumber} — all as one continuous string",
      "Press Call — you should hear a confirmation",
      "Done! Calls forward only when unanswered",
    ],
    cancelCode: "*73",
    docUrl: "https://www.spectrum.com/support/internet-tv-phone/phone/call-forwarding-voip",
    alternatives: [
      "Via Spectrum app: Account → Phone Settings → Call Forwarding",
      "Online: Spectrum.net → Account → Phone Services",
    ],
    troubleshooting: [
      "⚠️ Common mistake: Type the code AND number together — don't dial *71 by itself",
      "Dial from the actual Spectrum phone line, not another phone",
      "Contact Spectrum at 1-833-267-6487 if issues persist",
    ],
    disableVoicemail: {
      steps: [
        "Log into Spectrum.net → Account → Phone Services → Voicemail → Disable",
        "Or call 1-833-267-6487 and ask to disable voicemail",
      ],
    },
    businessPBX: true,
    businessNote: "Spectrum Business: Business portal has per-extension call routing settings",
  },
  {
    id: "uscellular",
    name: "US Cellular",
    color: "#00843d",
    icon: "🏔️",
    immediateSteps: [
      "Open your phone's dialer and type: *72{dialNumber} — all as one continuous string",
      "Press Call — wait for confirmation tone",
      "All calls now forward immediately",
    ],
    conditionalSteps: [
      "Open your phone's dialer and type: *71{dialNumber} — all as one continuous string",
      "Press Call — you should hear a confirmation tone",
      "Done! Unanswered calls now forward to your agent",
    ],
    cancelCode: "*73",
    docUrl: "https://www.uscellular.com/support/wireless/features/call-forwarding",
    alternatives: [
      "Via US Cellular app: Settings → Call Forwarding",
      "Contact US Cellular support to confirm forwarding is enabled on your plan",
    ],
    troubleshooting: [
      "⚠️ Common mistake: Dial the code AND number together as one string",
      "US Cellular call forwarding may require an additional monthly fee",
      "Some plans may have different feature codes",
    ],
    disableVoicemail: {
      steps: [
        "Open the US Cellular app → Settings → Voicemail → Disable",
        "Or call 611 and ask to 'disable voicemail on my line'",
      ],
    },
    businessPBX: false,
  },
  {
    id: "cricket",
    name: "Cricket",
    color: "#6cc24a",
    icon: "🦗",
    immediateSteps: [
      "Open your phone's dialer and type: *72{dialNumber} — all as one continuous string",
      "Press Call — wait for confirmation tone",
      "All calls now forward immediately",
    ],
    conditionalSteps: [
      "Open your phone's dialer and type: *71{dialNumber} — all as one continuous string",
      "Press Call — you should hear a confirmation",
      "Done! Unanswered calls now forward to your agent",
    ],
    cancelCode: "*73",
    docUrl: "https://www.cricketwireless.com/support/",
    alternatives: [
      "Cricket runs on AT&T's network — AT&T codes typically work",
      "Contact Cricket customer service for plan-specific options",
    ],
    troubleshooting: [
      "⚠️ Common mistake: Type the code AND number together — don't dial the code by itself",
      "Some Cricket plans may not support call forwarding—check your plan",
      "Contact Cricket at 1-855-274-2538 for feature confirmation",
    ],
    disableVoicemail: {
      steps: [
        "Open the myCricket app → Account → Settings → Voicemail → Disable",
        "Or call 611 and ask to 'disable voicemail on my line'",
      ],
      tip: "Cricket runs on AT&T's network. Disabling voicemail works the same way.",
    },
    businessPBX: false,
  },
  {
    id: "metro",
    name: "Metro by T-Mobile",
    color: "#46196e",
    icon: "🚇",
    immediateSteps: [
      "Open your phone's dialer and type: **21*{dialNumber}# — all as one continuous string",
      "Press Call and wait for confirmation",
      "All calls now forward immediately",
    ],
    conditionalSteps: [
      "Open your phone's dialer and type: *71{dialNumber} — all as one continuous string",
      "Press Call — you'll see a confirmation",
      "Done! Unanswered calls now forward to your agent",
    ],
    cancelCode: "*73",
    docUrl: "https://www.metrobyt-mobile.com/support/call-forwarding",
    alternatives: [
      "Metro uses T-Mobile network—T-Mobile app may also work",
    ],
    troubleshooting: [
      "⚠️ Common mistake: Type the entire string before pressing Call",
      "Use same codes as T-Mobile (Metro runs on T-Mobile network)",
      "Ensure your account has call forwarding enabled on your plan",
    ],
    disableVoicemail: {
      steps: [
        "Metro uses T-Mobile's network — use the T-Mobile or Metro app to disable voicemail",
        "Or dial ##002# to deactivate all forwarding/voicemail, then re-activate just call forwarding",
        "Or call 611 and ask to disable voicemail",
      ],
    },
    businessPBX: false,
  },
  {
    id: "boost",
    name: "Boost Mobile",
    color: "#f58220",
    icon: "🚀",
    immediateSteps: [
      "Open your phone's dialer and type: *72{dialNumber} — all as one continuous string",
      "Press Call — wait for confirmation tone",
      "All calls now forward immediately",
    ],
    conditionalSteps: [
      "Open your phone's dialer and type: *71{dialNumber} — all as one continuous string",
      "Press Call — you should hear a confirmation",
      "Done! Unanswered calls now forward to your agent",
    ],
    cancelCode: "*73",
    docUrl: "https://www.boostmobile.com/support/",
    alternatives: [
      "Contact Boost support to verify feature availability",
    ],
    troubleshooting: [
      "⚠️ Common mistake: Dial the code AND number together — don't dial it by itself",
      "Call forwarding availability depends on your Boost plan",
      "Contact Boost at 1-844-263-9838 if codes don't work",
    ],
    disableVoicemail: {
      steps: [
        "Open the Boost Mobile app → Settings → Voicemail → Disable",
        "Or call 611 and ask to 'disable voicemail on my line'",
      ],
    },
    businessPBX: false,
  },
  {
    id: "google_fi",
    name: "Google Fi",
    color: "#4285f4",
    icon: "🔵",
    immediateSteps: [
      "Open the Google Fi app",
      "Go to Phone Settings → Call Forwarding",
      "Enter forwarding number: {number}",
    ],
    conditionalSteps: [
      "Open the Google Fi app",
      "Go to Phone Settings → Call Forwarding → 'When unanswered'",
      "Enter forwarding number: {number}",
    ],
    cancelCode: "Toggle off in app",
    docUrl: "https://support.google.com/fi/answer/6250620",
    alternatives: [
      "Web: fi.google.com → Settings → Calls → Call Forwarding",
    ],
    troubleshooting: [
      "Ensure you're signed into your Google account in the Fi app",
      "Changes may take a few minutes to sync",
    ],
    disableVoicemail: {
      steps: [
        "Open the Google Fi app → Phone Settings → Voicemail → Turn Off",
        "Or: fi.google.com → Settings → Voicemail → Disable",
      ],
    },
    businessPBX: true,
    businessNote: "Google Fi works great for business extensions—settings sync across all devices",
  },
  {
    id: "visible",
    name: "Visible",
    color: "#1b1464",
    icon: "👁️",
    immediateSteps: [
      "Open your phone's dialer and type: *72{dialNumber} — all as one continuous string",
      "Press Call — wait for confirmation tone",
      "All calls now forward immediately",
    ],
    conditionalSteps: [
      "Visible runs on Verizon — dial: *71{dialNumber} — all as one continuous string",
      "Press Call — you should hear a confirmation",
      "Done! Unanswered calls now forward to your agent",
    ],
    cancelCode: "*73",
    docUrl: "https://www.visible.com/help/",
    alternatives: [
      "Visible is a Verizon MVNO—Verizon codes work",
    ],
    troubleshooting: [
      "⚠️ Common mistake: Type the entire string before pressing Call",
      "❌ Do NOT use *61 or ##61# codes — those don't work on Verizon/Visible",
    ],
    disableVoicemail: {
      steps: [
        "Open the Visible app → Account → Settings → Voicemail → Disable",
        "Or contact Visible support at 1-844-839-9433 to disable voicemail",
      ],
      tip: "Visible uses Verizon's network. Disabling voicemail makes *71 forwarding work perfectly.",
    },
    businessPBX: false,
  },
  {
    id: "voip_cloud",
    name: "VoIP / Cloud System",
    color: "#8b5cf6",
    icon: "☁️",
    immediateSteps: [
      "Log into your VoIP provider's admin/user portal",
      "Find 'Call Forwarding' or 'Call Routing' settings",
      "Set to 'Always Forward' and enter: {number}",
      "Save and confirm—changes take effect immediately",
    ],
    conditionalSteps: [
      "Log into your VoIP provider's admin/user portal",
      "Find 'Call Forwarding' → 'Forward when unanswered'",
      "Enter the forwarding number: {number}",
      "Save — your provider controls how many rings before forwarding",
    ],
    cancelCode: "Disable in portal",
    docUrl: "https://www.voip-info.org/call-forwarding/",
    alternatives: [
      "Most VoIP systems offer per-extension forwarding in settings",
      "Many support forwarding rules based on time/business hours",
    ],
    troubleshooting: [
      "Check your VoIP provider's documentation (RingCentral, Grasshopper, 8x8, etc.)",
      "Confirm your extension exists and is active",
      "Verify forwarding numbers aren't blocked by security policies",
    ],
    disableVoicemail: {
      steps: [
        "Log into your VoIP provider's admin portal → Voicemail Settings → Disable",
        "Most VoIP providers let you toggle voicemail per-extension",
      ],
    },
    businessPBX: true,
    businessNote: "This is ideal for PBX/extension-based systems—most cloud VoIP systems have easy per-user forwarding setup",
  },
  {
    id: "other",
    name: "Other / Landline",
    color: "#6b7280",
    icon: "☎️",
    immediateSteps: [
      "Open your dialer and type: *72{dialNumber} — all as one continuous string, then press Call",
      "Wait for confirmation tone or message",
    ],
    conditionalSteps: [
      "Try: *71{dialNumber} — all as one continuous string, then press Call",
      "If that doesn't work, contact your carrier and ask them to set up 'conditional call forwarding when unanswered' to your agent's number",
    ],
    cancelCode: "*73",
    docUrl: "https://en.wikipedia.org/wiki/Call_forwarding",
    alternatives: [
      "Check your phone bill or contact your carrier directly",
      "Ask your carrier for their specific forwarding codes",
    ],
    troubleshooting: [
      "⚠️ Common mistake: Type the code AND number together as one string — don't dial the code by itself",
      "The most universal codes are *72 (all calls) and *71 (when unanswered), with *73 to cancel",
      "Call your carrier's main support line for guidance",
    ],
    disableVoicemail: {
      steps: [
        "Contact your carrier and ask to 'disable voicemail on my line'",
        "Most carriers can do this via their app, website, or by calling support",
      ],
    },
    businessPBX: false,
  },
];
interface TimeSlot {
  start: string;
  end: string;
}

interface DaySchedule {
  enabled: boolean;
  slots: TimeSlot[];
}

interface BusinessHours {
  monday: DaySchedule;
  tuesday: DaySchedule;
  wednesday: DaySchedule;
  thursday: DaySchedule;
  friday: DaySchedule;
  saturday: DaySchedule;
  sunday: DaySchedule;
}

type ExceptionType = 
  | "closed"
  | "special_hours"
  | "vacation"
  | "forward"
  | "custom_message"
  | "reduced_hours";

interface HolidayException {
  id: string;
  date: string;
  end_date?: string;
  type: ExceptionType;
  reason: string;
  hours?: TimeSlot[];
  forward_to?: string;
  custom_message?: string;
}

interface AfterHoursBehavior {
  type: "message" | "forward";
  message?: string;
  forward_to?: string;
}

export type ForwardingMode = "immediate" | "ring_first";

export interface TelemarketerShieldConfig {
  enabled: boolean;
}

export interface PhoneRoutingConfig {
  enabled: boolean;
  business_phone_number: string | null;
  ring_count: number;
  forwarding_seconds: number;
  timezone: string;
  always_answer: boolean;
  greeting_message: string;
  emergency_forward_number: string | null;
  forwarding_mode: ForwardingMode;
  telemarketer_shield: TelemarketerShieldConfig;
  business_hours: BusinessHours;
  exceptions: HolidayException[];
  after_hours_behavior: AfterHoursBehavior;
}

const SHARED_TWILIO_NUMBER = "+18555571501";

const DEFAULT_GREETING = "Thank you for calling! How can I help you today?";

const US_TIMEZONES = [
  { value: "America/New_York", label: "Eastern" },
  { value: "America/Chicago", label: "Central" },
  { value: "America/Denver", label: "Mountain" },
  { value: "America/Los_Angeles", label: "Pacific" },
  { value: "America/Anchorage", label: "Alaska" },
  { value: "Pacific/Honolulu", label: "Hawaii" },
];

const DAYS_OF_WEEK = [
  { key: "monday", label: "Mon", full: "Monday" },
  { key: "tuesday", label: "Tue", full: "Tuesday" },
  { key: "wednesday", label: "Wed", full: "Wednesday" },
  { key: "thursday", label: "Thu", full: "Thursday" },
  { key: "friday", label: "Fri", full: "Friday" },
  { key: "saturday", label: "Sat", full: "Saturday" },
  { key: "sunday", label: "Sun", full: "Sunday" },
] as const;

const DEFAULT_DAY_SCHEDULE: DaySchedule = {
  enabled: true,
  slots: [{ start: "09:00", end: "17:00" }],
};

const DEFAULT_WEEKEND_SCHEDULE: DaySchedule = {
  enabled: false,
  slots: [{ start: "10:00", end: "14:00" }],
};

/* ── Time Options Generator (15-min increments) ── */
function generateTimeOptions(): { value: string; label: string }[] {
  const options: { value: string; label: string }[] = [];
  for (let h = 0; h < 24; h++) {
    for (let m = 0; m < 60; m += 15) {
      const value = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
      const hour12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
      const ampm = h < 12 ? 'AM' : 'PM';
      const label = `${hour12}:${m.toString().padStart(2, '0')} ${ampm}`;
      options.push({ value, label });
    }
  }
  return options;
}

const TIME_OPTIONS = generateTimeOptions();

function formatTimeLabel(value: string): string {
  const opt = TIME_OPTIONS.find(o => o.value === value);
  if (opt) return opt.label;
  const [hStr, mStr] = value.split(':');
  const h = parseInt(hStr);
  const hour12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
  const ampm = h < 12 ? 'AM' : 'PM';
  return `${hour12}:${mStr} ${ampm}`;
}

/* ── Time Select Component ── */
function TimeSelect({ value, onChange, className }: { value: string; onChange: (v: string) => void; className?: string }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={cn("h-7 text-xs w-24 px-2", className)}>
        <SelectValue>{formatTimeLabel(value)}</SelectValue>
      </SelectTrigger>
      <SelectContent className="max-h-48">
        {TIME_OPTIONS.map((opt) => (
          <SelectItem key={opt.value} value={opt.value} className="text-sm py-1.5">
            {opt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export const getDefaultPhoneConfig = (): PhoneRoutingConfig => ({
  enabled: true,
  business_phone_number: null,
  ring_count: 2,
  forwarding_seconds: 15,
  timezone: "America/New_York",
  always_answer: true,
  greeting_message: DEFAULT_GREETING,
  emergency_forward_number: null,
  forwarding_mode: "immediate",
  telemarketer_shield: { enabled: true },
  business_hours: {
    monday: { ...DEFAULT_DAY_SCHEDULE },
    tuesday: { ...DEFAULT_DAY_SCHEDULE },
    wednesday: { ...DEFAULT_DAY_SCHEDULE },
    thursday: { ...DEFAULT_DAY_SCHEDULE },
    friday: { ...DEFAULT_DAY_SCHEDULE },
    saturday: { ...DEFAULT_WEEKEND_SCHEDULE },
    sunday: { ...DEFAULT_WEEKEND_SCHEDULE },
  },
  exceptions: [],
  after_hours_behavior: { type: "message", message: "We're currently outside our regular hours. Please leave a message and we'll get back to you first thing!" },
});

export const migratePhoneConfig = (config: any): PhoneRoutingConfig => {
  if (!config) return getDefaultPhoneConfig();
  const defaults = getDefaultPhoneConfig();

  if (config.after_hours_behavior && config.business_phone_number !== undefined) {
    const afterHours = config.after_hours_behavior;
    if (afterHours.type === "hangup") {
      afterHours.type = "message";
      afterHours.message = afterHours.message || defaults.after_hours_behavior.message;
    }
    return {
      ...defaults,
      ...config,
      greeting_message: config.greeting_message || defaults.greeting_message,
      emergency_forward_number: config.emergency_forward_number || null,
      telemarketer_shield: config.telemarketer_shield || defaults.telemarketer_shield,
      after_hours_behavior: afterHours,
    } as PhoneRoutingConfig;
  }
  const oldHours = config.business_hours as { start?: string; end?: string } | BusinessHours | undefined;
  let newBusinessHours: BusinessHours;
  if (oldHours && typeof (oldHours as BusinessHours).monday === "object") {
    newBusinessHours = oldHours as BusinessHours;
  } else {
    const defaultSlot: TimeSlot = {
      start: (oldHours as { start?: string })?.start || "09:00",
      end: (oldHours as { end?: string })?.end || "17:00",
    };
    newBusinessHours = {
      monday: { enabled: true, slots: [{ ...defaultSlot }] },
      tuesday: { enabled: true, slots: [{ ...defaultSlot }] },
      wednesday: { enabled: true, slots: [{ ...defaultSlot }] },
      thursday: { enabled: true, slots: [{ ...defaultSlot }] },
      friday: { enabled: true, slots: [{ ...defaultSlot }] },
      saturday: { enabled: false, slots: [{ start: "10:00", end: "14:00" }] },
      sunday: { enabled: false, slots: [{ start: "10:00", end: "14:00" }] },
    };
  }
  const businessPhoneNumber = config.twilio_phone_number || config.forwarding_number || null;
  return {
    enabled: config.enabled ?? false,
    business_phone_number: businessPhoneNumber,
    ring_count: config.ring_count ?? 2,
    forwarding_seconds: config.forwarding_seconds ?? 15,
    timezone: config.timezone || "America/New_York",
    always_answer: config.always_answer ?? false,
    greeting_message: config.greeting_message || defaults.greeting_message,
    emergency_forward_number: config.emergency_forward_number || null,
    forwarding_mode: "immediate",
    telemarketer_shield: config.telemarketer_shield || defaults.telemarketer_shield,
    business_hours: newBusinessHours,
    exceptions: config.exceptions || [],
    after_hours_behavior: config.after_hours_behavior?.type === "hangup"
      ? { type: "message" as const, message: defaults.after_hours_behavior.message }
      : (config.after_hours_behavior || defaults.after_hours_behavior),
  };
};

/* ── Call Flow Visual ── */
function CallFlowVisual() {
  const Pill = ({ icon: Icon, label, variant = "primary" }: { icon: typeof PhoneIncoming; label: string; variant?: "primary" | "accent" | "muted" | "success" }) => {
    const styles = {
      primary: "bg-primary/10 text-primary",
      accent: "bg-accent/10 text-accent-foreground",
      muted: "bg-muted text-muted-foreground",
      success: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    };
    return (
      <span className={cn("inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-semibold text-sm", styles[variant])}>
        <Icon className="h-4 w-4" /> {label}
      </span>
    );
  };

  const Arrow = () => <ArrowRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />;

  return (
    <div className="px-3 py-3 rounded-lg border border-border bg-muted/20 space-y-3">
      <p className="text-sm font-bold text-foreground">How it works:</p>
      <div className="flex items-center gap-2 flex-wrap">
        <Pill icon={PhoneIncoming} label="Call comes in" />
        <Arrow />
        <Pill icon={Bot} label="Agent answers instantly" />
      </div>
      <div className="border-t border-border/40 pt-2.5">
        <p className="text-sm font-bold text-foreground mb-2">Meanwhile, you get:</p>
        <div className="flex items-center gap-2 flex-wrap">
          <Pill icon={MessageSquare} label="SMS notification" variant="success" />
          <Arrow />
          <Pill icon={Eye} label="Live call monitor" variant="accent" />
          <Arrow />
          <Pill icon={MessageSquare} label="Coach the agent" variant="muted" />
        </div>
      </div>
      <p className="text-sm text-muted-foreground leading-relaxed">
        Your phone won't ring, but you'll get an instant text with a link to watch the call live and take over if needed.
      </p>
    </div>
  );
}
/* ── Dial Code Generator (used by SMS + display) ── */
/* Agent always answers — immediate forwarding for all carriers. */
function generateDialCode(carrier: string, dialNumber: string): string {
  switch (carrier) {
    case 'tmobile': case 'metro': return `**21*${dialNumber}#`;
    default: return `*72${dialNumber}`;
  }
}

/* ── Carrier Forwarding Instructions (Interactive) ── */
function CarrierForwardingSection({ forwardNumber, userPhone, userId, agentId }: {
  forwardNumber: string;
  userPhone?: string;
  userId?: string;
  agentId?: string | null;
}) {
  const [selectedCarrier, setSelectedCarrier] = useState<string>("");
  const [expandedDetails, setExpandedDetails] = useState(false);
  const [smsSending, setSmsSending] = useState(false);
  const [smsSent, setSmsSent] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState<'idle' | 'calling' | 'verified' | 'failed'>('idle');
  const [verificationId, setVerificationId] = useState<string | null>(null);
  const [failureReason, setFailureReason] = useState<string | null>(null);

  const carrier = CARRIER_INSTRUCTIONS.find(c => c.id === selectedCarrier);
  const steps = carrier ? carrier.immediateSteps : [];

  const formattedNumber = forwardNumber.replace(/^\+1(\d{3})(\d{3})(\d{4})$/, '+1-$1-$2-$3');
  const dialNumber = forwardNumber.replace(/^\+1/, '').replace(/[^\d]/g, '');
  const dialCode = selectedCarrier ? generateDialCode(selectedCarrier, dialNumber) : '';

  const copyNumber = () => {
    navigator.clipboard.writeText(forwardNumber);
    toast.success("Number copied!");
  };

  const copyDialCode = () => {
    if (!dialCode) return;
    navigator.clipboard.writeText(dialCode);
    toast.success("Dial code copied! Paste into your phone's dialer and press Call.");
  };

  // Send SMS with the dial code
  const sendForwardingCode = useCallback(async () => {
    if (!userPhone || !selectedCarrier) {
      toast.error("Please select your carrier first");
      return;
    }
    setSmsSending(true);
    try {
      const { data, error } = await supabase.functions.invoke('send-forwarding-code', {
        body: {
          user_phone: userPhone,
          twilio_number: forwardNumber,
          carrier: selectedCarrier,
          forwarding_mode: 'immediate',
          user_id: userId,
          agent_id: agentId,
        },
      });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || 'Failed to send message');
      setSmsSent(true);
      toast.success("Setup code sent to your phone! Check your iMessages.");
    } catch (err: any) {
      console.error('Forwarding code send error:', err);
      toast.error(err.message || "Failed to send message. Try copying the code instead.");
    } finally {
      setSmsSending(false);
    }
  }, [userPhone, selectedCarrier, forwardNumber, userId, agentId]);

  // Initiate verification call
  const startVerification = useCallback(async () => {
    if (!userPhone) {
      toast.error("No phone number configured");
      return;
    }
    setVerifying(true);
    setVerificationStatus('calling');
    setFailureReason(null);
    try {
      const { data, error } = await supabase.functions.invoke('verify-call-forwarding', {
        body: {
          user_phone: userPhone,
          twilio_number: forwardNumber,
          user_id: userId,
          agent_id: agentId,
        },
      });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || 'Failed to start verification');
      setVerificationId(data.verification_id);
      toast.info("📞 Test call incoming — DO NOT answer! Let it forward to your agent.");
    } catch (err: any) {
      console.error('Verification error:', err);
      setVerificationStatus('failed');
      setFailureReason(err.message || 'Failed to initiate verification call');
      toast.error("Verification failed to start");
      setVerifying(false);
    }
  }, [userPhone, forwardNumber, userId, agentId]);

  // Poll for verification result
  useEffect(() => {
    if (!verificationId || verificationStatus !== 'calling') return;
    let attempts = 0;
    const maxAttempts = 12; // 60 seconds total

    const pollInterval = setInterval(async () => {
      attempts++;
      try {
        const { data, error } = await supabase.functions.invoke('verify-call-forwarding', {
          body: { action: 'check', verification_id: verificationId },
        });
        if (error) return;
        if (data?.verification_status === 'verified') {
          setVerificationStatus('verified');
          setVerifying(false);
          clearInterval(pollInterval);
          toast.success("✅ Forwarding verified! Your agent will answer unanswered calls.");
        } else if (data?.verification_status === 'failed') {
          setVerificationStatus('failed');
          setFailureReason(data.failure_reason || 'Forwarding not detected');
          setVerifying(false);
          clearInterval(pollInterval);
          toast.error("Forwarding verification failed — see details below.");
        }
      } catch { /* continue polling */ }

      if (attempts >= maxAttempts) {
        setVerificationStatus('failed');
        setFailureReason('Verification timed out. The test call may not have forwarded to your agent. Try the setup steps again.');
        setVerifying(false);
        clearInterval(pollInterval);
      }
    }, 5000);

    return () => clearInterval(pollInterval);
  }, [verificationId, verificationStatus]);

  const copyInstructions = () => {
    if (!carrier) return;
    const text = `${carrier.name} Call Forwarding Instructions:\n\nForward To: ${forwardNumber}\nDial Code: ${dialCode}\n\nSetup Steps:\n${steps.map((s, i) => `${i + 1}. ${s.replace('{number}', forwardNumber).replace('{dialNumber}', dialNumber)}`).join('\n')}\n\nTo cancel: ${carrier.cancelCode}\n\nFor more info: ${carrier.docUrl}`;
    navigator.clipboard.writeText(text);
    toast.success("Instructions copied!");
  };

  return (
    <div className="space-y-2">
      {/* Forward-to number display */}
      <div className="px-4 py-3 rounded-lg border-2 border-primary/30 bg-primary/5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <PhoneForwarded className="h-5 w-5 text-primary flex-shrink-0" />
            <div>
              <p className="text-sm font-semibold text-muted-foreground leading-tight">Forward to:</p>
              <p className="text-lg font-bold font-mono text-foreground tracking-wide">{formattedNumber}</p>
            </div>
          </div>
          <button onClick={copyNumber} className="p-2 hover:bg-primary/10 rounded-md transition-colors flex-shrink-0" title="Copy number">
            <Copy className="h-5 w-5 text-primary" />
          </button>
        </div>
      </div>

      {/* Carrier selector */}
      <div>
        <Select value={selectedCarrier} onValueChange={(val) => {
          setSelectedCarrier(val);
          setExpandedDetails(false);
          setSmsSent(false);
          setVerificationStatus('idle');
        }}>
          <SelectTrigger className="h-10 text-sm">
            <SelectValue placeholder="📞 Select your carrier for setup instructions…" />
          </SelectTrigger>
          <SelectContent className="max-h-60">
            {CARRIER_INSTRUCTIONS.map((c) => (
              <SelectItem key={c.id} value={c.id} className="text-sm">
                <span className="flex items-center gap-2">
                  <span className="text-base">{c.icon}</span>
                  <span>{c.name}</span>
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {carrier && (
        <div className="rounded-lg border-2 overflow-hidden space-y-0" style={{ borderColor: `${carrier.color}30` }}>
          {/* Carrier header */}
          <div className="px-3 py-2 flex items-center justify-between gap-2" style={{ backgroundColor: `${carrier.color}10` }}>
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-lg flex-shrink-0">{carrier.icon}</span>
              <span className="text-sm font-bold truncate" style={{ color: carrier.color }}>{carrier.name}</span>
              <span className="text-xs text-muted-foreground">(Always Forward)</span>
            </div>
            {carrier.docUrl && (
              <a href={carrier.docUrl} target="_blank" rel="noopener noreferrer" className="p-1 hover:bg-white/20 rounded transition-colors flex-shrink-0">
                <ExternalLink className="h-4 w-4" style={{ color: carrier.color }} />
              </a>
            )}
          </div>

          {/* ── THE MAGIC: Exact dial code + SMS button ── */}
          <div className="px-3 py-3 space-y-2.5 border-b" style={{ borderColor: `${carrier.color}20` }}>
            <div>
              <p className="text-sm font-bold text-foreground mb-1.5">Your exact dial code:</p>
              <div className="flex items-center gap-2">
                <div className="flex-1 px-3 py-2.5 rounded-md bg-muted/50 border border-border font-mono text-lg font-bold text-foreground tracking-wider select-all">
                  {dialCode}
                </div>
                <button onClick={copyDialCode} className="p-2.5 hover:bg-muted rounded-md transition-colors flex-shrink-0" title="Copy dial code">
                  <Copy className="h-5 w-5 text-muted-foreground" />
                </button>
              </div>
            </div>

            {/* Quick steps */}
            <div className="space-y-1.5 pt-1">
              <p className="text-sm font-bold text-foreground">Quick steps:</p>
              <ol className="space-y-1">
                <li className="text-sm text-foreground/80 flex gap-2">
                  <span className="font-bold w-4 text-right flex-shrink-0">1.</span>
                  <span>Tap the copy button above to copy the dial code</span>
                </li>
                <li className="text-sm text-foreground/80 flex gap-2">
                  <span className="font-bold w-4 text-right flex-shrink-0">2.</span>
                  <span>Paste into your phone's dialer → press <strong>Call</strong></span>
                </li>
                <li className="text-sm text-foreground/80 flex gap-2">
                  <span className="font-bold w-4 text-right flex-shrink-0">3.</span>
                  <span>Wait for confirmation tone, then tap <strong>"Verify"</strong> below</span>
                </li>
              </ol>
            </div>
          </div>

          {/* ── VERIFY FORWARDING ── */}
          <div className="px-3 py-3 space-y-2" style={{ backgroundColor: `${carrier.color}05` }}>
            {verificationStatus === 'idle' && (
              <Button
                size="default"
                className="w-full h-11 text-sm font-bold gap-2"
                style={{ backgroundColor: carrier.color, color: 'white' }}
                onClick={startVerification}
                disabled={!userPhone}
              >
                <Phone className="h-4 w-4" />
                Verify My Forwarding
              </Button>
            )}

            {verificationStatus === 'calling' && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 px-3 py-2.5 rounded-md bg-blue-500/10 border border-blue-500/20">
                  <Loader2 className="h-4 w-4 text-blue-500 animate-spin flex-shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-blue-700 dark:text-blue-300">Test call in progress…</p>
                    <p className="text-[10px] text-blue-600/70 dark:text-blue-400/70">
                      Your phone will ring — <strong>DO NOT answer</strong>. Let it forward to your agent.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {verificationStatus === 'verified' && (
              <div className="flex items-center gap-2 px-3 py-2.5 rounded-md bg-emerald-500/10 border border-emerald-500/20">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                <div>
                  <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">✅ Forwarding Verified!</p>
                  <p className="text-[10px] text-emerald-600/70 dark:text-emerald-400/70">
                    Unanswered calls will now be handled by your agent.
                  </p>
                </div>
              </div>
            )}

            {verificationStatus === 'failed' && (
              <div className="space-y-2">
                <div className="flex items-start gap-2 px-3 py-2.5 rounded-md bg-destructive/10 border border-destructive/20">
                  <XCircle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-bold text-destructive">Forwarding Not Detected</p>
                    {failureReason && (
                      <p className="text-[10px] text-destructive/70 leading-snug mt-0.5">{failureReason}</p>
                    )}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full h-8 text-xs font-medium gap-1.5"
                  onClick={() => { setVerificationStatus('idle'); setFailureReason(null); }}
                >
                  Try Again
                </Button>
              </div>
            )}

            <p className="text-sm text-muted-foreground leading-snug">
              To cancel forwarding: <span className="font-mono font-bold text-foreground">{carrier.cancelCode}</span>
            </p>
          </div>


          {/* Expandable troubleshooting */}
          <Collapsible open={expandedDetails} onOpenChange={setExpandedDetails}>
            <CollapsibleTrigger className="w-full">
              <div className="px-3 py-2 flex items-center justify-between gap-2 hover:bg-muted/30 transition-colors">
                <span className="text-sm font-semibold text-foreground/70">More options & troubleshooting</span>
                <ChevronDown className="h-4 w-4 text-foreground/50 transition-transform" style={{ transform: expandedDetails ? 'rotate(180deg)' : '' }} />
              </div>
            </CollapsibleTrigger>
            <CollapsibleContent className="space-y-2 px-3 py-2 border-t" style={{ borderColor: `${carrier.color}20` }}>
              {/* Manual steps (for reference) */}
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground/70 flex items-center gap-1.5">
                  📋 Manual steps:
                </p>
                <ol className="px-3 space-y-1">
                  {steps.map((step, i) => (
                    <li key={i} className="text-sm text-foreground/60">
                      {i + 1}. {step.replace('{number}', formattedNumber).replace('{dialNumber}', dialNumber)}
                    </li>
                  ))}
                </ol>
              </div>
              {carrier.alternatives.length > 0 && (
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-foreground/70 flex items-center gap-1.5">
                    <Lightbulb className="h-4 w-4 flex-shrink-0" /> Alternative methods:
                  </p>
                  <ul className="px-3 space-y-1">
                    {carrier.alternatives.map((alt, i) => (
                      <li key={i} className="text-sm text-foreground/60">• {alt}</li>
                    ))}
                  </ul>
                </div>
              )}
              {carrier.troubleshooting.length > 0 && (
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-foreground/70 flex items-center gap-1.5">
                    <AlertCircle className="h-4 w-4 flex-shrink-0" /> Troubleshooting:
                  </p>
                  <ul className="px-3 space-y-1">
                    {carrier.troubleshooting.map((tip, i) => (
                      <li key={i} className="text-sm text-foreground/60">• {tip}</li>
                    ))}
                  </ul>
                </div>
              )}
              {carrier.businessPBX && carrier.businessNote && (
                <div className="px-3 py-2 rounded-md bg-accent/5 border border-accent/20">
                  <p className="text-sm font-semibold text-accent mb-1">For Business PBX/Extensions:</p>
                  <p className="text-sm text-foreground/70 leading-snug">{carrier.businessNote}</p>
                </div>
              )}
              <button
                onClick={copyInstructions}
                className="w-full text-sm px-3 py-2 mt-1 rounded-md border border-primary/20 hover:bg-primary/5 transition-colors font-medium text-primary flex items-center justify-center gap-1.5"
              >
                <Copy className="h-4 w-4" />
                Copy all instructions
              </button>
            </CollapsibleContent>
          </Collapsible>
        </div>
      )}
    </div>
  );
}
/* ── Step Card Component ── */
const STEP_COLORS = {
  1: { border: 'border-emerald-500/40', bg: 'bg-emerald-500/[0.04]', accent: 'text-emerald-600 dark:text-emerald-400', badge: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400', icon: 'text-emerald-500', checkBg: 'bg-emerald-500' },
  2: { border: 'border-blue-500/40', bg: 'bg-blue-500/[0.04]', accent: 'text-blue-600 dark:text-blue-400', badge: 'bg-blue-500/10 text-blue-600 dark:text-blue-400', icon: 'text-blue-500', checkBg: 'bg-blue-500' },
  3: { border: 'border-violet-500/40', bg: 'bg-violet-500/[0.04]', accent: 'text-violet-600 dark:text-violet-400', badge: 'bg-violet-500/10 text-violet-600 dark:text-violet-400', icon: 'text-violet-500', checkBg: 'bg-violet-500' },
  4: { border: 'border-amber-500/40', bg: 'bg-amber-500/[0.04]', accent: 'text-amber-600 dark:text-amber-400', badge: 'bg-amber-500/10 text-amber-600 dark:text-amber-400', icon: 'text-amber-500', checkBg: 'bg-amber-500' },
} as const;

function StepCard({ step, title, subtitle, icon: Icon, isActive, isComplete, isLocked, children, onClick }: {
  step: 1 | 2 | 3 | 4;
  title: string;
  subtitle: string;
  icon: typeof Mic;
  isActive: boolean;
  isComplete: boolean;
  isLocked: boolean;
  children: React.ReactNode;
  onClick?: () => void;
}) {
  const colors = STEP_COLORS[step];
  
  if (isLocked) {
    return (
      <div className="rounded-xl border border-border/20 bg-muted/5 px-3 py-2.5 opacity-30 cursor-default select-none transition-all duration-500">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full bg-muted/30 flex items-center justify-center flex-shrink-0">
            <span className="text-xs font-bold text-muted-foreground/50">{step}</span>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-muted-foreground/50">{title}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "rounded-xl border-2 transition-all duration-300 overflow-hidden",
        isActive ? `${colors.border} ${colors.bg} shadow-sm` : isComplete ? 'border-border/30 bg-background hover:border-border/50 cursor-pointer' : 'border-border/20 bg-muted/5',
      )}
      onClick={!isActive ? onClick : undefined}
    >
      <div className={cn("px-3 flex items-center gap-2.5", isActive ? 'py-2.5' : 'py-2')}>
        <div className={cn(
          "w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 transition-all duration-300",
          isComplete && !isActive ? `${colors.checkBg} text-white` : isActive ? colors.badge : 'bg-muted/30'
        )}>
          {isComplete && !isActive ? (
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          ) : (
            <span className={cn("text-xs font-bold", isActive ? colors.accent : 'text-muted-foreground/50')}>{step}</span>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <Icon className={cn("h-4 w-4 flex-shrink-0 transition-colors", isActive ? colors.icon : isComplete ? 'text-muted-foreground' : 'text-muted-foreground/40')} />
            <p className={cn("text-sm font-semibold transition-colors", isActive ? 'text-foreground' : isComplete ? 'text-foreground/70' : 'text-muted-foreground/40')}>{title}</p>
            {isComplete && !isActive && (
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">✓</span>
            )}
          </div>
          {isActive && <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">{subtitle}</p>}
        </div>
      </div>
      
      {isActive && (
        <div className="px-3 pb-3 space-y-2.5">
          {children}
        </div>
      )}
    </div>
  );
}

interface PhoneConfigurationTabProps {
  config: PhoneRoutingConfig;
  onChange: (config: PhoneRoutingConfig) => void;
  /** Override the shared number with user's assigned dedicated phone number */
  assignedPhoneNumber?: string;
  /** User ID for verification tracking */
  userId?: string;
  /** Agent ID for verification tracking */
  agentId?: string | null;
}

const PhoneConfigurationTab = ({ config, onChange, assignedPhoneNumber, userId, agentId }: PhoneConfigurationTabProps) => {
  const [currentTime, setCurrentTime] = useState("");
  const [activeStep, setActiveStep] = useState<1 | 2 | 3 | 4>(1);
  const [setupComplete, setSetupComplete] = useState(false);
  const [newException, setNewException] = useState<{
    date: Date | undefined;
    end_date: Date | undefined;
    type: ExceptionType;
    reason: string;
    hours: TimeSlot[];
    forward_to: string;
    custom_message: string;
  }>({
    date: undefined,
    end_date: undefined,
    type: "closed",
    reason: "",
    hours: [{ start: "09:00", end: "17:00" }],
    forward_to: "",
    custom_message: "",
  });

  const step1Complete = !!(config.greeting_message && config.greeting_message.trim().length > 0);
  const step2Complete = !!(config.business_phone_number && config.business_phone_number.trim().length >= 7);
  const allStepsComplete = step1Complete && step2Complete;

  useEffect(() => {
    const updateTime = () => {
      try {
        const time = new Date().toLocaleTimeString("en-US", {
          timeZone: config.timezone,
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        });
        setCurrentTime(time);
      } catch { setCurrentTime(""); }
    };
    updateTime();
    const interval = setInterval(updateTime, 60000);
    return () => clearInterval(interval);
  }, [config.timezone]);

  const updateDaySchedule = (day: keyof BusinessHours, updates: Partial<DaySchedule>) => {
    onChange({
      ...config,
      business_hours: {
        ...config.business_hours,
        [day]: { ...config.business_hours[day], ...updates },
      },
    });
  };

  const addTimeSlot = (day: keyof BusinessHours) => {
    const currentSlots = config.business_hours[day].slots;
    onChange({
      ...config,
      business_hours: {
        ...config.business_hours,
        [day]: { ...config.business_hours[day], slots: [...currentSlots, { start: "13:00", end: "17:00" }] },
      },
    });
  };

  const removeTimeSlot = (day: keyof BusinessHours, index: number) => {
    const currentSlots = config.business_hours[day].slots;
    if (currentSlots.length <= 1) return;
    onChange({
      ...config,
      business_hours: {
        ...config.business_hours,
        [day]: { ...config.business_hours[day], slots: currentSlots.filter((_, i) => i !== index) },
      },
    });
  };

  const updateTimeSlot = (day: keyof BusinessHours, index: number, updates: Partial<TimeSlot>) => {
    const currentSlots = config.business_hours[day].slots;
    onChange({
      ...config,
      business_hours: {
        ...config.business_hours,
        [day]: { ...config.business_hours[day], slots: currentSlots.map((slot, i) => (i === index ? { ...slot, ...updates } : slot)) },
      },
    });
  };

  const copyToWeekdays = (sourceDay: keyof BusinessHours) => {
    const sourceSchedule = config.business_hours[sourceDay];
    onChange({
      ...config,
      business_hours: {
        ...config.business_hours,
        monday: { ...sourceSchedule, slots: sourceSchedule.slots.map(s => ({ ...s })) },
        tuesday: { ...sourceSchedule, slots: sourceSchedule.slots.map(s => ({ ...s })) },
        wednesday: { ...sourceSchedule, slots: sourceSchedule.slots.map(s => ({ ...s })) },
        thursday: { ...sourceSchedule, slots: sourceSchedule.slots.map(s => ({ ...s })) },
        friday: { ...sourceSchedule, slots: sourceSchedule.slots.map(s => ({ ...s })) },
      },
    });
  };

  const copyToAllDays = (sourceDay: keyof BusinessHours) => {
    const sourceSchedule = config.business_hours[sourceDay];
    const newSchedule = { ...sourceSchedule, slots: sourceSchedule.slots.map(s => ({ ...s })) };
    onChange({
      ...config,
      business_hours: {
        monday: { ...newSchedule, slots: newSchedule.slots.map(s => ({ ...s })) },
        tuesday: { ...newSchedule, slots: newSchedule.slots.map(s => ({ ...s })) },
        wednesday: { ...newSchedule, slots: newSchedule.slots.map(s => ({ ...s })) },
        thursday: { ...newSchedule, slots: newSchedule.slots.map(s => ({ ...s })) },
        friday: { ...newSchedule, slots: newSchedule.slots.map(s => ({ ...s })) },
        saturday: { ...newSchedule, slots: newSchedule.slots.map(s => ({ ...s })) },
        sunday: { ...newSchedule, slots: newSchedule.slots.map(s => ({ ...s })) },
      },
    });
  };

  const addException = () => {
    if (!newException.date || !newException.reason) return;
    const exception: HolidayException = {
      id: `exc-${Date.now()}`,
      date: format(newException.date, "yyyy-MM-dd"),
      end_date: newException.end_date ? format(newException.end_date, "yyyy-MM-dd") : undefined,
      type: newException.type,
      reason: newException.reason,
      hours: (newException.type === "special_hours" || newException.type === "reduced_hours") ? newException.hours : undefined,
      forward_to: newException.type === "forward" ? newException.forward_to : undefined,
      custom_message: newException.type === "custom_message" ? newException.custom_message : undefined,
    };
    onChange({ ...config, exceptions: [...config.exceptions, exception] });
    setNewException({ date: undefined, end_date: undefined, type: "closed", reason: "", hours: [{ start: "09:00", end: "17:00" }], forward_to: "", custom_message: "" });
    toast.success(`Exception saved: ${exception.reason}`);
  };

  const removeException = (id: string) => {
    onChange({ ...config, exceptions: config.exceptions.filter((e) => e.id !== id) });
  };

  const updateAfterHoursBehavior = (updates: Partial<AfterHoursBehavior>) => {
    onChange({ ...config, after_hours_behavior: { ...config.after_hours_behavior, ...updates } });
  };

  return (
    <div className="space-y-2 overflow-hidden p-1">
      {/* Enable Toggle */}
      <div className="flex items-center justify-between px-3 py-2.5 border border-border rounded-xl bg-muted/30">
        <div className="min-w-0 mr-2">
          <Label className="text-sm font-semibold leading-tight">AI Answering Service</Label>
          <p className="text-xs text-muted-foreground leading-tight">Your agent answers your business line automatically</p>
        </div>
        <Switch
          checked={config.enabled}
          onCheckedChange={(checked) => onChange({ ...config, enabled: checked })}
          className="flex-shrink-0"
        />
      </div>

      {config.enabled && (
        <div className="space-y-2">
          {/* ── STEP 1: Greeting ── */}
          <StepCard
            step={1}
            title="Greeting"
            subtitle="This is the first thing callers hear. Write it naturally — exactly how you'd greet a customer."
            icon={Mic}
            isActive={activeStep === 1}
            isComplete={step1Complete}
            isLocked={false}
            onClick={() => setActiveStep(1)}
          >
            <Textarea
              value={config.greeting_message || DEFAULT_GREETING}
              onChange={(e) => onChange({ ...config, greeting_message: e.target.value })}
              placeholder={DEFAULT_GREETING}
              className="text-sm min-h-[3.5rem] px-2.5 py-2 border-border/50"
              rows={2}
            />
            <Button
              size="sm"
              className="w-full h-8 text-xs font-semibold bg-blue-500 hover:bg-blue-600 text-white gap-1.5"
              onClick={() => setActiveStep(2)}
            >
              Next: Add Your Phone Number
              <ArrowRight className="h-3 w-3" />
            </Button>
          </StepCard>

          {/* ── STEP 2: Phone Number (simplified) ── */}
          <StepCard
            step={2}
            title="Your Phone Number"
            subtitle="Enter your phone number that MyAgent will answer for you."
            icon={Phone}
            isActive={activeStep === 2}
            isComplete={step2Complete}
            isLocked={!step1Complete && activeStep !== 2}
            onClick={() => step1Complete && setActiveStep(2)}
          >
            <Input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={config.business_phone_number || ""}
              onChange={(e) => onChange({ ...config, business_phone_number: e.target.value || null })}
              className="h-10 text-sm border-border/50"
              placeholder="+1 (555) 123-4567"
            />
            <Button
              size="sm"
              className="w-full h-8 text-xs font-semibold bg-violet-500 hover:bg-violet-600 text-white gap-1.5"
              onClick={() => setActiveStep(3)}
              disabled={!step2Complete}
            >
              Next: Setup Call Forwarding
              <ArrowRight className="h-3 w-3" />
            </Button>
          </StepCard>

          {/* ── STEP 3: Setup Call Forwarding (standalone) ── */}
          <StepCard
            step={3}
            title="Setup Call Forwarding"
            subtitle="Forward your business calls to your AI agent so it can answer for you."
            icon={PhoneForwarded}
            isActive={activeStep === 3}
            isComplete={false}
            isLocked={!step2Complete && activeStep !== 3}
            onClick={() => step2Complete && setActiveStep(3)}
          >
            <CarrierForwardingSection
              forwardNumber={assignedPhoneNumber || SHARED_TWILIO_NUMBER}
              userPhone={config.business_phone_number || undefined}
              userId={userId}
              agentId={agentId}
            />
            <CallFlowVisual />
            <Button
              size="sm"
              className="w-full h-8 text-xs font-semibold bg-amber-500 hover:bg-amber-600 text-white gap-1.5"
              onClick={() => setActiveStep(4)}
            >
              Next: Review Additional Settings
              <ArrowRight className="h-3 w-3" />
            </Button>
          </StepCard>

          {/* ── STEP 4: Additional Settings ── */}
          <StepCard
            step={4}
            title="Additional Settings"
            subtitle="Review these settings and adjust anything that applies to your business."
            icon={Lightbulb}
            isActive={activeStep === 4}
            isComplete={setupComplete}
            isLocked={!allStepsComplete && activeStep !== 4}
            onClick={() => allStepsComplete && setActiveStep(4)}
          >
            <div className="space-y-3">
              {/* Timezone */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <div className="flex-1 min-w-0">
                    <Label className="text-sm font-semibold">Timezone</Label>
                    <Select value={config.timezone} onValueChange={(v) => onChange({ ...config, timezone: v })}>
                      <SelectTrigger className="h-8 text-sm mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {US_TIMEZONES.map((tz) => (
                          <SelectItem key={tz.value} value={tz.value} className="text-sm">{tz.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground pt-6">
                    <Clock className="h-3 w-3" />
                    <span>{currentTime}</span>
                  </div>
                </div>
              </div>

              {/* 24/7 Toggle */}
              <div className="flex items-center justify-between px-3 py-2.5 border border-primary/20 rounded-lg bg-primary/5">
                <div className="min-w-0 mr-2">
                  <Label className="text-sm font-semibold leading-tight">Answer 24/7</Label>
                  <p className="text-xs text-muted-foreground leading-tight">Always available, no schedule needed</p>
                </div>
                <Switch
                  checked={config.always_answer}
                  onCheckedChange={(checked) => onChange({ ...config, always_answer: checked })}
                  className="flex-shrink-0"
                />
              </div>

              {config.always_answer ? (
                <div className="px-3 py-2 rounded-lg border border-primary/20 bg-primary/5 text-center">
                  <p className="text-sm font-semibold text-primary">✓ 24/7 — your agent is always available</p>
                </div>
              ) : (
                <div className="border-t border-border/50 pt-3 space-y-1.5">
                  <Label className="text-sm font-semibold">Business Hours</Label>
                  <p className="text-xs text-muted-foreground leading-snug">Your agent answers during these hours.</p>
                  <div className="space-y-1">
                    {DAYS_OF_WEEK.map(({ key, label }) => (
                      <div key={key} className="flex items-center gap-1.5 py-0.5">
                        <Switch
                          checked={config.business_hours[key].enabled}
                          onCheckedChange={(checked) => updateDaySchedule(key, { enabled: checked })}
                          className="scale-75 flex-shrink-0"
                        />
                        <span className={cn("text-xs font-medium w-9 flex-shrink-0", !config.business_hours[key].enabled && "text-muted-foreground")}>{label}</span>
                        {config.business_hours[key].enabled ? (
                          <div className="flex items-center gap-1 flex-1 min-w-0 flex-wrap">
                            {config.business_hours[key].slots.map((slot, index) => (
                              <div key={index} className="flex items-center gap-0.5">
                                <TimeSelect value={slot.start} onChange={(v) => updateTimeSlot(key, index, { start: v })} />
                                <span className="text-[9px] text-muted-foreground">–</span>
                                <TimeSelect value={slot.end} onChange={(v) => updateTimeSlot(key, index, { end: v })} />
                                {config.business_hours[key].slots.length > 1 && (
                                  <button onClick={() => removeTimeSlot(key, index)} className="text-destructive p-0.5"><Trash2 className="h-2.5 w-2.5" /></button>
                                )}
                              </div>
                            ))}
                            <div className="flex gap-0.5">
                              <button onClick={() => addTimeSlot(key)} className="text-[9px] text-primary hover:underline">+slot</button>
                              <button onClick={() => copyToWeekdays(key)} className="text-[9px] text-muted-foreground hover:underline ml-1">→wkdy</button>
                              <button onClick={() => copyToAllDays(key)} className="text-[9px] text-muted-foreground hover:underline">→all</button>
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">Closed</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {!config.always_answer && (
                <div className="border-t border-border/50 pt-3 space-y-2">
                  <Label className="text-sm font-semibold">Outside Scheduled Hours</Label>
                  <RadioGroup value={config.after_hours_behavior.type} onValueChange={(v) => updateAfterHoursBehavior({ type: v as AfterHoursBehavior["type"] })} className="space-y-1.5">
                    <div className="px-3 py-2 border border-border rounded-lg space-y-1.5">
                      <div className="flex items-center gap-2">
                        <RadioGroupItem value="message" id="message" />
                        <Label htmlFor="message" className="text-xs flex items-center gap-1.5 cursor-pointer flex-1"><MessageSquare className="h-3.5 w-3.5" /> Play a message</Label>
                      </div>
                      {config.after_hours_behavior.type === "message" && (
                        <Textarea value={config.after_hours_behavior.message || ""} onChange={(e) => updateAfterHoursBehavior({ message: e.target.value })} placeholder="We're currently outside our regular hours..." className="text-sm min-h-[3.5rem] px-2.5 py-2" rows={2} />
                      )}
                    </div>
                    <div className="px-3 py-2 border border-border rounded-lg space-y-1.5">
                      <div className="flex items-center gap-2">
                        <RadioGroupItem value="forward" id="forward" />
                        <Label htmlFor="forward" className="text-xs flex items-center gap-1.5 cursor-pointer flex-1"><PhoneForwarded className="h-3.5 w-3.5" /> Forward to another number</Label>
                      </div>
                      {config.after_hours_behavior.type === "forward" && (
                        <Input type="tel" inputMode="tel" value={config.after_hours_behavior.forward_to || ""} onChange={(e) => updateAfterHoursBehavior({ forward_to: e.target.value })} placeholder="+1 (555) 987-6543" className="h-9 text-sm" />
                      )}
                    </div>
                  </RadioGroup>
                </div>
              )}

              {/* Telemarketer Shield */}
              <div className="border-t border-border/50 pt-3 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                    <Label className="text-sm font-semibold">Telemarketer Shield</Label>
                    <span className="text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-full font-medium">Recommended</span>
                  </div>
                  <Switch checked={config.telemarketer_shield?.enabled ?? true} onCheckedChange={(checked) => onChange({ ...config, telemarketer_shield: { enabled: checked } })} className="flex-shrink-0" />
                </div>
                <p className="text-xs text-muted-foreground leading-snug">Detects sales calls, captures info, delivers a legal "Do Not Call" request.</p>
                {config.telemarketer_shield?.enabled && (
                  <div className="px-2 py-1.5 rounded-md border border-emerald-500/20 bg-emerald-500/5 space-y-1">
                    <p className="text-[9px] font-semibold text-emerald-700 dark:text-emerald-300">How it works:</p>
                    <ol className="text-[9px] text-muted-foreground space-y-0.5 pl-2 list-decimal list-inside">
                      <li>Agent detects the call is a sales pitch</li>
                      <li>Captures company name, callback number & what they're selling</li>
                      <li>Delivers the legal do-not-call request</li>
                      <li>You receive a timestamped report</li>
                    </ol>
                  </div>
                )}
              </div>

              {/* Emergency Line */}
              <div className="border-t border-border/50 pt-3 space-y-1.5">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-destructive flex-shrink-0" />
                  <Label className="text-sm font-semibold">Emergency Forwarding</Label>
                  <span className="text-[10px] bg-destructive/10 text-destructive px-2 py-0.5 rounded-full font-medium">Optional</span>
                </div>
                <p className="text-xs text-muted-foreground leading-snug">If a caller says it's an emergency, transfer to this number.</p>
                <Input type="tel" inputMode="tel" value={config.emergency_forward_number || ""} onChange={(e) => onChange({ ...config, emergency_forward_number: e.target.value || null })} placeholder="+1 (555) 911-0000" className="h-9 text-sm" />
              </div>

              {/* Exceptions */}
              <div className="border-t border-border/50 pt-3">
                <Collapsible>
                  <CollapsibleTrigger className="w-full">
                    <div className="flex items-center justify-between py-2 px-1 hover:bg-muted/30 rounded-lg transition-colors">
                      <div className="flex items-center gap-2">
                        <CalendarIcon className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                        <div className="text-left">
                          <Label className="text-sm font-semibold cursor-pointer">Exceptions</Label>
                          <p className="text-xs text-muted-foreground leading-snug">Holidays, vacations, early closures</p>
                        </div>
                        {config.exceptions.length > 0 && (
                          <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">{config.exceptions.length} active</span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] bg-muted text-muted-foreground px-2 py-0.5 rounded-full font-medium">Optional</span>
                        <ChevronDown className="h-4 w-4 text-muted-foreground" />
                      </div>
                    </div>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="space-y-2 pt-2">
                    {config.exceptions.length > 0 && (
                      <div className="space-y-1">
                        {config.exceptions.map((exception) => {
                          const typeLabels: Record<string, { icon: string; label: string; color: string }> = {
                            closed: { icon: '🚫', label: 'Closed', color: 'text-destructive' },
                            special_hours: { icon: '🕐', label: 'Special Hours', color: 'text-primary' },
                            vacation: { icon: '🏖️', label: 'Vacation', color: 'text-amber-600 dark:text-amber-400' },
                            forward: { icon: '📲', label: 'Forward', color: 'text-blue-600 dark:text-blue-400' },
                            custom_message: { icon: '💬', label: 'Custom Msg', color: 'text-purple-600 dark:text-purple-400' },
                            reduced_hours: { icon: '⏰', label: 'Reduced', color: 'text-orange-600 dark:text-orange-400' },
                          };
                          const info = typeLabels[exception.type] || typeLabels.closed;
                          const isExpired = new Date(exception.end_date || exception.date) < new Date(new Date().toDateString());
                          const dateLabel = exception.end_date 
                            ? `${format(new Date(exception.date), "MMM d")} – ${format(new Date(exception.end_date), "MMM d")}`
                            : format(new Date(exception.date), "MMM d");
                          return (
                            <div key={exception.id} className={cn("flex items-center justify-between px-2 py-1.5 border rounded-md", isExpired ? "border-border/30 bg-muted/20 opacity-60" : "border-border bg-muted/30")}>
                              <div className="flex items-center gap-1.5 min-w-0 flex-1">
                                <span className="text-sm flex-shrink-0">{info.icon}</span>
                                <div className="min-w-0 flex-1">
                                  <p className="text-[10px] font-medium truncate">{exception.reason}</p>
                                  <div className="flex items-center gap-1.5">
                                    <p className="text-[9px] text-muted-foreground">{dateLabel}</p>
                                    <span className={cn("text-[8px] font-medium", info.color)}>{info.label}</span>
                                  </div>
                                </div>
                              </div>
                              <button onClick={() => removeException(exception.id)} className="text-destructive p-0.5 flex-shrink-0 hover:bg-destructive/10 rounded"><Trash2 className="h-3 w-3" /></button>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <div className="px-2 py-2 border border-dashed border-border rounded-md space-y-2">
                      <Select value={newException.type} onValueChange={(v) => setNewException({ ...newException, type: v as ExceptionType })}>
                        <SelectTrigger className="h-7 text-[10px]"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="closed" className="text-xs">🚫 Closed — Holiday, personal day</SelectItem>
                          <SelectItem value="vacation" className="text-xs">🏖️ Vacation — Multi-day</SelectItem>
                          <SelectItem value="reduced_hours" className="text-xs">⏰ Reduced Hours</SelectItem>
                          <SelectItem value="special_hours" className="text-xs">🕐 Special Hours</SelectItem>
                          <SelectItem value="forward" className="text-xs">📲 Forward Calls</SelectItem>
                          <SelectItem value="custom_message" className="text-xs">💬 Custom Message</SelectItem>
                        </SelectContent>
                      </Select>

                      <div className="flex items-center gap-1.5">
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button variant="outline" size="sm" className={cn("h-6 text-[10px] px-1.5 flex-1", !newException.date && "text-muted-foreground")}>
                              <CalendarIcon className="h-2.5 w-2.5 mr-1" />
                              {newException.date ? format(newException.date, "MMM d") : "Start date"}
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar mode="single" selected={newException.date} onSelect={(date) => setNewException({ ...newException, date: date || undefined })} initialFocus />
                          </PopoverContent>
                        </Popover>
                        <span className="text-[9px] text-muted-foreground">to</span>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button variant="outline" size="sm" className={cn("h-6 text-[10px] px-1.5 flex-1", !newException.end_date && "text-muted-foreground")}>
                              <CalendarIcon className="h-2.5 w-2.5 mr-1" />
                              {newException.end_date ? format(newException.end_date, "MMM d") : "End (optional)"}
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar mode="single" selected={newException.end_date} onSelect={(date) => setNewException({ ...newException, end_date: date || undefined })} initialFocus />
                          </PopoverContent>
                        </Popover>
                      </div>

                      {(newException.type === "special_hours" || newException.type === "reduced_hours" || newException.type === "closed") && (
                        <div className="flex items-center gap-1">
                          {newException.hours.map((slot, index) => (
                            <div key={index} className="flex items-center gap-0.5">
                              <TimeSelect value={slot.start} onChange={(v) => { const h = [...newException.hours]; h[index] = { ...slot, start: v }; setNewException({ ...newException, hours: h }); }} />
                              <span className="text-[9px]">–</span>
                              <TimeSelect value={slot.end} onChange={(v) => { const h = [...newException.hours]; h[index] = { ...slot, end: v }; setNewException({ ...newException, hours: h }); }} />
                            </div>
                          ))}
                        </div>
                      )}

                      <Input value={newException.reason} onChange={(e) => setNewException({ ...newException, reason: e.target.value })} placeholder="Reason..." className="h-6 text-[10px]" />
                      {newException.type === "forward" && <Input value={newException.forward_to} onChange={(e) => setNewException({ ...newException, forward_to: e.target.value })} placeholder="+1 (555) 123-4567" className="h-6 text-[10px]" type="tel" />}
                      {newException.type === "custom_message" && <Textarea value={newException.custom_message} onChange={(e) => setNewException({ ...newException, custom_message: e.target.value })} placeholder="Custom message..." className="text-[10px] min-h-[48px] resize-none" />}

                      <Button type="button" size="sm" onClick={addException} disabled={!newException.date || !newException.reason} className="h-7 text-[10px] w-full gap-1" variant={newException.date && newException.reason ? "default" : "outline"}>
                        <Plus className="h-3 w-3" />
                        {!newException.date ? "Select a date" : !newException.reason ? "Add a reason" : "Save Exception"}
                      </Button>
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              </div>

              {/* Complete Setup Button */}
              <Button
                size="sm"
                className="w-full h-10 text-sm font-bold bg-emerald-500 hover:bg-emerald-600 text-white gap-2 mt-2"
                onClick={() => {
                  setSetupComplete(true);
                  toast.success('Phone setup complete!');
                }}
              >
                ✓ I'm Done — Complete Phone Setup
              </Button>
            </div>
          </StepCard>

          {/* ── Setup Complete Banner ── */}
          {setupComplete && (
            <div className="rounded-xl border-2 border-emerald-500/40 bg-emerald-500/5 px-4 py-4 text-center space-y-2">
              <div className="text-3xl">🎉</div>
              <h3 className="text-base font-bold text-foreground">Phone Setup Complete!</h3>
              <p className="text-sm text-muted-foreground">Your agent is ready to answer calls. All settings are saved automatically.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PhoneConfigurationTab;
