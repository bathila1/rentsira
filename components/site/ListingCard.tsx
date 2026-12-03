import Image from "next/image";
import Link from "next/link";
import Icon from "./Icon";
import { formatRs, type Listing } from "@/lib/listings";

export default function ListingCard({
  listing,
  priority = false,
  className = "",
}: {
  listing: Listing;
  priority?: boolean;
  className?: string;
}) {
  const l = listing;
  const meta =
    l.kind === "item"
      ? [l.town || l.districtName, l.delivery ? "Delivers" : null].filter(Boolean)
      : [l.districtName, l.seats ? `${l.seats} seats` : null, l.withDriver ? "With driver" : "Self-drive"].filter(Boolean);
  if (typeof l.distanceKm === "number") meta.unshift(l.distanceKm < 1 ? "Under 1 km" : `${Math.round(l.distanceKm)} km away`);
  // Items priced only per event show that price instead of "Ask owner".
  const price = l.dailyRate ?? l.eventRate ?? null;
  const unit = l.dailyRate ? "day" : l.eventRate ? "event" : null;

  return (
    <Link href={l.url} className={`group flex flex-col gap-3 ${className}`}>
      <div className="relative aspect-[4/3] overflow-hidden rounded-[22px] bg-sunken">
        {l.images[0] ? (
          <Image
            src={l.images[0]}
            alt={`${l.title} for rent in ${l.districtName}`}
            fill
            priority={priority}
            sizes="(min-width: 1024px) 280px, (min-width: 640px) 45vw, 80vw"
            className="object-cover transition duration-500 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-ink-2/50">
            <Icon name={l.category.icon} size={56} stroke={1.2} />
          </div>
        )}
        {l.boosted && (
          <span className="glass absolute top-3 left-3 inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[12px] font-semibold text-ink">
            <Icon name="sparkle" size={13} stroke={2} className="text-accent" />
            {l.featured ? "Featured" : "Boosted"}
          </span>
        )}
        {l.images.length > 1 && (
          <span className="glass absolute right-3 bottom-3 rounded-full px-2 py-0.5 text-[11px] font-semibold text-ink">
            {l.images.length} photos
          </span>
        )}
      </div>
      <div className="flex flex-col gap-0.5 px-1">
        <h3 className="text-[17px] font-semibold tracking-[-0.015em] text-ink">{l.title}</h3>
        <p className="text-[14px] text-ink-2">{meta.join(" · ")}</p>
        <p className="mt-1 text-[17px] font-semibold tracking-[-0.01em] text-ink">
          {formatRs(price)}
          {unit && <span className="text-[14px] font-normal text-ink-2"> / {unit}</span>}
        </p>
      </div>
    </Link>
  );
}
