import { mainPrice } from "@/lib/serp";
import Image from "next/image";
import Link from "next/link";
import Icon from "./Icon";
import CardContact from "./CardContact";
import BoostBadge from "./BoostBadge";
import { driverLabel, formatRs, type Listing } from "@/lib/listings";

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
      : [l.districtName, l.seats ? `${l.seats} seats` : null, driverLabel(l.driverMode)].filter(Boolean);
  if (typeof l.distanceKm === "number") meta.unshift(l.distanceKm < 1 ? "Under 1 km" : `${Math.round(l.distanceKm)} km away`);
  // Items priced only per event show that price instead of "Ask owner".
  // Daily, else per event / week / month (many event items have no daily rate).
  const main = mainPrice({ ...l, wedding: false });
  const price = main?.amount ?? null;
  const unit = main?.unit ?? null;

  return (
    // One white card per ad (photo + details + buttons) so the Call/WhatsApp
    // buttons clearly belong to the ad above them. Boosted ads get a gold edge.
    <div
      className={`group flex flex-col gap-3 rounded-[24px] p-2 pb-3 ${
        l.boosted ? `boost-card ${l.featured ? "boost-featured" : ""}` : "bg-surface shadow-[var(--shadow-card)] ring-1 ring-line"
      } ${className}`}
    >
      <Link href={l.url} className="flex flex-col gap-3">
        <div className={`relative aspect-[4/3] overflow-hidden rounded-[18px] bg-sunken ${l.featured ? "boost-shine" : ""}`}>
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
          {l.boosted && <BoostBadge featured={l.featured} className="top-3 left-3" />}
          {l.images.length > 1 && (
            <span className="glass absolute right-3 bottom-3 rounded-full px-2 py-0.5 text-[11px] font-semibold text-ink">
              {l.images.length} photos
            </span>
          )}
        </div>
        <div className="flex flex-col gap-0.5 px-2">
          <h3 className="text-[17px] font-semibold tracking-[-0.015em] text-ink">{l.title}</h3>
          <p className="text-[14px] text-ink-2">{meta.join(" · ")}</p>
          <p className="mt-1 text-[17px] font-semibold tracking-[-0.01em] text-ink">
            {formatRs(price)}
            {unit && <span className="text-[14px] font-normal text-ink-2"> / {unit}</span>}
          </p>
        </div>
      </Link>
      {/* Outside the link: renters call the owner straight from the card. */}
      <CardContact listing={l} className="px-2" />
    </div>
  );
}
