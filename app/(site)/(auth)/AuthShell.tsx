"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

/**
 * Sign in / Create account share one compact card with a switch at the top,
 * so moving between them is one tap and keeps where you were heading (?next).
 */
export default function AuthShell({
  mode,
  title,
  children,
}: {
  mode?: "login" | "register";
  title?: string;
  children: React.ReactNode;
}) {
  const next = useSearchParams().get("next");
  const qs = next ? `?next=${encodeURIComponent(next)}` : "";

  return (
    <section className="wrap flex justify-center pt-4 pb-6 sm:pt-12">
      <div className="w-full max-w-sm">
        {mode ? (
          <div role="tablist" aria-label="Account" className="mb-4 grid grid-cols-2 rounded-full bg-sunken p-1">
            {(["login", "register"] as const).map((m) => (
              <Link
                key={m}
                role="tab"
                aria-selected={mode === m}
                href={`/${m}${qs}`}
                replace
                className={`flex h-10 items-center justify-center rounded-full text-[15px] font-semibold transition ${
                  mode === m ? "bg-surface text-ink shadow-[var(--shadow-card)]" : "text-ink-2"
                }`}
              >
                {m === "login" ? "Sign in" : "Create account"}
              </Link>
            ))}
          </div>
        ) : (
          <h1 className="title-2 mb-4 text-center">{title}</h1>
        )}
        {mode && <h1 className="sr-only">{mode === "login" ? "Sign in to renta.lk" : "Create a renta.lk account"}</h1>}
        <div className="card p-5 sm:p-6">{children}</div>
      </div>
    </section>
  );
}
