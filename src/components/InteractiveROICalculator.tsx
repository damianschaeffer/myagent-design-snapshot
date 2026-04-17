import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Calculator, 
  TrendingUp, 
  Users, 
  UserPlus, 
  RefreshCcw,
  CheckCircle2,
  Trophy,
  ArrowRight
} from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { UnifiedCard } from "@/components/ui/UnifiedCard";
import BrandName from "@/components/BrandName";
import ConfettiCelebration from "@/components/ConfettiCelebration";

interface SliderConfig {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  prefix?: string;
  touched: boolean;
}

const InteractiveROICalculator: React.FC = () => {
  // Savings sliders state
  const [savingsSliders, setSavingsSliders] = useState<SliderConfig[]>([
    { id: 'hours', label: 'Hours/week on repetitive tasks', value: 15, min: 5, max: 40, step: 1, unit: 'hrs', touched: false },
    { id: 'hourlyRate', label: 'Your hourly value', value: 150, min: 50, max: 500, step: 10, unit: '/hr', prefix: '$', touched: false },
    { id: 'percentage', label: 'can handle', value: 50, min: 20, max: 80, step: 5, unit: '%', touched: false },
  ]);

  // Revenue sliders state
  const [revenueSliders, setRevenueSliders] = useState<SliderConfig[]>([
    { id: 'newLeads', label: 'New leads captured/month', value: 25, min: 5, max: 100, step: 5, unit: 'leads', touched: false },
    { id: 'reactivation', label: 'Lead reactivation rate', value: 15, min: 5, max: 50, step: 5, unit: '%', touched: false },
    { id: 'clientValue', label: 'Average client lifetime value', value: 2000, min: 500, max: 25000, step: 500, unit: '', prefix: '$', touched: false },
  ]);

  const [showConfetti, setShowConfetti] = useState(false);
  const [hasCompleted, setHasCompleted] = useState(false);

  // Calculate touched counts
  const savingsTouched = savingsSliders.filter(s => s.touched).length;
  const revenueTouched = revenueSliders.filter(s => s.touched).length;
  const totalTouched = savingsTouched + revenueTouched;
  const allComplete = totalTouched === 6;

  // Trigger confetti when all complete for the first time
  useEffect(() => {
    if (allComplete && !hasCompleted) {
      setShowConfetti(true);
      setHasCompleted(true);
    }
  }, [allComplete, hasCompleted]);

  // Savings Calculations
  const savingsCalc = useMemo(() => {
    const hours = savingsSliders[0].value;
    const rate = savingsSliders[1].value;
    const pct = savingsSliders[2].value;
    const timeSavedPerMonth = Math.round(hours * pct / 100 * 4.33);
    const valuePerMonth = Math.round(timeSavedPerMonth * rate);
    const annualSavings = valuePerMonth * 12;
    return { timeSavedPerMonth, valuePerMonth, annualSavings };
  }, [savingsSliders]);

  // Revenue Calculations
  const revenueCalc = useMemo(() => {
    const newLeads = revenueSliders[0].value;
    const reactivationRate = revenueSliders[1].value / 100;
    const clientValue = revenueSliders[2].value;
    
    // Assume 20% conversion rate on new leads captured by agent
    const newClientsFromLeads = Math.round(newLeads * 0.20);
    const newRevenueMonthly = newClientsFromLeads * clientValue;
    
    // Reactivation: assume 50 dormant leads in database, reactivate X%
    const dormantLeads = 50;
    const reactivatedClients = Math.round(dormantLeads * reactivationRate * 0.30); // 30% of reactivated convert
    const reactivationRevenueMonthly = reactivatedClients * clientValue;
    
    const totalMonthlyRevenue = newRevenueMonthly + reactivationRevenueMonthly;
    const annualRevenue = totalMonthlyRevenue * 12;
    
    return { 
      newClientsFromLeads, 
      reactivatedClients,
      totalMonthlyRevenue, 
      annualRevenue 
    };
  }, [revenueSliders]);

  // Total combined value
  const totalAnnualValue = savingsCalc.annualSavings + revenueCalc.annualRevenue;

  const updateSavingsSlider = (index: number, value: number) => {
    setSavingsSliders(prev => prev.map((s, i) => 
      i === index ? { ...s, value, touched: true } : s
    ));
  };

  const updateRevenueSlider = (index: number, value: number) => {
    setRevenueSliders(prev => prev.map((s, i) => 
      i === index ? { ...s, value, touched: true } : s
    ));
  };

  const formatValue = (slider: SliderConfig) => {
    const formatted = slider.value >= 1000 
      ? `${(slider.value / 1000).toFixed(slider.value >= 10000 ? 0 : 1)}k`
      : slider.value.toLocaleString();
    return `${slider.prefix || ''}${formatted}${slider.unit}`;
  };

  return (
    <div className="relative">
      <ConfettiCelebration 
        trigger={showConfetti} 
        color="hsl(var(--primary))" 
        onComplete={() => setShowConfetti(false)} 
      />
      
      <UnifiedCard className="p-4 md:p-6 overflow-hidden" topBorderColor="hsl(var(--gold))" hoverable={false}>
        {/* Progress indicator */}
        <div className="mb-6">
          <div className="flex flex-col items-center justify-center mb-3 gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-gold flex items-center justify-center shadow-md">
                <Trophy className="w-5 h-5 text-white" />
              </div>
              <span className="text-lg md:text-xl font-bold text-gold">
                {allComplete ? 'Complete! See Your Full Potential Below' : `Discover Your ROI Potential (${totalTouched}/6)`}
              </span>
            </div>
            <AnimatePresence>
              {allComplete && (
                <motion.div
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="flex items-center gap-1 text-success"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span className="text-xs font-semibold">All Set!</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <div className="h-2 bg-muted/30 rounded-full overflow-hidden">
            <motion.div 
              className="h-full bg-gradient-to-r from-primary via-success to-gold rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${(totalTouched / 6) * 100}%` }}
              transition={{ duration: 0.5, ease: "easeOut" }}
            />
          </div>
        </div>

        {/* Two-column layout for sliders */}
        <div className="grid lg:grid-cols-2 gap-4 md:gap-6 mb-6">
          {/* Cost Savings Panel */}
          <UnifiedCard compact topBorderColor="hsl(var(--primary))" hoverable={false}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg md:text-xl font-bold text-foreground flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center shadow-md">
                  <Calculator className="w-5 h-5 text-white" />
                </div>
                Cost Savings
              </h3>
              <div className="flex gap-1.5">
                {[0, 1, 2].map(i => (
                  <div 
                    key={i} 
                    className={`w-2.5 h-2.5 rounded-full transition-colors ${
                      savingsSliders[i].touched ? 'bg-primary' : 'bg-muted-foreground/30'
                    }`} 
                  />
                ))}
              </div>
            </div>
            <div className="space-y-5">
              {savingsSliders.map((slider, index) => (
                <SliderRow
                  key={slider.id}
                  slider={slider}
                  onChange={(value) => updateSavingsSlider(index, value)}
                  formatValue={formatValue}
                  showBrandName={slider.id === 'percentage'}
                />
              ))}
            </div>
          </UnifiedCard>

          {/* Revenue Growth Panel */}
          <UnifiedCard compact topBorderColor="hsl(var(--success))" hoverable={false}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg md:text-xl font-bold text-foreground flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-success flex items-center justify-center shadow-md">
                  <TrendingUp className="w-5 h-5 text-white" />
                </div>
                Revenue Growth
              </h3>
              <div className="flex gap-1.5">
                {[0, 1, 2].map(i => (
                  <div 
                    key={i} 
                    className={`w-2.5 h-2.5 rounded-full transition-colors ${
                      revenueSliders[i].touched ? 'bg-success' : 'bg-muted-foreground/30'
                    }`} 
                  />
                ))}
              </div>
            </div>
            <div className="space-y-5">
              {revenueSliders.map((slider, index) => (
                <SliderRow
                  key={slider.id}
                  slider={slider}
                  onChange={(value) => updateRevenueSlider(index, value)}
                  formatValue={formatValue}
                  accentColor="success"
                  icon={
                    slider.id === 'newLeads' ? UserPlus :
                    slider.id === 'reactivation' ? RefreshCcw : Users
                  }
                />
              ))}
            </div>
          </UnifiedCard>
        </div>

        {/* Results Dashboard */}
        <div className="grid lg:grid-cols-3 gap-4">
          {/* Savings Results */}
          <ResultCard
            title="Annual Savings"
            subtitle="Time reclaimed as value"
            value={savingsCalc.annualSavings}
            color="primary"
            icon={Calculator}
            subValue={`${savingsCalc.timeSavedPerMonth} hrs/mo saved`}
            isComplete={savingsTouched === 3}
          />

          {/* Revenue Results */}
          <ResultCard
            title="Annual Revenue"
            subtitle="New clients & reactivations"
            value={revenueCalc.annualRevenue}
            color="success"
            icon={TrendingUp}
            subValue={`${revenueCalc.newClientsFromLeads + revenueCalc.reactivatedClients} new clients/mo`}
            isComplete={revenueTouched === 3}
          />

          {/* Total Combined */}
          <motion.div 
            className="relative lg:row-span-1"
            animate={allComplete ? { scale: [1, 1.02, 1] } : {}}
            transition={{ duration: 0.5 }}
          >
            <UnifiedCard 
              topBorderColor="hsl(var(--gold))" 
              hoverable={false} 
              className={`h-full transition-all ${allComplete ? 'shadow-lg shadow-gold/20' : ''}`}
            >
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-lg bg-gold flex items-center justify-center">
                  <Trophy className="w-5 h-5 text-white" />
                </div>
                <div>
                  <span className="text-xs font-semibold text-gold uppercase tracking-wide">Total Annual Value</span>
                  <p className="text-[10px] text-muted-foreground">Savings + Revenue combined</p>
                </div>
              </div>
              <motion.p 
                key={totalAnnualValue}
                initial={{ scale: 0.9, opacity: 0.5 }}
                animate={{ scale: 1, opacity: 1 }}
                className="text-4xl md:text-5xl font-bold text-gold"
              >
                ${totalAnnualValue.toLocaleString()}
              </motion.p>
              <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                <span>${savingsCalc.annualSavings.toLocaleString()} savings</span>
                <ArrowRight className="w-3 h-3" />
                <span>${revenueCalc.annualRevenue.toLocaleString()} revenue</span>
              </div>
              
              {!allComplete && (
                <motion.p 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-xs text-muted-foreground mt-3 italic"
                >
                  Move all sliders to see your full potential
                </motion.p>
              )}
            </UnifiedCard>
          </motion.div>
        </div>
      </UnifiedCard>
    </div>
  );
};

// Slider Row Component
interface SliderRowProps {
  slider: SliderConfig;
  onChange: (value: number) => void;
  formatValue: (slider: SliderConfig) => string;
  showBrandName?: boolean;
  accentColor?: string;
  icon?: React.ElementType;
}

const SliderRow: React.FC<SliderRowProps> = ({ 
  slider, 
  onChange, 
  formatValue, 
  showBrandName,
  accentColor = 'primary',
  icon: Icon
}) => {
  const isSuccess = accentColor === 'success';
  const colorClass = isSuccess ? 'text-success' : 'text-primary';
  const bgColorClass = isSuccess ? 'bg-success/10' : 'bg-primary/10';
  
  return (
    <div className="group">
      <div className="flex justify-between items-center mb-3">
        <label className="text-sm font-medium text-foreground group-hover:text-primary transition-colors flex items-center gap-1.5">
          {Icon && <Icon className={`w-3.5 h-3.5 ${colorClass}`} />}
          {showBrandName ? (
            <><BrandName className="text-[1em]" /> {slider.label}</>
          ) : (
            slider.label
          )}
        </label>
        <motion.span 
          key={slider.value}
          initial={{ scale: 1.2 }}
          animate={{ scale: 1 }}
          className={`text-sm font-bold ${bgColorClass} px-3 py-1 rounded-full ${
            slider.touched ? colorClass : 'text-foreground'
          }`}
        >
          {formatValue(slider)}
        </motion.span>
      </div>
      
      <div className="relative">
        {/* Pulse animation for untouched sliders */}
        <AnimatePresence>
          {!slider.touched && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: [0.3, 0.6, 0.3] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 2, repeat: Infinity }}
              className={`absolute inset-0 rounded-full ${
                isSuccess ? 'bg-success/20' : 'bg-primary/20'
              } blur-md pointer-events-none`}
            />
          )}
        </AnimatePresence>
        
        <Slider 
          value={[slider.value]} 
          onValueChange={value => onChange(value[0])} 
          min={slider.min} 
          max={slider.max} 
          step={slider.step}
          variant={isSuccess ? "green" : "primary"}
        />
      </div>
      
      <div className="flex justify-between text-xs text-muted-foreground mt-1">
        <span>{slider.prefix || ''}{slider.min.toLocaleString()}{slider.min >= 100 ? '' : slider.unit}</span>
        <span>{slider.prefix || ''}{slider.max.toLocaleString()}{slider.max >= 100 ? '' : slider.unit}</span>
      </div>
    </div>
  );
};

