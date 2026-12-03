"use client";

import { usePathname } from "next/navigation";

/** Focused pages (sign-in, posting) end at their own actions: no footer. */
const NO_FOOTER = /^\/(get-started|login|register|forgot-password|reset-password|near)(\/|$)|^\/dashboard\/(items|listings)\/[^/]+$/;

export default function FooterGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/";
  return NO_FOOTER.test(pathname) ? null : <>{children}</>;
}
