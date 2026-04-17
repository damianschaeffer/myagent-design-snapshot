import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BusinessTier, BusinessRole, BUSINESS_TIERS } from "@/config/businessTiers";
import { CARDS_UNIFIED_TYPOGRAPHY } from "@/config/cardsUnified";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogDescription 
} from "@/components/ui/dialog";
import { Users, X, CheckCircle2 } from "lucide-react";

interface RoleDetailModalProps {
  role: BusinessRole | null;
  isNew: boolean;
  open: boolean;
  onClose: () => void;
}

const RoleDetailModal: React.FC<RoleDetailModalProps> = ({ role, isNew, open, onClose }) => {
  if (!role) return null;
  
  const IconComponent = role.icon;
  
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-start gap-4">
            {/* Role icon */}
            <div 
              className="w-14 h-14 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: `${role.color}20` }}
            >
              <IconComponent className="w-7 h-7" style={{ color: role.color }} />
            </div>
            
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <DialogTitle className="text-lg font-bold text-foreground">
                  {role.title}
                </DialogTitle>
                {isNew && (
                  <Badge className="bg-primary text-primary-foreground text-[10px]">
                    NEW HIRE
                  </Badge>
                )}
              </div>
              <DialogDescription className="mt-1">
                {role.description}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        
        {/* Responsibilities */}
        <div className="mt-4">
          <h4 className={`${CARDS_UNIFIED_TYPOGRAPHY.label} font-semibold text-foreground mb-3`}>
            Key Responsibilities
          </h4>
          <ul className="space-y-2">
            {role.responsibilities.map((resp, idx) => (
              <motion.li
                key={idx}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="flex items-start gap-2"
              >
                <CheckCircle2 
                  className="w-4 h-4 mt-0.5 shrink-0" 
                  style={{ color: role.color }} 
                />
                <span className="text-sm text-muted-foreground">{resp}</span>
              </motion.li>
            ))}
          </ul>
        </div>
        
        {/* Footer */}
        <div 
          className="mt-6 p-3 rounded-lg text-center"
          style={{ backgroundColor: `${role.color}10` }}
        >
          <p className="text-xs text-muted-foreground">
            This AI team member works 24/7, never takes breaks, and learns from every interaction.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
};

interface OrgChartNodeProps {
  role: BusinessRole;
  isNew: boolean;
  delay: number;
  level: number;
  onClick: () => void;
}

const OrgChartNode: React.FC<OrgChartNodeProps> = ({ role, isNew, delay, level, onClick }) => {
  const IconComponent = role.icon;
  
  return (
    <motion.div
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0, opacity: 0 }}
      transition={{ 
        type: "spring", 
        stiffness: 300, 
        damping: 25,
        delay: delay * 0.1
      }}
      className="flex flex-col items-center"
    >
      {/* Connector line from top */}
      {level > 0 && (
        <motion.div
          initial={{ scaleY: 0 }}
          animate={{ scaleY: 1 }}
          transition={{ delay: delay * 0.1, duration: 0.2 }}
          className="w-0.5 h-4 bg-border origin-top"
        />
      )}
      
      {/* Node */}
      <motion.button
        whileHover={{ scale: 1.08, y: -3 }}
        whileTap={{ scale: 0.98 }}
        onClick={onClick}
        className={`relative flex flex-col items-center p-3 rounded-xl border-2 bg-card shadow-md cursor-pointer transition-shadow hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-background ${
          isNew ? 'ring-2 ring-primary ring-offset-2 ring-offset-background' : ''
        }`}
        style={{ 
          borderColor: role.color,
          // @ts-ignore
          '--tw-ring-color': role.color
        }}
      >
        {/* Click hint */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: delay * 0.1 + 0.3 }}
          className="absolute -bottom-1 left-1/2 -translate-x-1/2 text-[8px] text-muted-foreground bg-background px-1.5 rounded-full border border-border"
        >
          Click for details
        </motion.div>
        
        {/* New badge */}
        {isNew && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: delay * 0.1 + 0.2, type: "spring" }}
            className="absolute -top-2 -right-2"
          >
            <Badge 
              variant="default" 
              className="text-[9px] px-1.5 py-0.5 bg-primary text-primary-foreground"
            >
              NEW
            </Badge>
          </motion.div>
        )}
        
        {/* Avatar */}
        <div 
          className="w-12 h-12 rounded-full flex items-center justify-center mb-2"
          style={{ backgroundColor: `${role.color}20` }}
        >
          <IconComponent className="w-6 h-6" style={{ color: role.color }} />
        </div>
        
        {/* Title */}
        <p className={`${CARDS_UNIFIED_TYPOGRAPHY.label} font-semibold text-foreground text-center max-w-[100px] leading-tight`}>
          {role.title}
        </p>
      </motion.button>
    </motion.div>
  );
};

