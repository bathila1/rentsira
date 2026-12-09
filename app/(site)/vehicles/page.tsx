import type { Metadata } from "next";
import Link from "next/link";
import Icon from "@/components/site/Icon";
import ListingCard from "@/components/site/ListingCard";
import SmartSearch from "@/components/site/SmartSearch";
import SeoLinks from "@/components/site/SeoLinks";
import JsonLd from "@/components/JsonLd";
import { AdSlot, Breadcrumbs, SectionHeader } from "@/components/site/Blocks";
import { CATEGORIES, DISTRICTS, POPULAR_DISTRICTS, cityPath, ALL_VEHICLES, VEHICLES_SECTION } from "@/lib/catalog";
import { countFor, findListings, formatRs, getInventory, minRateFor } from "@/lib/listings";
import { sectionDescription, sectionTitle } from "@/lib/content";
import { ogImage } from "@/lib/og";
import { breadcrumbJsonLd } from "@/utils/seo";

// Rebuilt in the background at most hourly (changes refresh it at once).
export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const inv = await getInventory();
  const title = sectionTitle(VEHICLES_SECTION, minRateFor(inv, ALL_VEHICLES));
  const description = sectionDescription(VEHICLES_SECTION, countFor(inv, ALL_VEHICLES));
  return {
    title,
    description,
    alternates: { canonical: "/vehicles" },
    openGraph: { title, description, url: "/vehicles", images: ogImage("/og/c/vehicles", title) },
  };
}

const VEHICLE_EXAMPLES = [
  "Van for a trip to Ella",
  "Wedding car in Gampaha",
  "Toyota Premio in Colombo",
  "KDH with driver Kandy",
  "Car under 8000 a day",
];

