import React from "react";
import { motion } from "framer-motion";
import { X, Check, Sparkles } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BusinessRole, getRoleUnlockTier } from "@/config/businessTiers";

interface RoleDetailModalProps {
  role: BusinessRole | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isNew?: boolean;
}

export const RoleDetailModal: React.FC<RoleDetailModalProps> = ({
  role,
  open,
  onOpenChange,
  isNew = false,
}) => {
  if (!role) return null;

  const unlockTier = getRoleUnlockTier(role.id);
  const RoleIcon = role.icon;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-0 overflow-hidden">
        {/* Header with gradient background */}
        <div 
          className="relative px-6 pt-6 pb-4"
          style={{
            background: `linear-gradient(135deg, ${role.color}15 0%, ${role.color}05 100%)`,
          }}
        >
          {/* Close button */}
          <button
            onClick={() => onOpenChange(false)}
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-background/80 flex items-center justify-center hover:bg-background transition-colors"
          >
            <X className="w-4 h-4 text-muted-foreground" />
          </button>

          <div className="flex items-start gap-4">
            {/* Role Icon */}
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 300, delay: 0.1 }}
              className="w-14 h-14 rounded-xl flex items-center justify-center shadow-lg"
              style={{ backgroundColor: role.color }}
            >
              <RoleIcon className="w-7 h-7 text-white" />
            </motion.div>

            <div className="flex-1 pt-1">
              <div className="flex items-center gap-2 flex-wrap">
                <DialogTitle className="text-lg font-bold text-foreground">
                  {role.title}
                </DialogTitle>
                {isNew && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full text-white"
                    style={{ backgroundColor: role.color }}
                  >
                    <Sparkles className="w-3 h-3" />
                    NEW
                  </motion.span>
                )}
              </div>
              
              {unlockTier && (
                <p className="text-xs text-muted-foreground mt-0.5">
                  Unlocked at <span className="font-medium" style={{ color: unlockTier.borderColor }}>{unlockTier.tierName}</span> tier
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="px-6 pb-6">
          {/* Description */}
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="text-sm text-foreground/80 mb-4 leading-relaxed"
          >
            {role.description}
          </motion.p>

          {/* Responsibilities */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              Key Responsibilities
            </h4>
            <ul className="space-y-2">
              {role.responsibilities.map((responsibility, idx) => (
                <motion.li
                  key={idx}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.25 + idx * 0.05 }}
                  className="flex items-start gap-2.5"
                >
                  <div 
                    className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
                    style={{ backgroundColor: `${role.color}20` }}
                  >
                    <Check className="w-3 h-3" style={{ color: role.color }} />
                  </div>
                  <span className="text-sm text-foreground/80 leading-relaxed">
                    {responsibility}
                  </span>
                </motion.li>
              ))}
            </ul>
          </motion.div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default RoleDetailModal;
