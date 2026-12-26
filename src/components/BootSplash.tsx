"use client";

import { useEffect } from "react";

/**
 * Dismisses the server-rendered #mh-boot-splash overlay smoothly after hydration.
 * Putting the visual DOM + inline styles directly in layout.tsx guarantees zero
 * black/white flash even before JavaScript or external CSS finishes loading.
 */
export function BootSplashController() {
  useEffect(() => {
    const el = document.getElementById("mh-boot-splash");
    if (!el) return;

    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

    const startedAt = performance.now();
    // Show gracefully on cold start (slightly longer when launched from home screen)
    const minDisplayMs = isStandalone ? 900 : 500;
    const maxWaitMs = 2200;
    let dismissed = false;

    const dismiss = () => {
      if (dismissed) return;
      dismissed = true;
      el.classList.add("mh-splash-hidden");
      el.setAttribute("aria-hidden", "true");
      window.setTimeout(() => {
        el.style.display = "none";
      }, 480);
    };

    const scheduleDismiss = () => {
      const elapsed = performance.now() - startedAt;
      const wait = Math.max(0, minDisplayMs - elapsed);
      window.setTimeout(dismiss, wait);
    };

    const maxTimer = window.setTimeout(dismiss, maxWaitMs);

    if (document.readyState === "complete") {
      scheduleDismiss();
    } else {
      window.addEventListener("load", scheduleDismiss, { once: true });
    }

    return () => {
      window.clearTimeout(maxTimer);
      window.removeEventListener("load", scheduleDismiss);
    };
  }, []);

  return null;
}
