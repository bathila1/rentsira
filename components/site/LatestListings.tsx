import { mainPrice } from "@/lib/serp";
import Image from "next/image";
import Link from "next/link";
import Icon from "./Icon";
import CardContact from "./CardContact";
import BoostBadge from "./BoostBadge";
import { findListings, formatRs, type Listing } from "@/lib/listings";
import { findItems } from "@/lib/items";

const COUNT = 10;
const DAY = 86_400_000;

/** Day-level only: the page is cached for up to 10 minutes, so no "5 min ago". */
function listedLabel(iso: string, now: number) {
  const days = Math.floor((now - new Date(iso).getTime()) / DAY);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} wk ago`;
  return null;
}

/**
 * Home page: the newest ads, vehicles and items together, so visitors see the
 * site is busy. Part of the cached home page (no work per visit); photos are
 * lazy, sized to the card, and the section skips rendering until it's near
 * the screen.
 */
export default async function LatestListings() {
  const [vehicles, items] = await Promise.all([
    findListings({ sort: "latest", limit: COUNT }),
    findItems({ sort: "latest", limit: COUNT }),
  ]);
  const latest = [...vehicles.items, ...items.items]
    .filter((l) => l.images[0])
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, COUNT);
  if (latest.length < 4) return null;
  // eslint-disable-next-line react-hooks/purity -- rendered on the server, refreshed every 10 minutes.
  const now = Date.now();

  return (
    <section aria-labelledby="latest-title" className="mt-14 [contain-intrinsic-size:auto_520px] [content-visibility:auto] sm:mt-16">
      <div className="wrap flex items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <span className="inline-flex items-center gap-2 text-[12px] font-semibold tracking-[0.14em] text-[#1d8a4a] uppercase">
            <span aria-hidden="true" className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#22c55e] opacity-60 motion-reduce:hidden" />
              <span className="relative inline-flex size-2 rounded-full bg-[#22c55e]" />
            </span>
            Live now
          </span>
          <h2 id="latest-title" className="title-2">Just listed</h2>
        </div>
        <Link href="/search" className="inline-flex shrink-0 items-center gap-1 text-[15px] font-semibold text-accent-ink hover:underline">
          See all <Icon name="arrowRight" size={16} stroke={2.2} />
        </Link>
      </div>

      {/* Phones: a compact list (photo left, details right). Wider screens: 5 × 2 grid. */}
      <ul className="wrap mt-4 flex flex-col gap-2.5 sm:mt-5 sm:grid sm:grid-cols-3 sm:gap-x-5 sm:gap-y-8 lg:grid-cols-5">
        {latest.map((l) => (
          <li key={`${l.kind}-${l.id}`}>
            <LatestCard listing={l} label={listedLabel(l.createdAt, now)} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function LatestCard({ listing: l, label }: { listing: Listing; label: string | null }) {
  // Daily, else per event / week / month (many event items have no daily rate).
  const main = mainPrice({ ...l, wedding: false });
  const price = main?.amount ?? null;
  const unit = main?.unit ?? null;
  return (
    <div className="relative">
      <Link
        href={l.url}
        className={`group flex gap-3 rounded-[18px] bg-surface p-2 transition active:scale-[0.99] sm:flex-col sm:gap-2.5 sm:rounded-none sm:bg-transparent sm:p-0 sm:active:scale-100 ${
          l.boosted ? `boost-row ${l.featured ? "boost-featured" : ""}` : "shadow-[var(--shadow-card)] sm:shadow-none"
        }`}
      >
        <div
          className={`relative aspect-[4/3] w-[120px] shrink-0 overflow-hidden rounded-[14px] bg-sunken sm:w-auto sm:rounded-[20px] ${
            l.boosted ? "boost-photo" : ""
          } ${l.featured ? "boost-shine" : ""}`}
        >
          <Image
            src={l.images[0]}
            alt={`${l.title} for rent in ${l.districtName}`}
            fill
            loading="lazy"
            sizes="(min-width: 1024px) 240px, (min-width: 640px) 30vw, 120px"
            className="object-cover transition duration-500 ease-out [@media(hover:hover)]:group-hover:scale-[1.04]"
          />
          {l.boosted ? (
            <BoostBadge featured={l.featured} small className="top-1.5 left-1.5 sm:top-2.5 sm:left-2.5" />
          ) : (
            label && (
              <span className="glass absolute top-2.5 left-2.5 hidden rounded-full px-2.5 py-1 text-[11.5px] font-semibold text-ink sm:inline">
                {label}
              </span>
            )
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5 py-0.5 pr-11 sm:px-1 sm:py-0">
          <h3 className="line-clamp-2 text-[15.5px] leading-snug font-semibold tracking-[-0.015em] text-ink sm:order-2 sm:truncate sm:text-[16px]">{l.title}</h3>
          <span className="truncate text-[12.5px] font-medium text-ink-2 sm:order-1 sm:text-[12px]">{l.category.noun} · {l.districtName}</span>
          <p className="mt-auto text-[15px] font-semibold tracking-[-0.01em] text-accent-ink sm:order-3 sm:mt-0 sm:text-ink">
            {formatRs(price)}
            {unit && <span className="text-[13px] font-normal text-ink-2"> / {unit}</span>}
          </p>
          {label && <span className="text-[12px] text-ink-2 sm:hidden">{label}</span>}
        </div>
      </Link>
      {/* Outside the link. Phones: stacked on the row's right edge; wider: a row under the price. */}
      <CardContact
        listing={l}
        variant="icons"
        className="absolute top-1/2 right-2 -translate-y-1/2 flex-col sm:static sm:mt-2.5 sm:translate-y-0 sm:flex-row sm:px-1"
      />
    </div>
  );
}
