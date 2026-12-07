"use client";

import { useEffect } from "react";
import { reportClientError } from "@/components/site/ErrorReporter";

/**
 * Last line of defence: the whole page (layout included) crashed. Plain
 * styles on purpose — the site's CSS may be what failed. Reported so it gets fixed.
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => reportClientError(error, "global crash"), [error]);
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: "64px 24px", textAlign: "center", color: "#111827" }}>
        <h1 style={{ fontSize: 24, margin: "0 0 8px" }}>Something went wrong</h1>
        <p style={{ color: "#6b7280", margin: "0 0 20px" }}>Please try again in a moment.</p>
        <button type="button" onClick={reset} style={{ padding: "12px 22px", borderRadius: 999, border: 0, background: "#e11d48", color: "#fff", fontSize: 16 }}>
          Try again
        </button>
      </body>
    </html>
  );
}
