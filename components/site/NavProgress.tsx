"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Feedback for every in-app link tap: a thin accent bar across the top at
 * once, and — only if the page takes longer than half a second — a small
 * "Loading…" pill, so a slow connection never looks like a dead tap.
 *
 * Done client-side on purpose: a route-level loading.tsx would start the
 * response before a page can redirect or 404, turning SEO redirects into 200s.
 */
export default function NavProgress() {
  const url = `${usePathname()}?${useSearchParams()}`;
  // The URL we were on when a link was tapped; loading until the URL changes.
  const [from, setFrom] = useState<string | null>(null);
  const loading = from !== null && from === url;

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const href = a.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("tel:") || href.startsWith("mailto:")) return;
      const next = new URL(a.href, location.href);
      if (next.origin !== location.origin) return;
      if (next.pathname === location.pathname && next.search === location.search) return;
      const current = `${location.pathname}?${location.search.replace(/^\?/, "")}`;
      setFrom(current);
      // Never get stuck if a navigation is cancelled.
      setTimeout(() => setFrom((f) => (f === current ? null : f)), 12000);
    }
    // Bubble phase (not capture), so links that cancel their own navigation
    // (empty-section popup, "Post ad" hint) are seen as defaultPrevented.
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  if (!loading) return null;
  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[3px] overflow-hidden">
        <div className="h-full origin-left bg-accent [animation:nav-progress_8s_cubic-bezier(.1,.7,.2,1)_forwards]" />
      </div>
      <div
        role="status"
        className="pointer-events-none fixed inset-x-0 top-20 z-[70] flex justify-center opacity-0 [animation:card-in_.2s_ease-out_.5s_forwards]"
      >
        <span className="glass flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-semibold shadow-[var(--shadow-float)] ring-1 ring-line">
          <span className="size-3.5 animate-spin rounded-full border-2 border-accent/25 border-t-accent" />
          Loading…
        </span>
      </div>
    </>
  );
}
