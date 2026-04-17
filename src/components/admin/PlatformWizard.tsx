import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { 
  Globe, ShoppingBag, Layout, Code2, HelpCircle, ArrowRight, 
  ArrowLeft, Check, Sparkles, Building, Palette, Wrench, RefreshCw,
  Copy, ExternalLink, Mail
} from 'lucide-react';
import { toast } from 'sonner';

interface PlatformWizardProps {
  agentName: string;
  embedCode: string;
  chatUrl: string;
  onSendEmail: () => void;
}

type Platform = 'wordpress' | 'shopify' | 'wix' | 'squarespace' | 'godaddy' | 'webflow' | 'custom' | 'unknown';

interface WizardStep {
  question: string;
  options: Array<{
    id: string;
    label: string;
    description: string;
    icon: React.ReactNode;
  }>;
}

const PlatformWizard: React.FC<PlatformWizardProps> = ({ 
  agentName, 
  embedCode, 
  chatUrl,
  onSendEmail 
}) => {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [showResult, setShowResult] = useState(false);

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard`);
  };

  // Question flow
  const getSteps = (): WizardStep[] => {
    const steps: WizardStep[] = [
      {
        question: "How is your website built?",
        options: [
          { 
            id: 'builder', 
            label: 'Website Builder', 
            description: 'Wix, Squarespace, GoDaddy, Webflow, etc.',
            icon: <Palette className="h-6 w-6" />
          },
          { 
            id: 'wordpress', 
            label: 'WordPress', 
            description: 'Self-hosted or WordPress.com',
            icon: <Globe className="h-6 w-6" />
          },
          { 
            id: 'shopify', 
            label: 'Shopify', 
            description: 'Shopify store or theme',
            icon: <ShoppingBag className="h-6 w-6" />
          },
          { 
            id: 'developer', 
            label: 'A developer built it', 
            description: "Someone else created it for me",
            icon: <Wrench className="h-6 w-6" />
          },
          { 
            id: 'unknown', 
            label: "I'm not sure", 
            description: "I don't know how it was made",
            icon: <HelpCircle className="h-6 w-6" />
          },
        ]
      }
    ];

    // If they selected website builder, ask which one
    if (answers.step0 === 'builder') {
      steps.push({
        question: "Which website builder do you use?",
        options: [
          { id: 'wix', label: 'Wix', description: 'Wix.com website', icon: <Layout className="h-6 w-6" /> },
          { id: 'squarespace', label: 'Squarespace', description: 'Squarespace website', icon: <Layout className="h-6 w-6" /> },
          { id: 'godaddy', label: 'GoDaddy', description: 'GoDaddy Website Builder', icon: <Building className="h-6 w-6" /> },
          { id: 'webflow', label: 'Webflow', description: 'Webflow website', icon: <Sparkles className="h-6 w-6" /> },
          { id: 'other', label: 'Other / Not listed', description: 'A different builder', icon: <HelpCircle className="h-6 w-6" /> },
        ]
      });
    }

    // If they said developer built it or unknown
    if (answers.step0 === 'developer' || answers.step0 === 'unknown') {
      steps.push({
        question: "Can you log in to edit your website?",
        options: [
          { id: 'yes_admin', label: 'Yes, I have a login', description: 'I can access settings or a dashboard', icon: <Check className="h-6 w-6" /> },
          { id: 'no_access', label: 'No, I need my developer', description: "I'll need to forward instructions", icon: <Mail className="h-6 w-6" /> },
        ]
      });
    }

    return steps;
  };

  const handleSelect = (optionId: string) => {
    const newAnswers = { ...answers, [`step${step}`]: optionId };
    setAnswers(newAnswers);
    
    const steps = getSteps();
    const nextStepIndex = step + 1;
    
    // Determine if we should show result or next question
    if (nextStepIndex >= steps.length || shouldShowResult(newAnswers)) {
      setShowResult(true);
    } else {
      setStep(nextStepIndex);
    }
  };

  const shouldShowResult = (currentAnswers: Record<string, string>): boolean => {
    // Direct platform selections
    if (currentAnswers.step0 === 'wordpress') return true;
    if (currentAnswers.step0 === 'shopify') return true;
    
    // Builder sub-selections
    if (currentAnswers.step0 === 'builder' && currentAnswers.step1) return true;
    
    // Developer/unknown path with access answer
    if ((currentAnswers.step0 === 'developer' || currentAnswers.step0 === 'unknown') && 
        currentAnswers.step1) return true;
    
    return false;
  };

  const getPlatform = (): Platform => {
    if (answers.step0 === 'wordpress') return 'wordpress';
    if (answers.step0 === 'shopify') return 'shopify';
    if (answers.step1 === 'wix') return 'wix';
    if (answers.step1 === 'squarespace') return 'squarespace';
    if (answers.step1 === 'godaddy') return 'godaddy';
    if (answers.step1 === 'webflow') return 'webflow';
    if (answers.step1 === 'other') return 'custom';
    if (answers.step1 === 'no_access') return 'unknown';
    if (answers.step1 === 'yes_admin') return 'custom';
    return 'custom';
  };

  const resetWizard = () => {
    setStep(0);
    setAnswers({});
    setShowResult(false);
  };

  const steps = getSteps();
  const currentStep = steps[step];

  // Result screens based on detected platform
  const renderResult = () => {
    const platform = getPlatform();

    // If they need to forward to developer
    if (answers.step1 === 'no_access') {
      return (
        <div className="space-y-6">
          <div className="text-center">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
              <Mail className="h-8 w-8 text-primary" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Perfect! Let's email your developer</h3>
            <p className="text-muted-foreground">
              We'll create a simple email with everything they need to add the chat widget.
            </p>
          </div>
          
          <Card className="p-4 bg-muted/30">
            <p className="text-sm mb-3 font-medium">Developer Instructions (copy this):</p>
            <div className="bg-background rounded-lg p-4 space-y-3 text-sm">
              <p>Hi,</p>
              <p>Please add this chat widget code to the website, just before the closing <code className="bg-muted px-1 rounded">&lt;/body&gt;</code> tag on all pages:</p>
              <pre className="bg-muted p-3 rounded text-xs overflow-x-auto">{embedCode}</pre>
              <p>That's it! The widget will appear in the corner of the website.</p>
            </div>
          </Card>

          <div className="flex gap-3">
            <Button onClick={onSendEmail} className="flex-1">
              <Mail className="h-4 w-4 mr-2" />
              Generate Full Email
            </Button>
            <Button variant="outline" onClick={() => copyToClipboard(embedCode, 'Code')}>
              <Copy className="h-4 w-4 mr-2" />
              Copy Code
            </Button>
          </div>
        </div>
      );
    }

    // Platform-specific instructions
    const instructions = getInstructions(platform);

    return (
      <div className="space-y-6">
        <div className="text-center">
          <div className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-4">
            <Check className="h-8 w-8 text-green-500" />
          </div>
          <h3 className="text-xl font-semibold mb-2">{instructions.title}</h3>
          <p className="text-muted-foreground text-sm">{instructions.subtitle}</p>
        </div>

        <Card className="p-5 bg-muted/30">
          <h4 className="font-semibold mb-4 flex items-center gap-2">
            {instructions.icon}
            {instructions.stepsTitle}
          </h4>
          <ol className="space-y-3">
            {instructions.steps.map((stepText, idx) => (
              <li key={idx} className="flex gap-3 text-sm">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold">
                  {idx + 1}
                </span>
                <span className="pt-0.5" dangerouslySetInnerHTML={{ __html: stepText }} />
              </li>
            ))}
          </ol>
          {instructions.tip && (
            <div className="mt-4 p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg text-sm">
              <strong>💡 Tip:</strong> {instructions.tip}
            </div>
          )}
        </Card>

        <div className="space-y-3">
          <p className="text-sm font-medium">Your embed code:</p>
          <div className="relative">
            <pre className="bg-muted/50 p-4 rounded-lg overflow-x-auto text-xs max-h-32 overflow-y-auto">
              <code>{embedCode}</code>
            </pre>
            <Button 
              size="sm" 
              className="absolute top-2 right-2"
              onClick={() => copyToClipboard(embedCode, 'Embed code')}
            >
              <Copy className="h-3 w-3 mr-1" />
              Copy
            </Button>
          </div>
        </div>

        <div className="flex gap-3 pt-2">
          <Button variant="outline" onClick={resetWizard} className="flex-1">
            <RefreshCw className="h-4 w-4 mr-2" />
            Start Over
          </Button>
          <Button onClick={() => window.open(`${chatUrl}?embed=true`, '_blank')} variant="outline">
            <ExternalLink className="h-4 w-4 mr-2" />
            Test Widget
          </Button>
        </div>
      </div>
    );
  };

  // Get platform-specific instructions
  const getInstructions = (platform: Platform) => {
    const platformInstructions: Record<Platform, {
      title: string;
      subtitle: string;
      icon: React.ReactNode;
      stepsTitle: string;
      steps: string[];
      tip?: string;
    }> = {
      wordpress: {
        title: "WordPress Installation",
        subtitle: "Add the widget to your WordPress site in 5 minutes",
        icon: <Globe className="h-5 w-5 text-blue-500" />,
        stepsTitle: "Follow these steps:",
        steps: [
          "Log in to your <strong>WordPress admin</strong> (yoursite.com/wp-admin)",
          "Go to <strong>Plugins → Add New</strong> and search for <strong>\"WPCode\"</strong>",
          "Click <strong>Install</strong> then <strong>Activate</strong>",
          "Go to <strong>Code Snippets → Add Snippet</strong>",
          "Click <strong>\"Add Your Custom Code\"</strong> and select <strong>HTML Snippet</strong>",
          "Paste the code below, set location to <strong>\"Site Wide Footer\"</strong>",
          "Toggle <strong>Active</strong> and click <strong>Save Snippet</strong>"
        ],
        tip: "WPCode is free and trusted by millions of sites. No coding needed!"
      },
      shopify: {
        title: "Shopify Installation",
        subtitle: "Add the widget to your Shopify store",
        icon: <ShoppingBag className="h-5 w-5 text-green-500" />,
        stepsTitle: "Follow these steps:",
        steps: [
          "Log in to your <strong>Shopify admin</strong>",
          "Go to <strong>Online Store → Themes</strong>",
          "Click the <strong>three dots (...)</strong> on your theme → <strong>Edit code</strong>",
          "In the <strong>Layout</strong> folder, click <strong>theme.liquid</strong>",
          "Use <strong>Ctrl+F</strong> (or Cmd+F) to find <code>&lt;/body&gt;</code>",
          "Paste the code <strong>directly above</strong> <code>&lt;/body&gt;</code>",
          "Click <strong>Save</strong>"
        ],
        tip: "Make a backup of your theme first by clicking Actions → Duplicate"
      },
      wix: {
        title: "Wix Installation",
        subtitle: "Add the widget to your Wix website",
        icon: <Layout className="h-5 w-5 text-purple-500" />,
        stepsTitle: "Follow these steps:",
        steps: [
          "Log in to your <strong>Wix dashboard</strong>",
          "Click <strong>Settings</strong> in the left menu",
          "Scroll down and click <strong>Custom Code</strong>",
          "Click <strong>\"+ Add Custom Code\"</strong>",
          "Paste the code below in the code box",
          "Name it <strong>\"" + agentName + " Chat Widget\"</strong>",
          "Select <strong>\"All pages\"</strong> and <strong>\"Body - end\"</strong>",
          "Click <strong>Apply</strong>"
        ]
      },
      squarespace: {
        title: "Squarespace Installation",
        subtitle: "Add the widget to your Squarespace site",
        icon: <Layout className="h-5 w-5 text-gray-500" />,
        stepsTitle: "Follow these steps:",
        steps: [
          "Log in to your <strong>Squarespace account</strong>",
          "Go to <strong>Settings → Advanced → Code Injection</strong>",
          "Scroll to the <strong>\"Footer\"</strong> section",
          "Paste the code below",
          "Click <strong>Save</strong>"
        ],
        tip: "Code Injection requires a Squarespace Business plan or higher"
      },
      godaddy: {
        title: "GoDaddy Installation",
        subtitle: "Add the widget to your GoDaddy website",
        icon: <Building className="h-5 w-5 text-teal-500" />,
        stepsTitle: "Follow these steps:",
        steps: [
          "Log in to your <strong>GoDaddy account</strong> and open your website editor",
          "Click <strong>Settings</strong> (gear icon) in the left menu",
          "Look for <strong>\"Site-wide Code\"</strong> or <strong>\"Custom Code\"</strong>",
          "Click <strong>\"Footer Code\"</strong> or <strong>\"Body - End\"</strong>",
          "Paste the code below",
          "Click <strong>Save</strong> and <strong>Publish</strong> your site"
        ],
        tip: "If using GoDaddy WordPress, follow the WordPress instructions instead"
      },
      webflow: {
        title: "Webflow Installation",
        subtitle: "Add the widget to your Webflow site",
        icon: <Sparkles className="h-5 w-5 text-indigo-500" />,
        stepsTitle: "Follow these steps:",
        steps: [
          "Open your project in the <strong>Webflow Designer</strong>",
          "Click the <strong>W</strong> menu → <strong>Project Settings</strong>",
          "Go to the <strong>Custom Code</strong> tab",
          "Paste the code in the <strong>\"Footer Code\"</strong> section",
          "Click <strong>Save Changes</strong>",
          "<strong>Publish</strong> your site to see the widget"
        ],
        tip: "Custom code requires a paid Webflow plan"
      },
      custom: {
        title: "Custom Installation",
        subtitle: "Add the widget to any HTML website",
        icon: <Code2 className="h-5 w-5 text-orange-500" />,
        stepsTitle: "Follow these steps:",
        steps: [
          "Open your website's <strong>HTML file</strong> (usually index.html)",
          "Find the closing <code>&lt;/body&gt;</code> tag at the bottom",
          "Paste the code <strong>directly above</strong> <code>&lt;/body&gt;</code>",
          "Save the file and upload it to your hosting"
        ],
        tip: "If you use a template system, look for a 'footer' partial or include file"
      },
      unknown: {
        title: "Need Help?",
        subtitle: "We'll help you figure out the best approach",
        icon: <HelpCircle className="h-5 w-5 text-amber-500" />,
        stepsTitle: "General instructions:",
        steps: [
          "Look for a <strong>Settings</strong> or <strong>Dashboard</strong> area in your website admin",
          "Search for <strong>\"Custom Code\"</strong>, <strong>\"Code Injection\"</strong>, or <strong>\"Footer\"</strong>",
          "Paste the code below in that section",
          "Save and publish your changes"
        ],
        tip: "Can't find it? Click 'Generate Full Email' to send us your details and we'll help!"
      }
    };

    return platformInstructions[platform];
  };

  if (showResult) {
    return (
      <Card className="p-6 max-w-xl mx-auto">
        {renderResult()}
      </Card>
    );
  }

  return (
    <Card className="p-6 max-w-xl mx-auto">
      <div className="space-y-6">
        {/* Progress indicator */}
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="text-primary font-medium">Question {step + 1}</span>
          <span>of {steps.length}+</span>
        </div>

        {/* Question */}
        <h3 className="text-xl font-semibold">{currentStep.question}</h3>

        {/* Options */}
        <div className="space-y-3">
          {currentStep.options.map((option) => (
            <button
              key={option.id}
              onClick={() => handleSelect(option.id)}
              className="w-full p-4 rounded-lg border-2 border-border hover:border-primary/50 hover:bg-primary/5 transition-all flex items-center gap-4 text-left group"
            >
              <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center group-hover:bg-primary/10 transition-colors">
                {option.icon}
              </div>
              <div className="flex-1">
                <div className="font-medium">{option.label}</div>
                <div className="text-sm text-muted-foreground">{option.description}</div>
              </div>
              <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
            </button>
          ))}
        </div>

        {/* Back button */}
        {step > 0 && (
          <Button variant="ghost" onClick={() => setStep(step - 1)} className="w-full">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
        )}
      </div>
    </Card>
  );
};

export default PlatformWizard;
