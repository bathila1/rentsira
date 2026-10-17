"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "./Icon";

/** Listing pages carry their own Call / WhatsApp bar in this spot. */
const LISTING_PATH = /^\/[a-z-]+-rent\/[a-z-]+\/[^/]+$/;

const TABS = [
  { href: "/", label: "Home", icon: "home", match: (p: string) => p === "/" },
  { href: "/search", label: "Search", icon: "search", match: (p: string) => p.startsWith("/search") },
  { href: "/wedding-car-rent", label: "Wedding", icon: "wedding", match: (p: string) => p.startsWith("/wedding-car-rent") },
  { href: "/dashboard", label: "Account", icon: "user", match: (p: string) => p.startsWith("/dashboard") },
];

export default function TabBar() {
  const pathname = usePathname() ?? "/";
  if (LISTING_PATH.test(pathname)) return null;

  const [first, second, ...rest] = TABS;

  return (
    <nav
      aria-label="Tabs"
      className="glass fixed inset-x-0 bottom-0 z-40 border-t border-line pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <div className="mx-auto flex h-16 max-w-md items-center justify-around px-2">
        {[first, second].map((t) => (
          <Tab key={t.href} {...t} active={t.match(pathname)} />
        ))}
        <Link
          href="/get-started"
          aria-label="List your vehicle"
          className="flex size-12 items-center justify-center rounded-full bg-accent text-white shadow-[0_6px_20px_-6px_rgb(225_29_42/0.6)] transition active:scale-95"
        >
          <Icon name="plus" size={22} stroke={2.4} />
        </Link>
        {rest.map((t) => (
          <Tab key={t.href} {...t} active={t.match(pathname)} />
        ))}
      </div>
    </nav>
  );
}

function Tab({ href, label, icon, active }: { href: string; label: string; icon: string; active: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex w-16 flex-col items-center gap-0.5 text-[10px] font-medium transition ${
        active ? "text-accent-ink" : "text-ink-2"
      }`}
    >
      <Icon name={icon} size={24} stroke={active ? 2.1 : 1.8} />
      {label}
    </Link>
  );
}
