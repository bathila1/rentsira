import Image from "next/image";
import Link from "next/link";
import Icon from "./Icon";
import BackButton from "./BackButton";
import PostAdLink from "./PostAdLink";
import { SECTIONS } from "@/lib/catalog";

/** renta.lk's logo (public/logo1.jpg, the steering wheel) with the name. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-[22px] font-bold tracking-[-0.045em] ${className}`}>
      <Image src="/icons/logo-mark.png" alt="" width={26} height={26} unoptimized priority className="size-[26px] shrink-0" />
      <span>
        renta<span className="text-accent">.</span>
        <span className="font-semibold text-ink-2">lk</span>
      </span>
    </span>
  );
}

const NAV = ["vehicles", "camping-gear", "bbq-party", "sound-lighting", "event-items"]
  .map((slug) => SECTIONS.find((s) => s.slug === slug)!)
  .filter(Boolean);

export default function SiteHeader() {
  return (
    <header className="glass sticky top-0 z-40 border-b border-line">
      <div className="wrap flex h-13 items-center justify-between gap-4 md:h-14">
        <div className="flex items-center gap-1">
          <BackButton />
          <Link href="/" aria-label="renta.lk home" className="text-ink">
            <Logo />
          </Link>
        </div>

        <nav aria-label="Main" className="hidden items-center gap-0.5 lg:flex">
          {NAV.map((s) => (
            <Link
              key={s.slug}
              href={`/${s.slug}`}
              className="rounded-full px-3 py-2 text-[14px] font-medium text-ink-2 transition hover:bg-sunken hover:text-ink"
            >
              {s.name}
            </Link>
          ))}
          <Link
            href="/#categories"
            className="rounded-full px-3 py-2 text-[14px] font-medium text-ink-2 transition hover:bg-sunken hover:text-ink"
          >
            More
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <Link href="/search" aria-label="Search" className="icon-btn hidden md:inline-flex">
            <Icon name="search" size={18} stroke={2} />
          </Link>
          <Link href="/dashboard" aria-label="Your account" className="icon-btn hidden md:inline-flex">
            <Icon name="user" size={18} stroke={2} />
          </Link>
          <PostAdLink href="/get-started" className="btn btn-primary h-9 gap-1 px-3.5 text-[14px] md:h-10 md:px-4 md:text-[15px]">
            <Icon name="plus" size={16} stroke={2.6} className="md:hidden" />
            <span className="md:hidden">Post free</span>
            <span className="hidden md:inline">Post a free ad</span>
          </PostAdLink>
        </div>
      </div>
    </header>
  );
}
