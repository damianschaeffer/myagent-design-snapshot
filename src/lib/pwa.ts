// PWA helpers focused on update reliability (especially iOS Safari/Chrome)
// Build v2.7.0-unified-panels: Platform-agnostic show_panel/highlight_element (Dec 21, 2025)

export const BUILD_VERSION =
  (typeof __BUILD_TIME__ !== "undefined" && __BUILD_TIME__) || "dev";

export const stripQueryParams = (params: string[]) => {
  try {
    const url = new URL(window.location.href);
    let changed = false;
    for (const p of params) {
      if (url.searchParams.has(p)) {
        url.searchParams.delete(p);
        changed = true;
      }
    }
    if (changed) {
      const next = url.pathname + (url.searchParams.toString() ? `?${url.searchParams.toString()}` : "") + url.hash;
      window.history.replaceState({}, "", next);
    }
  } catch {
    // ignore
  }
};

const clearAllCaches = async () => {
  if (!('caches' in window)) return;
  const keys = await caches.keys();
  await Promise.all(keys.map((k) => caches.delete(k)));
};

const unregisterAllServiceWorkers = async () => {
  if (!('serviceWorker' in navigator)) return;
  const regs = await navigator.serviceWorker.getRegistrations();
  await Promise.all(regs.map((r) => r.unregister()));
};

/**
 * Allows a one-time "hard reset" to escape a stuck iOS service worker/cache.
 * Usage: open https://yourdomain.com/?resetPwa=1
 */
export const resetPWAIfRequested = async (param = 'resetPwa') => {
  const url = new URL(window.location.href);
  if (url.searchParams.get(param) !== '1') return false;

  // prevent loops if something goes wrong
  if (sessionStorage.getItem('pwa_reset_in_progress') === '1') return true;
  sessionStorage.setItem('pwa_reset_in_progress', '1');

  try {
    await unregisterAllServiceWorkers();
    await clearAllCaches();
  } finally {
    url.searchParams.delete(param);
    // bust HTTP cache for index.html/script on reload
    url.searchParams.set('v', String(Date.now()));
    window.location.replace(url.toString());
  }

  return true;
};

/**
 * Programmatic "hard reset" you can trigger from a page/button.
 * Clears SW + caches and then redirects to home with a cache-busting param.
 */
export const resetPWA = async (redirectPath = "/") => {
  try {
    await unregisterAllServiceWorkers();
    await clearAllCaches();
  } finally {
    const next = new URL(`${window.location.origin}${redirectPath}`);
    next.searchParams.set("v", String(Date.now()));
    window.location.replace(next.toString());
  }
};

/**
 * Force hard refresh - clears caches and reloads (stays on same path)
 */
export const forceHardRefresh = async () => {
  try {
    await unregisterAllServiceWorkers();
    await clearAllCaches();
  } catch (e) {
    console.error("[PWA] Error during hard refresh:", e);
  }
  // Reload with cache bust
  window.location.href = `${window.location.origin}${window.location.pathname}?v=${Date.now()}`;
};

export const setupPWAUpdateChecks = (checkForUpdate: () => void, intervalMs = 5 * 60 * 1000) => {
  let last = 0;
  const safeCheck = () => {
    const now = Date.now();
    if (now - last < 30_000) return; // throttle
    last = now;
    checkForUpdate();
  };

  window.addEventListener('focus', safeCheck);
  window.addEventListener('online', safeCheck);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) safeCheck();
  });

  const id = window.setInterval(safeCheck, intervalMs);

  return () => {
    window.clearInterval(id);
    window.removeEventListener('focus', safeCheck);
    window.removeEventListener('online', safeCheck);
  };
};

/**
 * Detect iOS browser (Safari or Chrome on iOS - both use WebKit)
 */
export const isIOSBrowser = (): boolean => {
  const ua = navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) || (ua.includes('Mac') && 'ontouchend' in document);
};

/**
 * Detect if running as installed PWA (standalone mode)
 */
export const isStandalonePWA = (): boolean => {
  return window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as any).standalone === true;
};
