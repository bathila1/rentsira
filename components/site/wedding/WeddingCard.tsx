import Image from "next/image";
import Link from "next/link";
import { driverLabel, formatRs, type Listing } from "@/lib/listings";
import { RingsMark } from "./Art";
import CardContact from "../CardContact";
import BoostBadge from "../BoostBadge";

/** A wedding car in the collection: tall photo, gold hairline, serif title. */
export default function WeddingCard({ listing: l, priority = false }: { listing: Listing; priority?: boolean }) {
  const meta = [l.districtName, l.seats ? `${l.seats} seats` : null, l.driverMode !== "self" ? driverLabel(l.driverMode, true) : null].filter(Boolean);
  return (
    <div
      className={`group wed-lift flex flex-col overflow-hidden rounded-[26px] ${
        l.boosted ? `boost-card ${l.featured ? "boost-featured" : ""}` : "bg-surface shadow-[var(--shadow-card)]"
      }`}
    >
      <Link href={l.url} className="flex flex-col">
        <div className={`relative aspect-[4/3] overflow-hidden bg-sunken sm:aspect-[5/4] ${l.featured ? "boost-shine" : ""}`}>
          {l.images[0] ? (
            <Image
              src={l.images[0]}
              alt={`${l.title} wedding car for rent in ${l.districtName}`}
              fill
              priority={priority}
              sizes="(min-width: 1024px) 360px, (min-width: 640px) 45vw, 92vw"
              className="object-cover transition duration-700 ease-out group-hover:scale-[1.04]"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-accent">
              <RingsMark size={56} />
            </div>
          )}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-t-[26px] wed-hairline" />
          {l.boosted && <BoostBadge featured={l.featured} className="top-3 left-3" />}
          {l.images.length > 1 && (
            <span className="glass absolute right-3 bottom-3 rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-ink">{l.images.length} photos</span>
          )}
        </div>
        <div className="flex flex-col gap-1 px-5 pt-4 pb-3">
          <h3 className="font-wed text-[24px] leading-tight text-ink">{l.title}</h3>
          <p className="text-[13.5px] text-ink-2">{meta.join(" · ")}</p>
          <p className="mt-2 flex items-baseline gap-1 text-[17px] font-semibold tracking-[-0.01em] text-accent-ink">
            {l.dailyRate ? <span className="text-[12px] font-medium tracking-[0.12em] text-ink-2 uppercase">From</span> : null}
            {formatRs(l.dailyRate)}
          </p>
        </div>
      </Link>
      {/* Outside the link: call or WhatsApp the owner from the card. */}
      <CardContact listing={l} className="px-5 pb-5" />
    </div>
  );
}
