"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "./Icon";
import LoadingOverlay from "./LoadingOverlay";
import PostAdLink from "./PostAdLink";
import { useNearMe } from "./useNearMe";

/** Listing pages carry their own Call / WhatsApp bar in this spot. */
const LISTING_PATH = /^\/[a-z0-9-]+-rent\/[a-z-]+\/[^/]+$/;
/** Posting/editing forms have their own Back / Next bar there instead. */
const FORM_PATH = /^\/dashboard\/(items|listings)\/[^/]+$/;

const TABS = [
  { href: "/", label: "Home", icon: "home", match: (p: string) => p === "/" },
  { href: "/search", label: "Search", icon: "search", match: (p: string) => p.startsWith("/search") },
  { href: "/dashboard", label: "Account", icon: "user", match: (p: string) => p.startsWith("/dashboard") || p === "/login" || p === "/register" },
];

/**
 * Mobile bottom bar. Solid (not see-through) so it reads clearly over any
 * content, with the same five actions on every page.
 */
export default function TabBar() {
  const pathname = usePathname() ?? "/";
  const near = useNearMe();
  if (LISTING_PATH.test(pathname) || FORM_PATH.test(pathname)) return null;

  const [first, ...rest] = TABS;

  return (
    <nav
      aria-label="Tabs"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line-strong bg-surface pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_24px_rgba(0,0,0,0.08)] md:hidden"
    >
      <div className="mx-auto grid h-16 max-w-md grid-cols-5 items-center px-1">
        <Tab {...first} active={first.match(pathname)} />
        <button
          type="button"
          onClick={near.locate}
          className="flex h-full flex-col items-center justify-center gap-1 text-[11px] font-semibold text-ink-2 transition active:scale-95"
        >
          <Icon name="near" size={22} stroke={1.9} />
          Near me
        </button>
        <PostAdLink href="/get-started" aria-label="Post a free ad" className="flex flex-col items-center gap-0.5 text-[10px] font-semibold text-ink">
          <span className="flex size-10 items-center justify-center rounded-full bg-accent text-white shadow-[0_4px_14px_-4px_rgb(225_29_72/0.7)] transition active:scale-95">
            <Icon name="plus" size={22} stroke={2.6} />
          </span>
          Post ad
        </PostAdLink>
        {rest.map((t) => (
          <Tab key={t.href} {...t} active={t.match(pathname)} />
        ))}
      </div>
      <LoadingOverlay open={near.busy} icon="near" title="Finding rentals near you" detail={near.locating ? "Getting your location…" : "Sorting by distance…"} />
      {near.error && (
        <div role="alert" className="absolute inset-x-3 bottom-[calc(100%+8px)] flex items-start gap-3 rounded-2xl bg-ink px-4 py-3 text-[13px] text-canvas shadow-[var(--shadow-float)]">
          <span className="flex-1">{near.error}</span>
          <button type="button" onClick={near.clearError} aria-label="Dismiss" className="font-semibold">OK</button>
        </div>
      )}
    </nav>
  );
}

function Tab({ href, label, icon, active }: { href: string; label: string; icon: string; active: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex h-full flex-col items-center justify-center gap-1 text-[11px] font-semibold transition ${
        active ? "text-accent-ink" : "text-ink-2"
      }`}
    >
      <Icon name={icon} size={22} stroke={active ? 2.3 : 1.9} />
      {label}
    </Link>
  );
}
