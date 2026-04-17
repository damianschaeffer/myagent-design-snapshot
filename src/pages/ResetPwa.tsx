import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { resetPWA } from "@/lib/pwa";

const ResetPwa = () => {
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = "Reset App Cache | My Agent AI";

    resetPWA("/").catch((e) => {
      console.error("[PWA] resetPWA failed", e);
      setError("Reset failed in this browser session. Try the button below.");
    });
  }, []);

  return (
    <main className="min-h-screen bg-background flex items-center justify-center p-6">
      <section className="w-full max-w-md rounded-lg border border-border bg-card p-6 text-card-foreground">
        <h1 className="text-xl font-semibold">Resetting app cache…</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This clears the service worker + caches, then reloads the latest build.
        </p>

        {error && <p className="mt-4 text-sm text-destructive">{error}</p>}

        <div className="mt-6 flex flex-wrap gap-3">
          <Button onClick={() => resetPWA("/")}>Reset now</Button>
          <Button variant="outline" asChild>
            <a href="/">Go home</a>
          </Button>
        </div>
      </section>
    </main>
  );
};

export default ResetPwa;
