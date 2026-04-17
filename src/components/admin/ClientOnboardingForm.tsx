import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { CheckCircle, ArrowRight, ArrowLeft, Building, Target, Palette, Settings } from "lucide-react";
import { ONBOARDING_QUESTIONS, OnboardingQuestion, ClientOnboardingData } from "@/types/clientOnboarding";

interface ClientOnboardingFormProps {
  initialData?: Partial<ClientOnboardingData>;
  onComplete: (data: ClientOnboardingData) => void;
  onSaveProgress?: (data: Partial<ClientOnboardingData>) => void;
}

const CATEGORIES = [
  { id: 'business', label: 'Your Business', icon: Building, description: 'Tell us about your services' },
  { id: 'goals', label: 'Your Goals', icon: Target, description: 'What do you want to achieve?' },
  { id: 'branding', label: 'Your Brand', icon: Palette, description: 'How should we represent you?' },
  { id: 'technical', label: 'Technical Setup', icon: Settings, description: 'Where will the widget live?' },
];

const ClientOnboardingForm = ({ initialData, onComplete, onSaveProgress }: ClientOnboardingFormProps) => {
  const [currentCategory, setCurrentCategory] = useState(0);
  const [formData, setFormData] = useState<Record<string, string>>(
    initialData ? Object.entries(initialData).reduce((acc, [key, val]) => {
      acc[key] = String(val ?? '');
      return acc;
    }, {} as Record<string, string>) : {}
  );

  const categoryQuestions = ONBOARDING_QUESTIONS.filter(
    q => q.category === CATEGORIES[currentCategory].id
  );

  const progress = ((currentCategory + 1) / CATEGORIES.length) * 100;

  const handleInputChange = (questionId: string, value: string) => {
    const newData = { ...formData, [questionId]: value };
    setFormData(newData);
    onSaveProgress?.(newData as Partial<ClientOnboardingData>);
  };

  const handleNext = () => {
    if (currentCategory < CATEGORIES.length - 1) {
      setCurrentCategory(currentCategory + 1);
    } else {
      // Complete!
      onComplete({
        ...initialData,
        ...formData,
        intake_status: 'completed',
        completed_at: new Date().toISOString(),
      } as ClientOnboardingData);
    }
  };

  const handleBack = () => {
    if (currentCategory > 0) {
      setCurrentCategory(currentCategory - 1);
    }
  };

  const renderQuestion = (question: OnboardingQuestion) => {
    const value = formData[question.id] || '';

    switch (question.type) {
      case 'text':
        return (
          <Input
            value={value}
            onChange={(e) => handleInputChange(question.id, e.target.value)}
            placeholder={question.placeholder}
            className="mt-2"
          />
        );
      
      case 'textarea':
        return (
          <Textarea
            value={value}
            onChange={(e) => handleInputChange(question.id, e.target.value)}
            placeholder={question.placeholder}
            className="mt-2 min-h-[100px]"
          />
        );
      
      case 'select':
        return (
          <Select value={value} onValueChange={(v) => handleInputChange(question.id, v)}>
            <SelectTrigger className="mt-2">
              <SelectValue placeholder="Select an option..." />
            </SelectTrigger>
            <SelectContent>
              {question.options?.map((option) => (
                <SelectItem key={option} value={option}>{option}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      
      case 'radio':
        return (
          <RadioGroup
            value={value}
            onValueChange={(v) => handleInputChange(question.id, v)}
            className="mt-3 space-y-2"
          >
            {question.options?.map((option) => (
              <div key={option} className="flex items-center space-x-3 p-3 rounded-lg border hover:bg-muted/50 transition-colors cursor-pointer">
                <RadioGroupItem value={option} id={`${question.id}-${option}`} />
                <Label htmlFor={`${question.id}-${option}`} className="cursor-pointer flex-1">
                  {option}
                </Label>
              </div>
            ))}
          </RadioGroup>
        );
      
      default:
        return null;
    }
  };

  const CurrentIcon = CATEGORIES[currentCategory].icon;

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader className="space-y-4">
        {/* Progress indicator */}
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>Step {currentCategory + 1} of {CATEGORIES.length}</span>
          <span>{Math.round(progress)}% complete</span>
        </div>
        <Progress value={progress} className="h-2" />
        
        {/* Category tabs */}
        <div className="flex gap-2 pt-2">
          {CATEGORIES.map((cat, idx) => {
            const Icon = cat.icon;
            const isComplete = idx < currentCategory;
            const isCurrent = idx === currentCategory;
            
            return (
              <button
                key={cat.id}
                onClick={() => idx <= currentCategory && setCurrentCategory(idx)}
                disabled={idx > currentCategory}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                  isCurrent 
                    ? 'bg-primary text-primary-foreground' 
                    : isComplete 
                      ? 'bg-primary/10 text-primary hover:bg-primary/20' 
                      : 'bg-muted text-muted-foreground'
                }`}
              >
                {isComplete ? <CheckCircle className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                <span className="hidden sm:inline">{cat.label}</span>
              </button>
            );
          })}
        </div>
        
        <div className="pt-4">
          <CardTitle className="flex items-center gap-2">
            <CurrentIcon className="h-5 w-5 text-primary" />
            {CATEGORIES[currentCategory].label}
          </CardTitle>
          <CardDescription>
            {CATEGORIES[currentCategory].description}
          </CardDescription>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {categoryQuestions.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <p className="mb-2">No additional questions for this section.</p>
            <p className="text-sm">Your agent already captured the key information!</p>
          </div>
        ) : (
          categoryQuestions.map((question) => (
            <div key={question.id} className="space-y-1">
              <Label className="text-base font-medium">
                {question.question}
                {question.required && <span className="text-destructive ml-1">*</span>}
              </Label>
              {renderQuestion(question)}
            </div>
          ))
        )}
        
        {/* Navigation */}
        <div className="flex justify-between pt-6 border-t">
          <Button
            variant="outline"
            onClick={handleBack}
            disabled={currentCategory === 0}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          
          <Button onClick={handleNext}>
            {currentCategory === CATEGORIES.length - 1 ? (
              <>
                Complete Setup
                <CheckCircle className="h-4 w-4 ml-2" />
              </>
            ) : (
              <>
                Continue
                <ArrowRight className="h-4 w-4 ml-2" />
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default ClientOnboardingForm;
