import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import Gallery from "@/components/site/Gallery";
import PriceTabs from "@/components/site/PriceTabs";
import Icon, { WhatsAppIcon } from "@/components/site/Icon";
import ListingCard from "@/components/site/ListingCard";
import JsonLd from "@/components/JsonLd";
import { AdSlot, Breadcrumbs } from "@/components/site/Blocks";
import { cityPath, getSection, listingIdFromSlug } from "@/lib/catalog";
import { findItems, getItem } from "@/lib/items";
import { findCategory } from "@/lib/item-types";
import {
  driverLabel,
  findListings,
  formatRs,
  getListing,
  getOwnerContact,
  toWhatsAppNumber,
  type Listing,
} from "@/lib/listings";
import { absoluteUrl, breadcrumbJsonLd, listingJsonLd } from "@/utils/seo";
import { ogImage } from "@/lib/og";
import { adDescription, adTitle, mainPrice } from "@/lib/serp";
import { settingsData } from "@/settings";
import { WEDDING } from "@/components/site/wedding/font";
import { RingsMark } from "@/components/site/wedding/Art";
import WeddingCard from "@/components/site/wedding/WeddingCard";
import Image from "next/image";
import { getBusinessForListing } from "@/lib/business";
import Reviews from "@/components/site/reviews/Reviews";
import { getReviewsFor } from "@/lib/reviews";

export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  const [vehicles, things] = await Promise.all([findListings({ limit: 60 }), findItems({ limit: 60 })]);
  return [...vehicles.items, ...things.items].map((l) => {
    const [, category, district, listing] = l.url.split("/");
    return { category, district, listing };
  });
}

type Params = { params: Promise<{ category: string; district: string; listing: string }> };

async function load(params: Params["params"]) {
  const p = await params;
  const id = listingIdFromSlug(p.listing);
  if (!id) return { p, listing: null };
  // The URL's category says which table to look in first; if the ad moved
  // between kinds, the other table still finds it and we redirect.
  const category = await findCategory(p.category);
  const listing =
    category?.kind === "item"
      ? ((await getItem(id)) ?? (await getListing(id)))
      : ((await getListing(id)) ?? (await getItem(id)));
  return { p, listing };
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { listing: l } = await load(params);
  if (!l) return { title: "Listing not found", robots: { index: false } };

  // Google result: short title + fact line (price and place first). See lib/serp.ts.
  const wedding = l.category.slug === "wedding-car-rent";
  const main = mainPrice({ ...l, wedding });
  const title = adTitle({ title: l.title, district: l.districtName, price: main?.amount ?? null, unit: main?.unit, wedding });
  const description = adDescription({
    kind: l.kind,
    wedding,
    price: main?.amount ?? null,
    unit: main?.unit,
    town: l.town,
    district: l.districtName,
    driver: l.kind === "vehicle" ? driverLabel(l.driverMode, wedding) : null,
    seats: l.seats,
    fuel: l.fuel,
    noun: l.category.noun,
    delivery: l.delivery,
  });
  // Generated 1200×630 JPEG of the ad's own photo + title + price: WhatsApp
  // and Facebook won't preview the raw WebP photos reliably.
  const images = ogImage(`/og/l/${l.id}`, `${l.title} for rent in ${l.districtName}`);

  return {
    title,
    description,
    alternates: { canonical: l.url },
    openGraph: { title, description, url: l.url, type: "website", images },
    twitter: { card: "summary_large_image", title, description, images: images.map((i) => i.url) },
  };
}

