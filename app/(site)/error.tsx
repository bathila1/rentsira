"use client";

import Link from "next/link";
import { useEffect } from "react";
import { reportClientError } from "@/components/site/ErrorReporter";

// Shows a generic message only — never the error itself, which can carry
// internal details. The error is reported (Admin → Errors) so it gets fixed.
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => reportClientError(error, "page crash"), [error]);
  return (
    <section className="wrap flex flex-col items-start gap-5 pt-20 pb-10 sm:pt-28">
      <p className="eyebrow">Something went wrong</p>
      <h1 className="title-1">We hit a bump.</h1>
      <p className="lede max-w-lg">Please try again in a moment.</p>
      <div className="flex gap-2">
        <button type="button" onClick={reset} className="btn btn-primary">Try again</button>
        <Link href="/" className="btn btn-quiet">Home</Link>
      </div>
    </section>
  );
}
