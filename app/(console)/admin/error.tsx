"use client";

import { useEffect } from "react";
import { reportClientError } from "@/components/site/ErrorReporter";

/** An admin page crashed: report it, and offer a retry instead of a blank screen. */
export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => reportClientError(error, "admin crash"), [error]);
  return (
    <div className="card flex flex-col items-start gap-3 p-6">
      <h1 className="title-2">This page hit a problem</h1>
      <p className="text-[14px] text-ink-2">It’s been logged in Errors. Try again, or go back.</p>
      <button type="button" onClick={reset} className="btn btn-primary btn-sm">Try again</button>
    </div>
  );
}
