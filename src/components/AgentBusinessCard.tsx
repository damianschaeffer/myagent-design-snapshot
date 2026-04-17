import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles } from "lucide-react";
import { BusinessTier, BUSINESS_TIERS, getRoleUnlockTier, BusinessRole } from "@/config/businessTiers";
import { RoleDetailModal } from "@/components/RoleDetailModal";
import sophiaAvatar from "@/assets/sophia-thumbnail.png";

interface AgentBusinessCardProps {
  tier: BusinessTier;
  previousTier?: BusinessTier;
}

// Group roles by the tier they were unlocked in
const groupRolesByTier = (roles: BusinessTier['totalTeam']) => {
  const groups: { tier: BusinessTier; roles: BusinessTier['totalTeam'] }[] = [];
  
  roles.forEach(role => {
    const unlockTier = getRoleUnlockTier(role.id);
    if (!unlockTier) return;
    
    const existingGroup = groups.find(g => g.tier.id === unlockTier.id);
    if (existingGroup) {
      existingGroup.roles.push(role);
    } else {
      groups.push({ tier: unlockTier, roles: [role] });
    }
  });
  
  // Sort by tier number in DESCENDING order (newest/highest tier first)
  return groups.sort((a, b) => b.tier.tierNumber - a.tier.tierNumber);
};

