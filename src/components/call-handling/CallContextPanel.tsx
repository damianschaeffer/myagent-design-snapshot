import { CallData } from "@/pages/CallHandling";
import { User, Phone, MessageSquare, Mail, Building, FileText, Circle, CheckCircle } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { UnifiedCard, UnifiedCardTitle, UnifiedCardSubtitle, UnifiedCardContent, UnifiedCardFooter } from "@/components/ui/UnifiedCard";
import {
  CARDS_UNIFIED_TYPOGRAPHY,
  CARDS_UNIFIED_ICONS,
  buildHeaderClasses,
  buildFooterClasses,
  buildFieldItemClasses,
} from "@/config/cardsUnified";

interface CallContextPanelProps {
  call: CallData;
}

const AGENT_COLOR = '#3B82F6';

export const CallContextPanel = ({ call }: CallContextPanelProps) => {
  const agentColor = call.agent?.primary_color || AGENT_COLOR;

  const fields = [
    { icon: User, label: "Name", value: call.caller_name, key: "name" },
    { icon: Phone, label: "Phone", value: call.caller_phone, key: "phone" },
    { icon: Mail, label: "Email", value: call.caller_email, key: "email" },
    { icon: MessageSquare, label: "Reason", value: call.caller_reason, key: "reason" },
    { icon: Building, label: "Business", value: call.captured_data?.business_name, key: "business" },
  ];

  const extraFields = Object.entries(call.captured_data || {})
    .filter(([key]) => !['business_name'].includes(key))
    .map(([key, value]) => ({
      icon: Circle,
      label: key.replace(/_/g, ' '),
      value: String(value),
      key,
    }));

  const allFields = [...fields, ...extraFields];
  const capturedCount = allFields.filter(f => f.value).length;

  return (
    <UnifiedCard topBorderColor={agentColor} hoverable={false} className="h-full w-full flex flex-col overflow-hidden p-0 rounded-none border-0 md:border md:border-t-0">
      <div className={buildHeaderClasses()}>
        <div className="flex items-center gap-2">
          <div
            className={CARDS_UNIFIED_ICONS.header.containerClass}
            style={{ backgroundColor: agentColor }}
          >
            <FileText className={CARDS_UNIFIED_ICONS.header.iconClass} strokeWidth={CARDS_UNIFIED_ICONS.header.iconStrokeWidth} />
          </div>
          <div>
            <UnifiedCardTitle className={`${CARDS_UNIFIED_TYPOGRAPHY.title} mb-0 whitespace-nowrap`}>Call Info Captured</UnifiedCardTitle>
            <UnifiedCardSubtitle className={`mb-0 ${CARDS_UNIFIED_TYPOGRAPHY.subtitle} whitespace-nowrap`}>AI-Captured Information</UnifiedCardSubtitle>
          </div>
        </div>
      </div>

      <div className="px-2 py-2 space-y-1.5 border-b border-border/50 bg-muted/20">
        <div className="flex items-center justify-between">
          <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} font-medium text-foreground`}>Call Info Captured</span>
          <span className={`${CARDS_UNIFIED_TYPOGRAPHY.label} font-semibold`} style={{ color: agentColor }}>
            {capturedCount}/{allFields.length}
          </span>
        </div>
        <div className="h-2 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              backgroundColor: agentColor,
              width: allFields.length > 0 ? `${(capturedCount / allFields.length) * 100}%` : '0%',
            }}
          />
        </div>
      </div>

      <ScrollArea className="flex-1">
        <UnifiedCardContent className="p-2 space-y-1.5">
          {allFields.map(field => (
            <div key={field.key} className={buildFieldItemClasses()}>
              <div className={CARDS_UNIFIED_ICONS.field.containerClass}>
                <field.icon
                  className={CARDS_UNIFIED_ICONS.field.iconClass}
                  style={{ color: agentColor }}
                  strokeWidth={CARDS_UNIFIED_ICONS.field.iconStrokeWidth}
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} text-muted-foreground capitalize`}>{field.label}</p>
                {field.value ? (
                  <p className={`${CARDS_UNIFIED_TYPOGRAPHY.value} text-foreground truncate`}>{field.value}</p>
                ) : (
                  <p className={`${CARDS_UNIFIED_TYPOGRAPHY.subtitle} italic text-muted-foreground/50`}>--</p>
                )}
              </div>
              {field.value && <CheckCircle className="w-4 h-4 text-green-500 shrink-0" />}
            </div>
          ))}
        </UnifiedCardContent>
      </ScrollArea>

      <UnifiedCardFooter className={`mt-0 ${buildFooterClasses()}`}>
        <div className={`flex justify-between ${CARDS_UNIFIED_TYPOGRAPHY.footerStatus}`}>
          <span className="text-muted-foreground">Call progress tracking active</span>
          <span className="font-semibold text-green-500">Live</span>
        </div>
      </UnifiedCardFooter>
    </UnifiedCard>
  );
};