// Result Card Component
interface ResultCardProps {
  title: string;
  subtitle: string;
  value: number;
  color: string;
  icon: React.ElementType;
  subValue: string;
  isComplete: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ 
  title, 
  subtitle, 
  value, 
  color, 
  icon: Icon, 
  subValue,
  isComplete 
}) => {
  const colorClasses = {
    'primary': {
      topBorder: 'hsl(var(--primary))',
      iconBg: 'bg-primary',
      iconColor: 'text-white',
      textColor: 'text-primary'
    },
    'success': {
      topBorder: 'hsl(var(--success))',
      iconBg: 'bg-success',
      iconColor: 'text-white',
      textColor: 'text-success'
    }
  };
  
  const colors = colorClasses[color as keyof typeof colorClasses] || colorClasses.primary;
  
  return (
    <motion.div 
      whileHover={{ scale: 1.02, y: -2 }}
      className="relative group"
    >
      <UnifiedCard topBorderColor={colors.topBorder} hoverable={false} className="h-full">
        <div className="flex items-center gap-2 mb-2">
          <div className={`w-7 h-7 rounded-lg ${colors.iconBg} flex items-center justify-center`}>
            <Icon className={`w-4 h-4 ${colors.iconColor}`} />
          </div>
          <div>
            <span className="text-xs font-semibold text-foreground uppercase tracking-wide">{title}</span>
            <p className="text-[10px] text-muted-foreground">{subtitle}</p>
          </div>
        </div>
        <motion.p 
          key={value}
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className={`text-3xl md:text-4xl font-bold ${colors.textColor}`}
        >
          ${value.toLocaleString()}
        </motion.p>
        <p className="text-xs text-muted-foreground mt-1">{subValue}</p>
        
        {!isComplete && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.7 }}
            className="absolute top-2 right-2 text-xs text-muted-foreground bg-muted/50 px-2 py-0.5 rounded"
          >
            Adjust sliders
          </motion.div>
        )}
      </UnifiedCard>
    </motion.div>
  );
};

export default InteractiveROICalculator;
