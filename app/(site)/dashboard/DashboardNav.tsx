"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "@/components/site/Icon";

const TABS = [
  { href: "/dashboard", label: "Overview", icon: "home", exact: true },
  { href: "/dashboard/listings", label: "Listings", icon: "list" },
  { href: "/dashboard/enquiries", label: "Requests", icon: "chat" },
  { href: "/dashboard/billing", label: "Billing", icon: "wallet" },
  { href: "/dashboard/profile", label: "Profile", icon: "user" },
];

/**
 * All five sections visible at once on every screen: one segmented bar of
 * equal buttons (icon + label), the active one solid red. Nothing scrolls
 * off the edge.
 */
export default function DashboardNav() {
  const path = usePathname() ?? "";
  return (
    <nav aria-label="Dashboard" className="mt-4 grid grid-cols-5 gap-1 rounded-2xl bg-surface p-1 shadow-[var(--shadow-card)] ring-1 ring-line">
      {TABS.map((t) => {
        const active = t.exact ? path === t.href : path.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-[11.5px] font-semibold transition sm:flex-row sm:gap-2 sm:py-2.5 sm:text-[14px] ${
              active ? "bg-accent text-white shadow-[0_6px_16px_-6px_rgb(225_29_72/0.6)]" : "text-ink-2 hover:bg-sunken hover:text-ink"
            }`}
          >
            <Icon name={t.icon} size={19} stroke={active ? 2.3 : 2} className="shrink-0" />
            <span className="truncate">{t.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
