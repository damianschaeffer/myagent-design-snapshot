import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Download,
  Smartphone,
  Monitor,
  CheckCircle2,
  Share,
  MoreVertical,
  Zap,
  WifiOff,
  Bell,
  ArrowRight,
} from "lucide-react";
import { Header } from "@/components/Header";
import { motion, AnimatePresence } from "framer-motion";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const Install = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [platform, setPlatform] = useState<"ios" | "android" | "chrome-desktop" | "edge" | "other">("other");

  useEffect(() => {
    // Check if already installed
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setIsInstalled(true);
    }

    // Detect platform and browser
    const ua = navigator.userAgent;
    const isIOS =
      /iPad|iPhone|iPod/.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const isAndroid = /Android/.test(ua);
    const isChrome = /Chrome/.test(ua) && !/Edg/.test(ua);
    const isEdge = /Edg/.test(ua);

    if (isIOS) {
      setPlatform("ios");
    } else if (isAndroid) {
      setPlatform("android");
    } else if (isEdge) {
      setPlatform("edge");
    } else if (isChrome) {
      setPlatform("chrome-desktop");
    } else {
      setPlatform("other");
    }

    // Listen for install prompt
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    });

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setIsInstalled(true);
    }
    setDeferredPrompt(null);
  };

  const getInstructions = () => {
    switch (platform) {
      case "ios":
        return {
          title: "Install on iPhone / iPad",
          icon: <Smartphone className="w-8 h-8 text-primary" />,
          steps: [
            {
              title: "Tap the Share button",
              subtitle: (
                <>
                  Look for <Share className="inline w-4 h-4 align-text-bottom" /> at the bottom of Safari
                </>
              ),
              visual: (
                <div className="flex items-center justify-center gap-2 py-2">
                  <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-muted">
                    <Share className="w-5 h-5 text-primary" />
                  </div>
                </div>
              ),
            },
            {
              title: 'Scroll & tap "Add to Home Screen"',
              subtitle: "You may need to scroll the share sheet",
              visual: (
                <div className="flex items-center justify-center gap-2 py-2">
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-muted text-sm font-medium">
                    <Download className="w-4 h-4 text-primary" />
                    Add to Home Screen
                  </div>
                </div>
              ),
            },
            {
              title: 'Tap "Add" in the top right',
              subtitle: "My Agent AI will appear on your home screen",
              visual: (
                <div className="flex items-center justify-center gap-2 py-2">
                  <span className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-sm font-semibold">
                    Add
                  </span>
                </div>
              ),
            },
          ],
        };
      case "android":
        return {
          title: "Install on Android",
          icon: <Smartphone className="w-8 h-8 text-primary" />,
          steps: [
            {
              title: "Tap the menu button",
              subtitle: (
                <>
                  Tap <MoreVertical className="inline w-4 h-4 align-text-bottom" /> in the top right
                </>
              ),
              visual: (
                <div className="flex items-center justify-center py-2">
                  <div className="flex items-center justify-center w-10 h-10 rounded-full bg-muted">
                    <MoreVertical className="w-5 h-5 text-primary" />
                  </div>
                </div>
              ),
            },
            {
              title: 'Tap "Install app"',
              subtitle: 'Some browsers say "Add to Home screen"',
              visual: (
                <div className="flex items-center justify-center py-2">
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-muted text-sm font-medium">
                    <Download className="w-4 h-4 text-primary" />
                    Install app
                  </div>
                </div>
              ),
            },
            {
              title: "Confirm Install",
              subtitle: "The app icon will be added to your launcher",
              visual: (
                <div className="flex items-center justify-center py-2">
                  <span className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold">
                    Install
                  </span>
                </div>
              ),
            },
          ],
        };
      case "chrome-desktop":
        return {
          title: "Install in Chrome",
          icon: <Monitor className="w-8 h-8 text-primary" />,
          steps: [
            {
              title: "Click the install icon",
              subtitle: "Look in the right side of the address bar",
              visual: (
                <div className="flex items-center justify-center py-2">
                  <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-muted border border-border">
                    <Download className="w-5 h-5 text-primary" />
                  </div>
                </div>
              ),
            },
            {
              title: 'Click "Install"',
              subtitle: "A popup will confirm the installation",
              visual: null,
            },
            {
              title: "Done!",
              subtitle: "The app opens in its own window",
              visual: null,
            },
          ],
        };
      case "edge":
        return {
          title: "Install in Edge",
          icon: <Monitor className="w-8 h-8 text-primary" />,
          steps: [
            {
              title: "Click ••• menu",
              subtitle: "Top right of the browser",
              visual: null,
            },
            {
              title: 'Apps → "Install this site as an app"',
              subtitle: "Or look for the install icon in the address bar",
              visual: null,
            },
            {
              title: "Click Install",
              subtitle: "The app opens in its own window",
              visual: null,
            },
          ],
        };
      default:
        return {
          title: "Install App",
          icon: <Monitor className="w-8 h-8 text-primary" />,
          steps: [
            { title: "Open browser menu", subtitle: "Look for a menu button", visual: null },
            {
              title: 'Find "Install" or "Add to Home Screen"',
              subtitle: "Location varies by browser",
              visual: null,
            },
            { title: "Confirm installation", subtitle: "The app will be added to your device", visual: null },
          ],
        };
    }
  };

  const instructions = getInstructions();

  const benefits = [
    { icon: <Zap className="w-5 h-5" />, label: "Instant access from home screen" },
    { icon: <WifiOff className="w-5 h-5" />, label: "Works offline" },
    { icon: <Bell className="w-5 h-5" />, label: "Full-screen experience" },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-10 max-w-xl">
        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="text-center mb-8"
        >
          <h1 className="text-3xl md:text-4xl font-bold mb-3 bg-gradient-to-r from-primary via-primary/80 to-primary bg-clip-text text-transparent">
            Install My&nbsp;Agent&nbsp;AI
          </h1>
          <p className="text-muted-foreground text-base max-w-md mx-auto">
            Add the app to your home screen for quick access &amp; an immersive, native-like experience.
          </p>
        </motion.div>

        {/* Benefits row */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.15, duration: 0.4 }}
          className="flex flex-wrap justify-center gap-3 mb-8"
        >
          {benefits.map((b, i) => (
            <div
              key={i}
              className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted/60 text-sm text-foreground/80"
            >
              <span className="text-primary">{b.icon}</span>
              {b.label}
            </div>
          ))}
        </motion.div>

        <AnimatePresence mode="wait">
          {isInstalled ? (
            <motion.div
              key="installed"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
            >
              <Card className="border-green-500/50 bg-green-500/10">
                <CardHeader className="text-center pb-4">
                  <CheckCircle2 className="w-14 h-14 text-green-500 mx-auto mb-3" />
                  <CardTitle className="text-green-400">Already Installed!</CardTitle>
                  <CardDescription>
                    Open My Agent AI from your home screen to get started.
                  </CardDescription>
                </CardHeader>
              </Card>
            </motion.div>
          ) : deferredPrompt ? (
            <motion.div
              key="prompt"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
            >
              <Card className="border-primary/40 shadow-lg shadow-primary/10">
                <CardHeader className="text-center pb-2">
                  <Download className="w-14 h-14 text-primary mx-auto mb-3 animate-bounce" />
                  <CardTitle>Ready to Install</CardTitle>
                  <CardDescription>
                    Click the button below to add the app instantly.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex justify-center pt-2 pb-6">
                  <Button size="lg" onClick={handleInstallClick} className="gap-2 text-base px-6">
                    <Download className="w-5 h-5" />
                    Install Now
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          ) : (
            <motion.div
              key="manual"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <Card className="overflow-hidden">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-3 mb-1">
                    {instructions.icon}
                    <CardTitle className="text-lg">{instructions.title}</CardTitle>
                  </div>
                  <CardDescription>Follow these quick steps</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {instructions.steps.map((step, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="flex items-start gap-4 p-4 rounded-xl bg-muted/50 border border-border/50"
                    >
                      <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground font-bold text-sm shrink-0">
                        {index + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium leading-snug">{step.title}</p>
                        <p className="text-sm text-muted-foreground mt-0.5">{step.subtitle}</p>
                        {step.visual && <div className="mt-2">{step.visual}</div>}
                      </div>
                    </motion.div>
                  ))}

                  {/* Platform toggle */}
                  <div className="pt-4 border-t border-border">
                    <p className="text-xs text-muted-foreground text-center mb-3">
                      Wrong device? Select your platform:
                    </p>
                    <div className="flex justify-center gap-2 flex-wrap">
                      <Button
                        variant={platform === "ios" ? "default" : "outline"}
                        size="sm"
                        onClick={() => setPlatform("ios")}
                        className="gap-1"
                      >
                        <Smartphone className="w-4 h-4" />
                        iOS
                      </Button>
                      <Button
                        variant={platform === "android" ? "default" : "outline"}
                        size="sm"
                        onClick={() => setPlatform("android")}
                        className="gap-1"
                      >
                        <Smartphone className="w-4 h-4" />
                        Android
                      </Button>
                      <Button
                        variant={
                          platform === "chrome-desktop" || platform === "edge" || platform === "other"
                            ? "default"
                            : "outline"
                        }
                        size="sm"
                        onClick={() => setPlatform("chrome-desktop")}
                        className="gap-1"
                      >
                        <Monitor className="w-4 h-4" />
                        Desktop
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        <section aria-labelledby="install-troubleshooting" className="mt-8">
          <Card className="border-border/60">
            <CardHeader className="pb-3">
              <CardTitle id="install-troubleshooting" className="text-base">
                Not seeing the latest updates?
              </CardTitle>
              <CardDescription>
                On iOS browsers, an older cached version can stick around. This forces a clean refresh.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center">
              <Button
                variant="outline"
                onClick={() => {
                  window.location.href = `${window.location.origin}/?resetPwa=1`;
                }}
              >
                Refresh app & clear cache
              </Button>
            </CardContent>
          </Card>
        </section>

        <p className="mt-8 text-center text-sm text-muted-foreground max-w-sm mx-auto">
          Installing makes My&nbsp;Agent&nbsp;AI load faster, work offline, and feel like a native app.
        </p>
      </main>
    </div>
  );
};

export default Install;
