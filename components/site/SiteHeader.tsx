import Link from "next/link";
import Icon from "./Icon";
import { CATEGORIES } from "@/lib/catalog";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`text-[22px] font-bold tracking-[-0.045em] ${className}`}>
      renta<span className="text-accent">.</span>
      <span className="font-semibold text-ink-2">lk</span>
    </span>
  );
}

const NAV = ["car-rent", "van-rent", "wedding-car-rent", "bus-rent"]
  .map((slug) => CATEGORIES.find((c) => c.slug === slug)!)
  .filter(Boolean);

export default function SiteHeader() {
  return (
    <header className="glass sticky top-0 z-40 border-b border-line">
      <div className="wrap flex h-14 items-center justify-between gap-4">
        <Link href="/" aria-label="renta.lk home" className="text-ink">
          <Logo />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {NAV.map((c) => (
            <Link
              key={c.slug}
              href={`/${c.slug}`}
              className="rounded-full px-3.5 py-2 text-[14px] font-medium text-ink-2 transition hover:bg-sunken hover:text-ink"
            >
              {c.plural}
            </Link>
          ))}
          <Link
            href="/vehicle-rent"
            className="rounded-full px-3.5 py-2 text-[14px] font-medium text-ink-2 transition hover:bg-sunken hover:text-ink"
          >
            All vehicles
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <Link href="/search" aria-label="Search" className="icon-btn">
            <Icon name="search" size={18} stroke={2} />
          </Link>
          <Link href="/seller/dashboard" aria-label="Your account" className="icon-btn">
            <Icon name="user" size={18} stroke={2} />
          </Link>
          <Link href="/get-started" className="btn btn-primary btn-sm hidden md:inline-flex">
            List your vehicle
          </Link>
        </div>
      </div>
    </header>
  );
}
