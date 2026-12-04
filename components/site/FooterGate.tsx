"use client";

import { usePathname } from "next/navigation";

/** Focused pages (sign-in, posting, the whole owner dashboard): no footer. */
const NO_FOOTER = /^\/(get-started|login|register|forgot-password|reset-password|near|dashboard)(\/|$)/;

/**
 * Without the footer nothing pushes the page above the fixed bottom tab bar
 * on phones, so the last ad / button would sit hidden behind it. These pages
 * get an empty spacer instead: tab bar height + the phone's safe area + room
 * to breathe; a smaller gap on desktop, where there is no tab bar.
 */
export default function FooterGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/";
  if (NO_FOOTER.test(pathname)) {
    return <div aria-hidden="true" className="h-[calc(7rem+env(safe-area-inset-bottom))] md:h-16" />;
  }
  return <>{children}</>;
}
