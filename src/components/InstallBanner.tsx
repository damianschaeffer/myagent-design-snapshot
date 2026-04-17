import { useState, useEffect } from "react";
import { X, Download, ChevronRight, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

const BANNER_DISMISSED_KEY = "pwa-install-banner-dismissed";
const BANNER_DELAY_MS = 4000; // show after 4s to not interrupt first impression

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export const InstallBanner = () => {
  const [show, setShow] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    // Already dismissed this session
    const dismissed = localStorage.getItem(BANNER_DISMISSED_KEY);
    if (dismissed) return;

    // Already installed as PWA
    if (window.matchMedia("(display-mode: standalone)").matches) return;

    // Only show on mobile (or tablets masquerading as mobile)
    const isMobile =
      /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

    if (!isMobile) return;

    // Listen for native install prompt (Chrome/Edge on Android)
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    // Delay showing banner to let users explore first
    const timer = setTimeout(() => setShow(true), BANNER_DELAY_MS);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  const handleDismiss = () => {
    setShow(false);
    // Only persist dismissal for 7 days (re-prompt later)
    const expiry = Date.now() + 7 * 24 * 60 * 60 * 1000;
    localStorage.setItem(BANNER_DISMISSED_KEY, String(expiry));
  };

  const handleInstall = async () => {
    if (deferredPrompt) {
      // Native prompt available (Android Chrome/Edge)
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") {
        setShow(false);
      }
      setDeferredPrompt(null);
    } else {
      // iOS or browser without native prompt – go to instructions page
      navigate("/install");
    }
  };

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ type: "spring", damping: 22, stiffness: 260 }}
          className="fixed bottom-0 inset-x-0 z-50 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
        >
          <div className="mx-auto max-w-md rounded-2xl bg-gradient-to-br from-primary/95 to-primary shadow-xl shadow-primary/30 text-primary-foreground px-4 py-3 flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary-foreground/20 shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm leading-tight">Install My&nbsp;Agent</p>
              <p className="text-xs opacity-80 truncate">Add to home screen for quick access</p>
            </div>
            <Button
              size="sm"
              variant="secondary"
              onClick={handleInstall}
              className="h-9 px-3 gap-1 shrink-0 font-semibold"
            >
              Install
              <ChevronRight className="w-4 h-4" />
            </Button>
            <button
              onClick={handleDismiss}
              className="p-1.5 -mr-1 rounded-full hover:bg-primary-foreground/20 transition-colors"
              aria-label="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