export const AgentBusinessCard: React.FC<AgentBusinessCardProps> = ({ 
  tier, 
  previousTier 
}) => {
  const [selectedRole, setSelectedRole] = useState<BusinessRole | null>(null);
  const [isRoleNew, setIsRoleNew] = useState(false);
  
  const previousTeamIds = new Set(previousTier?.totalTeam.map(r => r.id) || []);
  const TierIcon = tier.tierIcon;
  const groupedRoles = groupRolesByTier(tier.totalTeam);

  const handleRoleClick = (role: BusinessRole, isNew: boolean) => {
    setSelectedRole(role);
    setIsRoleNew(isNew);
  };
  
  return (
    <>
      <motion.div
        layout
        className="relative w-full max-w-md mx-auto"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        {/* Business Card Container */}
        <div 
          className="relative bg-card rounded-2xl overflow-hidden shadow-xl"
          style={{
            borderTop: `4px solid ${tier.borderColor}`,
          }}
        >
          {/* Header with Tier Badge at Top, then Services header, then Avatar */}
          <div 
            className="relative pt-4 pb-3 px-6"
            style={{
              background: `linear-gradient(180deg, ${tier.borderColor}15 0%, transparent 100%)`
            }}
          >
            <div className="flex flex-col items-center">
              {/* Tier Badge - Now at top */}
              <motion.div
                key={tier.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="inline-flex items-center gap-1.5 mb-2 px-3 py-1 rounded-full text-xs font-semibold text-white"
                style={{ backgroundColor: tier.borderColor }}
              >
                <TierIcon className="w-3 h-3" />
                {tier.tierName}
              </motion.div>
              
              {/* Services header row - moved above avatar */}
              <div className="flex items-center justify-between w-full mb-3">
                <span className="text-sm font-semibold text-foreground">Services</span>
                <span 
                  className="text-xs font-medium px-2 py-0.5 rounded-full"
                  style={{ 
                    backgroundColor: `${tier.borderColor}20`,
                    color: tier.borderColor 
                  }}
                >
                  {tier.totalTeam.length} unlocked
                </span>
              </div>
              
              {/* Avatar Container */}
              <motion.div
                className="relative"
                whileHover={{ scale: 1.02 }}
                transition={{ type: "spring", stiffness: 300 }}
              >
                {/* Glow ring */}
                <div 
                  className="absolute -inset-1 rounded-full opacity-60 blur-sm"
                  style={{ backgroundColor: tier.borderColor }}
                />
                
                {/* Avatar */}
                <div 
                  className="relative w-20 h-20 rounded-full overflow-hidden"
                  style={{ 
                    boxShadow: `0 0 0 3px ${tier.borderColor}` 
                  }}
                >
                  <img
                    src={sophiaAvatar}
                    alt="Sophia"
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </div>
                
                {/* Tier Icon Badge */}
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full flex items-center justify-center shadow-lg"
                  style={{ backgroundColor: tier.borderColor }}
                >
                  <TierIcon className="w-3.5 h-3.5 text-white" />
                </motion.div>
              </motion.div>
              
              {/* Name - tighter spacing to position name */}
              <h3 className="mt-2 text-lg font-bold text-foreground">Sophia</h3>
            </div>
          </div>
          
          {/* Services Section - no divider, services directly under header */}
          <div className="px-6 pb-5 pt-0">
            
            {/* Capability Pills List - Grouped by unlock tier */}
            <div className="space-y-1.5">
              <AnimatePresence mode="popLayout">
                {groupedRoles.map((group, groupIndex) => {
                  const GroupTierIcon = group.tier.tierIcon;
                  const isCurrentTier = group.tier.id === tier.id;
                  
                  return (
                    <motion.div
                      key={group.tier.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: groupIndex * 0.1 }}
                    >
                      {/* Tier group divider - skip for first group (current tier) - now solid with white text */}
                      {groupIndex > 0 && (
                        <div 
                          className="flex items-center gap-2 mb-1.5 mt-3"
                        >
                          <div 
                            className="flex-1 h-px"
                            style={{ backgroundColor: `${group.tier.borderColor}50` }}
                          />
                          <div 
                            className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold text-white"
                            style={{ 
                              backgroundColor: group.tier.borderColor
                            }}
                          >
                            <span className="opacity-80">+</span>
                            <GroupTierIcon className="w-2.5 h-2.5" />
                            {group.tier.tierName}
                          </div>
                          <div 
                            className="flex-1 h-px"
                            style={{ backgroundColor: `${group.tier.borderColor}50` }}
                          />
                        </div>
                      )}
                      
                      {/* Roles in this group - vertical pill style - outlined with colored text */}
                      <div className="flex flex-col items-center gap-1.5">
                        {group.roles.map((role, roleIndex) => {
                          const isNew = !previousTeamIds.has(role.id);
                          const roleColor = group.tier.borderColor;
                          
                          return (
                            <motion.button
                              key={role.id}
                              layout
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              exit={{ opacity: 0, x: 20 }}
                              transition={{ 
                                duration: 0.3,
                                delay: isNew ? roleIndex * 0.05 : 0
                              }}
                              onClick={() => handleRoleClick(role, isNew)}
                              className="inline-flex items-center gap-2 py-1.5 px-3 rounded-full bg-background w-fit cursor-pointer hover:scale-105 hover:shadow-md transition-all"
                              style={{
                                border: `2px solid ${roleColor}`,
                              }}
                            >
                              {/* Role Icon */}
                              <div 
                                className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0"
                                style={{ backgroundColor: roleColor }}
                              >
                                <role.icon className="w-2.5 h-2.5 text-white" />
                              </div>
                              
                              {/* Role Title - black/white based on theme */}
                              <span className="text-xs font-medium text-foreground">
                                {role.title}
                              </span>
                              
                              {/* NEW Badge with pulse animation */}
                              {isNew && (
                                <motion.div
                                  initial={{ scale: 0 }}
                                  animate={{ 
                                    scale: 1,
                                    boxShadow: [
                                      `0 0 0 0 ${roleColor}40`,
                                      `0 0 8px 2px ${roleColor}60`,
                                      `0 0 0 0 ${roleColor}40`
                                    ]
                                  }}
                                  transition={{
                                    scale: { duration: 0.3 },
                                    boxShadow: { duration: 2, repeat: Infinity, ease: "easeInOut" }
                                  }}
                                  className="flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full ml-1"
                                  style={{ 
                                    backgroundColor: roleColor,
                                    color: 'white'
                                  }}
                                >
                                  <Sparkles className="w-2.5 h-2.5" />
                                  NEW
                                </motion.div>
                              )}
                            </motion.button>
                          );
                        })}
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </div>
          
          {/* Footer - Start Here CTA */}
          {tier.tierNumber < 6 && (
            <div 
              className="px-6 py-4 border-t"
              style={{ borderColor: `${tier.borderColor}20` }}
            >
              <button 
                className="w-full flex items-center justify-center gap-2 text-sm font-semibold py-2 px-4 rounded-lg text-white transition-all hover:opacity-90"
                style={{ backgroundColor: tier.borderColor }}
              >
                Start Here
              </button>
            </div>
          )}
        </div>
      </motion.div>

      {/* Role Detail Modal */}
      <RoleDetailModal
        role={selectedRole}
        open={!!selectedRole}
        onOpenChange={(open) => !open && setSelectedRole(null)}
        isNew={isRoleNew}
      />
    </>
  );
};

export default AgentBusinessCard;
