"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/dashboard", label: "Overview", exact: true },
  { href: "/dashboard/listings", label: "Listings" },
  { href: "/dashboard/enquiries", label: "Requests" },
  { href: "/dashboard/billing", label: "Billing" },
  { href: "/dashboard/profile", label: "Profile" },
];

export default function DashboardNav() {
  const path = usePathname() ?? "";
  return (
    <nav aria-label="Dashboard" className="rail rail-wrap mt-4">
      {TABS.map((t) => {
        const active = t.exact ? path === t.href : path.startsWith(t.href);
        return (
          <Link key={t.href} href={t.href} aria-current={active ? "page" : undefined} className={`chip ${active ? "chip-active" : ""}`}>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