// Org structure levels based on hierarchy
const getOrgLevels = (roles: BusinessRole[]): BusinessRole[][] => {
  const levels: BusinessRole[][] = [];
  
  // Level 0: Executive (VP)
  const executives = roles.filter(r => r.id === "vp");
  if (executives.length > 0) levels.push(executives);
  
  // Level 1: Directors
  const directors = roles.filter(r => 
    r.id === "sales-director" || r.id === "ops-director"
  );
  if (directors.length > 0) levels.push(directors);
  
  // Level 2: Managers & Specialists
  const managers = roles.filter(r => 
    r.id === "office-manager" || 
    r.id === "social-media" || 
    r.id === "lead-gen" ||
    r.id === "ar-specialist" ||
    r.id === "ap-specialist"
  );
  if (managers.length > 0) levels.push(managers);
  
  // Level 3: Support Staff
  const support = roles.filter(r => 
    r.id === "call-concierge" || r.id === "exec-assistant"
  );
  if (support.length > 0) levels.push(support);
  
  return levels;
};

interface OrgChartVisualizationProps {
  tier: BusinessTier;
}

export const OrgChartVisualization: React.FC<OrgChartVisualizationProps> = ({ tier }) => {
  const [selectedRole, setSelectedRole] = useState<BusinessRole | null>(null);
  const [selectedRoleIsNew, setSelectedRoleIsNew] = useState(false);
  
  // Get previous tier's team for comparison
  const previousTierIndex = BUSINESS_TIERS.findIndex(t => t.id === tier.id) - 1;
  const previousTeam = previousTierIndex >= 0 ? BUSINESS_TIERS[previousTierIndex].totalTeam : [];
  const previousTeamIds = new Set(previousTeam.map(r => r.id));
  
  const orgLevels = getOrgLevels(tier.totalTeam);
  
  const handleRoleClick = (role: BusinessRole, isNew: boolean) => {
    setSelectedRole(role);
    setSelectedRoleIsNew(isNew);
  };
  
  let nodeIndex = 0;
  
  return (
    <div className="flex flex-col items-center py-6">
      {/* Role detail modal */}
      <RoleDetailModal 
        role={selectedRole}
        isNew={selectedRoleIsNew}
        open={!!selectedRole}
        onClose={() => setSelectedRole(null)}
      />
      
      {/* Company header */}
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="flex items-center gap-3 mb-6 px-6 py-3 rounded-2xl bg-gradient-to-r from-card to-muted/50 border border-border shadow-lg"
      >
        <div 
          className="w-10 h-10 rounded-xl flex items-center justify-center"
          style={{ backgroundColor: tier.borderColor }}
        >
          <Users className="w-5 h-5 text-white" />
        </div>
        <div>
          <h3 className={`${CARDS_UNIFIED_TYPOGRAPHY.title} font-bold text-foreground`}>
            {tier.tierName} Team
          </h3>
          <p className="text-xs text-muted-foreground">
            {tier.totalTeam.length} team member{tier.totalTeam.length !== 1 ? 's' : ''} · Click any role for details
          </p>
        </div>
      </motion.div>
      
      {/* Org chart levels */}
      <div className="flex flex-col items-center gap-2">
        <AnimatePresence mode="sync">
          {orgLevels.map((level, levelIndex) => (
            <React.Fragment key={`level-${levelIndex}`}>
              {/* Vertical connector between levels */}
              {levelIndex > 0 && (
                <motion.div
                  initial={{ scaleY: 0 }}
                  animate={{ scaleY: 1 }}
                  transition={{ delay: levelIndex * 0.15 }}
                  className="w-0.5 h-6 bg-border origin-top"
                />
              )}
              
              {/* Horizontal connector for multiple nodes */}
              {level.length > 1 && (
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ delay: levelIndex * 0.15 + 0.1 }}
                  className="h-0.5 bg-border"
                  style={{ 
                    width: `${Math.min(level.length * 120, 500)}px`
                  }}
                />
              )}
              
              {/* Level nodes */}
              <div className="flex items-start justify-center gap-4 flex-wrap">
                {level.map((role) => {
                  const isNew = !previousTeamIds.has(role.id);
                  const currentIndex = nodeIndex++;
                  return (
                    <OrgChartNode
                      key={role.id}
                      role={role}
                      isNew={isNew}
                      delay={currentIndex}
                      level={levelIndex}
                      onClick={() => handleRoleClick(role, isNew)}
                    />
                  );
                })}
              </div>
            </React.Fragment>
          ))}
        </AnimatePresence>
      </div>
      
      {/* Legend */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="flex items-center gap-4 mt-8 text-xs text-muted-foreground"
      >
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full bg-primary/20 ring-2 ring-primary ring-offset-1 ring-offset-background" />
          <span>New at this tier</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full bg-muted border border-border" />
          <span>Existing team</span>
        </div>
      </motion.div>
      
      {/* Growth message */}
      {tier.newHires.length > 0 && previousTierIndex >= 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="mt-6 p-4 rounded-xl bg-gradient-to-r from-primary/10 to-primary/5 border border-primary/20 text-center max-w-md"
        >
          <p className={`${CARDS_UNIFIED_TYPOGRAPHY.subtitle} text-primary font-medium`}>
            🎉 Welcome aboard: {tier.newHires.map(r => r.title).join(', ')}
          </p>
        </motion.div>
      )}
    </div>
  );
};

export default OrgChartVisualization;
