"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";

/**
 * How many renta.lk pages this tab can go back through.
 *
 * Moving forward adds one, the browser's Back takes one away. A visit that
 * arrives from outside (Google, WhatsApp, Facebook, a typed address) starts
 * at 0 — so our Back buttons never send people off the site or to a
 * half-built address; they go to the home page instead.
 */
const KEY = "renta:depth";
let popped = false;

const read = () => {
  try {
    return Number(sessionStorage.getItem(KEY) || "0") || 0;
  } catch {
    return 0;
  }
};
const write = (n: number) => {
  try {
    sessionStorage.setItem(KEY, String(Math.max(0, n)));
  } catch {}
};

/** Mount once (the site header): keeps the count as pages change. */
export function useTrackHistory() {
  const pathname = usePathname();
  const first = useRef(true);
  // The page last counted: React may run the effect twice for one page.
  const counted = useRef<string | null>(null);

  useEffect(() => {
    const onPop = () => {
      popped = true;
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    if (counted.current === pathname) return;
    counted.current = pathname;
    if (first.current) {
      first.current = false;
      const nav = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type;
      let fromUs = false;
      try {
        fromUs = !!document.referrer && new URL(document.referrer).origin === location.origin;
      } catch {}
      // A reload or browser back/forward keeps the count; a fresh arrival
      // from another site (or a new tab) starts again.
      if (nav !== "reload" && nav !== "back_forward") write(fromUs ? read() + 1 : 0);
      return;
    }
    write(popped ? read() - 1 : read() + 1);
    popped = false;
  }, [pathname]);
}

/** Back within renta.lk, or to `fallback` (home) when there's nowhere to go back to. */
export function useSafeBack(fallback = "/") {
  const router = useRouter();
  return () => {
    if (read() > 0 && window.history.length > 1) router.back();
    else router.push(fallback);
  };
}