export default async function ListingRoute({ params }: Params) {
  const { p, listing: l } = await load(params);
  if (!l) notFound();

  // Titles and districts can change; the id in the slug is what counts.
  if (`/${p.category}/${p.district}/${p.listing}` !== l.url) permanentRedirect(l.url);

  const isItem = l.kind === "item";
  // Wedding cars keep the gold "Wedding Collection" look from their landing page.
  const wedding = l.category.slug === "wedding-car-rent";
  // Bottom bar shows the main price (daily, else per event / week / month).
  const barPrice = mainPrice({ ...l, wedding });
  const find = isItem ? findItems : findListings;
  const [owner, similar, business, reviews] = await Promise.all([
    getOwnerContact(l),
    l.district ? find({ category: l.category, district: l.district, limit: 5 }) : find({ category: l.category, limit: 5 }),
    getBusinessForListing(l).catch(() => null),
    getReviewsFor(l.kind, l.id),
  ]);
  const section = getSection(l.category.section);
  const more = similar.items.filter((x) => x.id !== l.id).slice(0, 4);

  const wa = toWhatsAppNumber(owner.whatsapp);
  const waText = encodeURIComponent(
    `Hi! I saw your ${l.title} on renta.lk (${absoluteUrl(l.url)}). Is it available?`,
  );
  const rates = [
    l.dailyRate && (wedding ? { label: "Package", unit: "package", value: l.dailyRate } : { label: "Day", unit: "day", value: l.dailyRate }),
    l.weeklyRate && { label: "Week", unit: "week", value: l.weeklyRate },
    l.monthlyRate && { label: "Month", unit: "month", value: l.monthlyRate },
    l.eventRate && { label: "Event", unit: "event", value: l.eventRate },
  ].filter(Boolean) as { label: string; unit: string; value: number }[];

  const trail = [
    { name: "Home", path: "/" },
    ...(section ? [{ name: section.name, path: `/${section.slug}` }] : []),
    { name: `${l.category.plural} for rent`, path: `/${l.category.slug}` },
    ...(l.district ? [{ name: l.district.name, path: cityPath(l.category, l.district) }] : []),
    { name: l.title, path: l.url },
  ];

  return (
    <div className={wedding ? `${WEDDING} bg-canvas pb-10` : undefined}>
      <div className="wrap pt-4 pb-28 sm:pt-8 md:pb-0">
        <div className="hidden sm:block">
          <Breadcrumbs trail={trail} />
        </div>

        <div className="mt-0 grid gap-8 sm:mt-6 lg:grid-cols-[1.25fr_1fr] lg:gap-12">
          <Gallery images={l.images} alt={`${l.title} for rent in ${l.districtName}`} fallbackIcon={l.category.icon} />

          {/* ─── Summary ─── */}
          <div className="flex flex-col gap-6 lg:sticky lg:top-20 lg:self-start">
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap gap-2">
                {wedding ? (
                  <Link href="/wedding-car-rent" className="chip h-7 bg-ink px-3 text-[11px] font-semibold tracking-[0.14em] text-[#f4e6bf] uppercase ring-ink">
                    <RingsMark size={14} /> Wedding Collection
                  </Link>
                ) : (
                  <span className="chip h-7 px-3 text-[12px]">{l.category.noun}</span>
                )}
                <span className="chip h-7 px-3 text-[12px]">
                  <Icon name="pin" size={12} stroke={2.2} /> {l.districtName}
                </span>
                {l.boosted && (
                  <span className="chip h-7 bg-accent-soft px-3 text-[12px] text-accent-ink ring-0">
                    <Icon name="sparkle" size={12} stroke={2.2} /> {l.featured ? "Featured" : "Boosted"}
                  </span>
                )}
              </div>
              <h1 className={wedding ? "font-wed text-[40px] leading-[1.02] tracking-[-0.015em] sm:text-[52px]" : "text-[30px] leading-[1.08] font-bold tracking-[-0.035em] sm:text-[38px]"}>
                {l.title}
                <span className="sr-only"> for rent in {l.districtName}</span>
              </h1>
              <p className="text-[15px] text-ink-2">
                {isItem
                  ? [l.delivery ? "Delivery available" : "Pick up from owner", l.town, l.districtName].filter(Boolean).join(" · ")
                  : `${l.driverMode === "driver" && !wedding ? "Available with a driver" : driverLabel(l.driverMode, wedding)} · ${l.districtName}`}
              </p>
            </div>

            <PriceTabs rates={rates} />

            {/* Owner + contact */}
            <div className="card flex flex-col gap-4 p-5">
              {business ? (
                <Link href={`/b/${business.slug}`} className="group flex items-center gap-3">
                  <span className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-ink text-[18px] font-semibold text-canvas">
                    {business.logo ? <Image src={business.logo} alt="" fill sizes="48px" className="object-cover" /> : business.name.charAt(0).toUpperCase()}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-[16px] font-semibold">{business.name}</span>
                    <span className="flex items-center gap-1 text-[13px] text-ink-2">
                      {business.verified && <Icon name="check" size={14} stroke={2.6} className="text-[#1d5fd1]" />}
                      {business.verified ? "Verified business · " : ""}See all their ads
                    </span>
                  </span>
                  <Icon name="chevronRight" size={18} stroke={2.2} className="shrink-0 text-ink-2 transition group-hover:translate-x-0.5" />
                </Link>
              ) : (
              <div className="flex items-center gap-3">
                <span className="flex size-12 items-center justify-center rounded-full bg-ink text-[18px] font-semibold text-canvas">
                  {owner.name.charAt(0).toUpperCase()}
                </span>
                <div className="flex min-w-0 flex-col">
                  <span className="truncate text-[16px] font-semibold">{owner.name}</span>
                  <span className="flex items-center gap-1 text-[13px] text-ink-2">
                    {owner.verified ? (
                      <>
                        <Icon name="check" size={14} stroke={2.6} className="text-[#1faa53]" /> Phone verified
                      </>
                    ) : (
                      isItem ? "Owner" : "Vehicle owner"
                    )}
                  </span>
                </div>
              </div>
              )}
              {owner.phone ? (
                <div className="hidden grid-cols-2 gap-2 md:grid">
                  <a href={`tel:${owner.phone}`} className="btn btn-primary">
                    <Icon name="phone" size={18} stroke={2} /> Call
                  </a>
                  {wa ? (
                    <a href={`https://wa.me/${wa}?text=${waText}`} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
                      <WhatsAppIcon size={18} /> WhatsApp
                    </a>
                  ) : isItem ? null : (
                    <Link href={`/request?listing=${l.id}`} className="btn btn-quiet">Request</Link>
                  )}
                </div>
              ) : (
                <Link href={isItem ? "/contact" : `/request?listing=${l.id}`} className="btn btn-primary">
                  {isItem ? "Contact us about this ad" : "Request this vehicle"}
                </Link>
              )}
              {owner.phone && !isItem && (
                <Link href={`/request?listing=${l.id}`} className="btn btn-quiet w-full">
                  <Icon name="calendar" size={18} stroke={2} /> Send a booking request
                </Link>
              )}
              <p className="text-[12px] leading-relaxed text-ink-2">
                You deal with the owner directly. Never pay before seeing the {isItem ? "item" : "vehicle"}.
              </p>
            </div>
          </div>
        </div>

        {/* ─── Details ─── */}
        <div className="mt-12 grid gap-10 lg:grid-cols-[1.25fr_1fr] lg:gap-12">
          <div className="flex flex-col gap-10">
            {isItem ? <ItemSpecs l={l} /> : <Specs l={l} />}

            {l.description && (
              <section className="flex flex-col gap-3">
                <h2 className="title-2">About this {l.category.noun.toLowerCase()}</h2>
                <p className="text-[16px] leading-relaxed whitespace-pre-line text-ink-2">{l.description}</p>
              </section>
            )}

            {l.lat && l.lng && (
              <section className="flex flex-col gap-3">
                <h2 className="title-2">Location</h2>
                <div className="overflow-hidden rounded-[24px] bg-sunken">
                  <iframe
                    title={`Approximate location of the ${l.title}`}
                    src={`https://maps.google.com/maps?q=${l.lat.toFixed(3)},${l.lng.toFixed(3)}&z=14&output=embed`}
                    className="block h-64 w-full border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
                <p className="text-[13px] text-ink-2">Approximate area. The owner shares the exact pickup point.</p>
              </section>
            )}
          </div>

          <aside className="flex flex-col gap-6">
            <section className="card flex flex-col gap-4 p-6">
              <h2 className="text-[17px] font-semibold">Good to know</h2>
              <ul className="flex flex-col gap-3.5">
                {(wedding
                  ? [
                      { icon: "sparkle", t: "Agree the decorations — ribbons, flowers and colours — and share a photo of your theme." },
                      { icon: "calendar", t: "Confirm the date, hours, route and extra-hour rate in writing on WhatsApp." },
                      { icon: "info", t: "Any advance is paid to the owner directly. Ask for a receipt." },
                    ]
                  : isItem
                  ? [
                      { icon: "shield", t: "Check the item works before you take it, and take photos." },
                      { icon: "info", t: "Any deposit is agreed with and paid to the owner." },
                      { icon: "chat", t: "Confirm dates, delivery charge and return time on WhatsApp." },
                    ]
                  : [
                      { icon: "shield", t: "Bring your NIC or passport and driving licence to pickup." },
                      { icon: "info", t: "Any deposit is agreed with and paid to the owner." },
                      { icon: "chat", t: "Confirm dates, mileage limits and extra-km rates before you go." },
                    ]
                ).map((x) => (
                  <li key={x.t} className="flex gap-3 text-[15px] leading-snug text-ink-2">
                    <Icon name={x.icon} size={20} className="mt-px shrink-0 text-accent" />
                    {x.t}
                  </li>
                ))}
              </ul>
            </section>

            <div className="flex flex-wrap gap-2">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`${l.title} for rent in ${l.districtName} — ${absoluteUrl(l.url)}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-quiet btn-sm"
              >
                <Icon name="share" size={16} stroke={2} /> Share
              </a>
              <a
                href={`mailto:${settingsData.supportMail}?subject=${encodeURIComponent(`Report listing ${l.id}`)}`}
                className="btn btn-quiet btn-sm text-ink-2"
              >
                <Icon name="flag" size={16} stroke={2} /> Report
              </a>
            </div>

            <AdSlot placement="listing_bottom" />
          </aside>
        </div>

        <Reviews kind={l.kind} id={l.id} title={l.title} initial={reviews.reviews} />

        {more.length > 0 && (
          <section className="mt-16">
            <h2 className={wedding ? "wed-title" : "title-2"}>
              More {l.category.plural.toLowerCase()} in {l.districtName}
            </h2>
            <div className="mt-5 grid grid-cols-1 gap-x-5 gap-y-9 min-[480px]:grid-cols-2 lg:grid-cols-4">
              {more.map((x) => (wedding ? <WeddingCard key={x.id} listing={x} /> : <ListingCard key={x.id} listing={x} />))}
            </div>
          </section>
        )}
      </div>

      {/* ─── Mobile contact bar ─── */}
      <div className="glass fixed inset-x-0 bottom-0 z-40 border-t border-line pb-[env(safe-area-inset-bottom)] md:hidden">
        <div className="flex items-center gap-3 px-4 py-3">
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="text-[17px] font-bold tracking-[-0.02em] tabular-nums">{formatRs(barPrice?.amount)}</span>
            <span className="text-[12px] text-ink-2">{barPrice ? (barPrice.unit === "package" ? "wedding package" : `per ${barPrice.unit}`) : l.title}</span>
          </div>
          {owner.phone ? (
            <>
              <a href={`tel:${owner.phone}`} aria-label={`Call ${owner.name}`} className="btn btn-quiet size-12 px-0">
                <Icon name="phone" size={20} stroke={2} />
              </a>
              {wa ? (
                <a href={`https://wa.me/${wa}?text=${waText}`} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp px-5">
                  <WhatsAppIcon size={18} /> WhatsApp
                </a>
              ) : (
                <a href={`tel:${owner.phone}`} className="btn btn-primary px-6">Call owner</a>
              )}
            </>
          ) : (
            <Link href={isItem ? "/contact" : `/request?listing=${l.id}`} className="btn btn-primary">{isItem ? "Contact" : "Request"}</Link>
          )}
        </div>
      </div>

      <JsonLd data={[listingJsonLd(l, reviews), breadcrumbJsonLd(trail)]} />
    </div>
  );
}