/** The vehicle site's home — everything that was renta.lk's home before the hub. */
export default async function VehiclesHome() {
  const [{ items: latest }, inventory] = await Promise.all([
    findListings({ limit: 8 }),
    getInventory(),
  ]);

  const rail = CATEGORIES.filter((c) => c.featured);
  const wedding = CATEGORIES.find((c) => c.slug === "wedding-car-rent")!;
  const cities = DISTRICTS.filter((d) => POPULAR_DISTRICTS.includes(d.slug)).sort(
    (a, b) => POPULAR_DISTRICTS.indexOf(a.slug) - POPULAR_DISTRICTS.indexOf(b.slug),
  );
  const fromRate = minRateFor(inventory, ALL_VEHICLES);
  const trail = [
    { name: "Home", path: "/" },
    { name: "Vehicles", path: "/vehicles" },
  ];

  return (
    <>
      {/* ─── Hero ─── */}
      <section className="wrap pt-4 sm:pt-8">
        <div className="hidden sm:block">
          <Breadcrumbs trail={trail} />
        </div>
        <h1 className="title-1 sm:mt-4">
          Vehicles for rent <span className="text-ink-2">in Sri Lanka</span>
        </h1>
        <p className="mt-1 text-[14px] text-ink-2">
          {inventory.total > 0 ? `${countFor(inventory, ALL_VEHICLES)} listed · ` : ""}
          {fromRate ? `from ${formatRs(fromRate)}/day · ` : ""}Call or WhatsApp owners — 100% free
        </p>

        <div className="mt-4 max-w-3xl">
          <SmartSearch section="vehicles" examples={VEHICLE_EXAMPLES} size="md" />
        </div>
      </section>

      {/* ─── Categories ─── */}
      <section aria-label="Browse by type" className="wrap mt-5">
        <div className="rail rail-wrap">
          {rail.map((c) => (
            <Link
              key={c.slug}
              href={`/${c.slug}`}
              className="group flex w-[72px] shrink-0 flex-col items-center gap-1.5 sm:w-[96px]"
            >
              <span className="card flex size-[64px] items-center justify-center text-ink transition duration-300 group-hover:-translate-y-0.5 group-hover:text-accent sm:size-[80px]">
                <Icon name={c.icon} size={28} stroke={1.6} />
              </span>
              <span className="text-[13px] font-medium text-ink">{c.plural}</span>
            </Link>
          ))}
          <Link href="/vehicle-rent" className="group flex w-[72px] shrink-0 flex-col items-center gap-1.5 sm:w-[96px]">
            <span className="flex size-[64px] items-center justify-center rounded-[22px] bg-sunken text-ink-2 transition group-hover:text-ink sm:size-[80px]">
              <Icon name="grid" size={26} stroke={1.6} />
            </span>
            <span className="text-[13px] font-medium text-ink">All</span>
          </Link>
        </div>
      </section>

      {/* ─── Latest listings ─── */}
      {latest.length > 0 && (
        <section className="wrap mt-8">
          <SectionHeader title="Available now" href="/vehicle-rent" />
          <div className="rail mt-5 lg:mx-0 lg:grid lg:grid-cols-4 lg:gap-x-5 lg:gap-y-8 lg:overflow-visible lg:px-0 lg:[mask-image:none]">
            {latest.map((l, i) => (
              <ListingCard key={l.id} listing={l} priority={i < 2} className="w-[78vw] max-w-[300px] shrink-0 lg:w-auto lg:max-w-none" />
            ))}
          </div>
        </section>
      )}

      {/* ─── Wedding feature ─── */}
      <section className="wrap mt-14">
        <Link
          href={`/${wedding.slug}`}
          className="group relative flex min-h-[260px] flex-col justify-between overflow-hidden rounded-[32px] bg-[#0f172a] p-7 text-white sm:min-h-[320px] sm:p-12"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -bottom-32 size-[420px] rounded-full bg-accent/30 blur-3xl transition duration-700 group-hover:bg-accent/40"
          />
          <div aria-hidden="true" className="pointer-events-none absolute right-4 bottom-2 text-white/10 sm:right-12">
            <Icon name="car" size={260} stroke={0.6} />
          </div>
          <div className="relative flex max-w-md flex-col gap-3">
            <span className="text-[13px] font-semibold tracking-[0.02em] text-[#e7cf9f]">Wedding cars</span>
            <h2 className="text-[34px] leading-[1.04] font-bold tracking-[-0.04em] sm:text-[48px]">
              Arrive
              <br />
              beautifully.
            </h2>
            <p className="text-[16px] leading-relaxed text-white/65 sm:text-[17px]">
              Decorated luxury and classic cars, with a chauffeur, for your big day.
            </p>
          </div>
          <span className="relative mt-6 inline-flex h-11 items-center gap-1.5 self-start rounded-full bg-white px-5 text-[15px] font-semibold text-[#111] transition group-hover:gap-2.5">
            Explore wedding cars <Icon name="arrowRight" size={16} stroke={2.2} />
          </span>
        </Link>
      </section>

      <div className="wrap mt-14">
        <AdSlot placement="home_below_listings" />
      </div>

      {/* ─── Cities ─── */}
      <section className="wrap mt-12">
        <SectionHeader title="Popular cities" />
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {cities.map((d) => {
            const n = countFor(inventory, ALL_VEHICLES, d);
            return (
              <Link
                key={d.slug}
                href={cityPath(ALL_VEHICLES, d)}
                className="card group flex items-center justify-between gap-3 p-5 transition hover:-translate-y-0.5"
              >
                <span className="flex flex-col gap-0.5">
                  <span className="text-[17px] font-semibold tracking-[-0.015em]">{d.name}</span>
                  <span className="text-[13px] text-ink-2">
                    {n > 0 ? `${n} vehicle${n === 1 ? "" : "s"}` : "Cars, vans & more"}
                  </span>
                </span>
                <Icon name="chevronRight" size={16} stroke={2.2} className="text-ink-2 transition group-hover:translate-x-0.5 group-hover:text-accent" />
              </Link>
            );
          })}
        </div>
      </section>

      {/* ─── Owner CTA ─── */}
      <section className="wrap mt-14">
        <div className="relative overflow-hidden rounded-[32px] bg-accent px-7 py-12 text-white sm:px-12 sm:py-16">
          <div aria-hidden="true" className="pointer-events-none absolute -top-24 -right-16 size-80 rounded-full bg-white/10 blur-2xl" />
          <div className="relative flex max-w-xl flex-col gap-4">
            <h2 className="text-[32px] leading-[1.05] font-bold tracking-[-0.04em] sm:text-[44px]">
              Own a vehicle?
              <br />
              Put it to work.
            </h2>
            <p className="text-[17px] leading-relaxed text-white">
              List it free in minutes and get calls from renters near you.
              Boost it to the top when you want more.
            </p>
            <div className="mt-2 flex flex-wrap gap-3">
              <Link href="/dashboard/listings/new" className="btn bg-white text-accent-hover hover:bg-white/90">
                List your vehicle
              </Link>
              <Link href="/contact" className="btn bg-white/15 text-white hover:bg-white/25">
                Talk to us
              </Link>
            </div>
          </div>
        </div>
      </section>

      <SeoLinks inventory={inventory} section="vehicles" />
      <JsonLd data={[breadcrumbJsonLd(trail)]} />
    </>
  );
}
