import { motion } from "framer-motion";
import { Check } from "lucide-react";

interface WizardProgressProps {
  steps: string[];
  currentStep: number;
}

const WizardProgress = ({ steps, currentStep }: WizardProgressProps) => {
  return (
    <div className="relative">
      <div className="flex justify-between items-center">
        {steps.map((step, index) => (
          <div key={index} className="flex flex-col items-center flex-1">
            <div className="relative z-10 flex items-center justify-center">
              <motion.div
                initial={false}
                animate={{
                  scale: index === currentStep ? 1.2 : 1,
                  backgroundColor:
                    index < currentStep
                      ? "hsl(var(--primary))"
                      : index === currentStep
                      ? "hsl(var(--primary))"
                      : "hsl(var(--muted))",
                }}
                className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold"
              >
                {index < currentStep ? (
                  <Check className="w-5 h-5" />
                ) : (
                  <span>{index + 1}</span>
                )}
              </motion.div>
            </div>
            <motion.p
              initial={false}
              animate={{
                color:
                  index <= currentStep
                    ? "hsl(var(--foreground))"
                    : "hsl(var(--muted-foreground))",
              }}
              className="text-xs mt-2 text-center hidden sm:block"
            >
              {step}
            </motion.p>
          </div>
        ))}
      </div>
      
      <div className="absolute top-5 left-0 w-full h-0.5 bg-muted -z-10">
        <motion.div
          initial={false}
          animate={{ width: `${(currentStep / (steps.length - 1)) * 100}%` }}
          transition={{ duration: 0.3 }}
          className="h-full bg-primary"
        />
      </div>
    </div>
  );
};

export default WizardProgress;