function Specs({ l }: { l: Listing }) {
  const specs = [
    l.seats && { icon: "seat", label: "Seats", value: String(l.seats) },
    l.fuel && { icon: "fuel", label: "Fuel", value: l.fuel },
    { icon: "steering", label: "Driver", value: l.driverMode === "driver" && l.category.slug === "wedding-car-rent" ? "Chauffeur" : driverLabel(l.driverMode, l.category.slug === "wedding-car-rent") },
    l.year && { icon: "calendar", label: "Year", value: String(l.year) },
  ].filter(Boolean) as { icon: string; label: string; value: string }[];

  return (
    <section aria-label="Specifications" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {specs.map((s) => (
        <div key={s.label} className="card flex flex-col gap-2 p-4">
          <Icon name={s.icon} size={22} className="text-accent" />
          <span className="text-[12px] font-medium text-ink-2">{s.label}</span>
          <span className="text-[16px] font-semibold tracking-[-0.01em]">{s.value}</span>
        </div>
      ))}
    </section>
  );
}

function ItemSpecs({ l }: { l: Listing }) {
  const specs = [
    { icon: l.category.icon, label: "Item", value: l.category.noun },
    l.quantity && l.quantity > 1 && { icon: "grid", label: "Available", value: `${l.quantity} units` },
    { icon: "truck", label: "Delivery", value: l.delivery ? "Available" : "Pick up" },
    { icon: "pin", label: "Area", value: l.town || l.districtName },
  ].filter(Boolean) as { icon: string; label: string; value: string }[];

  return (
    <section aria-label="Details" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {specs.map((s) => (
        <div key={s.label} className="card flex flex-col gap-2 p-4">
          <Icon name={s.icon} size={22} className="text-accent" />
          <span className="text-[12px] font-medium text-ink-2">{s.label}</span>
          <span className="text-[16px] font-semibold tracking-[-0.01em]">{s.value}</span>
        </div>
      ))}
    </section>
  );
}
