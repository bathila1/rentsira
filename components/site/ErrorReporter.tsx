"use client";

import { useEffect } from "react";

/**
 * Tells us when something breaks in a visitor's browser, so it can be fixed
 * (Admin → Errors; new problems alert the admins' phones). At most 5 reports
 * a page, each problem once, and noise (browser extensions, cross-site
 * scripts we can't see) left out.
 */
let sent = 0;
const seen = new Set<string>();

export function reportClientError(err: unknown, kind = "error") {
  try {
    const e = err as { message?: string; stack?: string; digest?: string; reason?: unknown } | null;
    const message = String(e?.message ?? (typeof err === "string" ? err : "") ?? "").trim();
    if (!message || message === "Script error." || seen.has(message) || sent >= 5) return;
    if (/chrome-extension:|moz-extension:|safari-extension:/.test(e?.stack ?? "")) return;
    seen.add(message);
    sent++;
    void fetch("/api/client-error", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        kind,
        message: message.slice(0, 500),
        stack: e?.stack?.slice(0, 4000),
        digest: e?.digest,
        path: location.pathname,
      }),
    }).catch(() => {});
  } catch {}
}

export default function ErrorReporter() {
  useEffect(() => {
    const onError = (e: ErrorEvent) => {
      // Errors from scripts on other sites arrive without details: skip them.
      if (e.filename && !e.filename.startsWith(location.origin)) return;
      reportClientError(e.error ?? { message: e.message }, "script");
    };
    const onRejection = (e: PromiseRejectionEvent) => {
      const r = e.reason as { message?: string } | string | undefined;
      // Lost connection while loading — not a bug in the site.
      const msg = typeof r === "string" ? r : r?.message ?? "";
      if (/Failed to fetch|Load failed|NetworkError|network error/i.test(msg)) return;
      reportClientError(typeof r === "string" ? { message: r } : r, "promise");
    };
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);
  return null;
}
