import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { resetPWAIfRequested, stripQueryParams } from "@/lib/pwa";

// If we landed here after a cache-bust reload, clean the URL.
stripQueryParams(["v"]);

// PWA service worker is DISABLED (selfDestroying mode in vite.config.ts).
// The self-destroying SW will auto-unregister on all devices.
// Also run the manual nuke in case someone visits ?resetPwa=1.
resetPWAIfRequested().catch((err) => console.error("[PWA] reset failed", err));

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

