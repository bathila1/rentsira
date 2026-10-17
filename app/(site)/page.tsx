import Link from "next/link";
import Icon from "@/components/site/Icon";
import ListingCard from "@/components/site/ListingCard";
import SearchPanel from "@/components/site/SearchPanel";
import { AdSlot, SectionHeader } from "@/components/site/Blocks";
import { CATEGORIES, DISTRICTS, POPULAR_DISTRICTS, cityPath, ALL_VEHICLES } from "@/lib/catalog";
import { countFor, findListings, formatRs, getInventory, minRateFor } from "@/lib/listings";

// Rebuilt in the background at most every 10 minutes.
export const revalidate = 600;

export default async function HomePage() {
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

  return (
    <>
      {/* ─── Hero ─── */}
      <section className="wrap pt-10 sm:pt-16 lg:pt-20">
        <div className="flex max-w-3xl flex-col gap-4">
          <p className="eyebrow">Sri Lanka’s rental marketplace</p>
          <h1 className="display">
            Rent the ride.
            <br />
            <span className="text-ink-2">Skip the hassle.</span>
          </h1>
          <p className="lede max-w-xl">
            Cars, vans and wedding cars from owners across Sri Lanka. Call or
            WhatsApp them directly — no booking fees, ever.
          </p>
        </div>

        <div className="mt-8 sm:mt-10">
          <SearchPanel />
        </div>

        {(inventory.total > 0 || fromRate) && (
          <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px] text-ink-2">
            <span className="flex items-center gap-1.5">
              <Icon name="shield" size={16} className="text-accent" /> Deal directly with owners
            </span>
            {fromRate && (
              <span className="flex items-center gap-1.5">
                <Icon name="sparkle" size={16} className="text-accent" /> From {formatRs(fromRate)} a day
              </span>
            )}
          </p>
        )}
      </section>

      {/* ─── Categories ─── */}
      <section aria-label="Browse by type" className="wrap mt-12">
        <div className="rail">
          {rail.map((c) => (
            <Link
              key={c.slug}
              href={`/${c.slug}`}
              className="group flex w-[88px] shrink-0 flex-col items-center gap-2 sm:w-[104px]"
            >
              <span className="card flex size-[76px] items-center justify-center text-ink transition duration-300 group-hover:-translate-y-0.5 group-hover:text-accent sm:size-[88px]">
                <Icon name={c.icon} size={30} stroke={1.6} />
              </span>
              <span className="text-[13px] font-medium text-ink">{c.plural}</span>
            </Link>
          ))}
          <Link href="/vehicle-rent" className="group flex w-[88px] shrink-0 flex-col items-center gap-2 sm:w-[104px]">
            <span className="flex size-[76px] items-center justify-center rounded-[24px] bg-sunken text-ink-2 transition group-hover:text-ink sm:size-[88px]">
              <Icon name="grid" size={26} stroke={1.6} />
            </span>
            <span className="text-[13px] font-medium text-ink">All</span>
          </Link>
        </div>
      </section>

      {/* ─── Wedding feature ─── */}
      <section className="wrap mt-10">
        <Link
          href={`/${wedding.slug}`}
          className="group relative flex min-h-[260px] flex-col justify-between overflow-hidden rounded-[32px] bg-[#111] p-7 text-white sm:min-h-[320px] sm:p-12"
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

      {/* ─── Latest listings ─── */}
      {latest.length > 0 && (
        <section className="wrap mt-16">
          <SectionHeader title="Available now" href="/vehicle-rent" />
          <div className="rail mt-5 lg:mx-0 lg:grid lg:grid-cols-4 lg:gap-x-5 lg:gap-y-8 lg:overflow-visible lg:px-0">
            {latest.map((l, i) => (
              <ListingCard key={l.id} listing={l} priority={i < 2} className="w-[78vw] max-w-[300px] shrink-0 lg:w-auto lg:max-w-none" />
            ))}
          </div>
        </section>
      )}

      <div className="wrap mt-14">
        <AdSlot placement="home_below_listings" />
      </div>

      {/* ─── Cities ─── */}
      <section className="wrap mt-16">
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

      {/* ─── How it works ─── */}
      <section className="wrap mt-20">
        <div className="flex max-w-2xl flex-col gap-3">
          <p className="eyebrow">How it works</p>
          <h2 className="title-1">Three steps. No middleman.</h2>
        </div>
        <ol className="mt-8 grid gap-4 sm:grid-cols-3">
          {[
            { icon: "search", t: "Find your vehicle", b: "Browse by type and city. Every listing shows the daily rate up front." },
            { icon: "chat", t: "Talk to the owner", b: "Call or WhatsApp the owner directly to check dates and agree the price." },
            { icon: "key", t: "Pick up and go", b: "Show your licence and ID at pickup, and pay the owner. That’s it." },
          ].map((s, i) => (
            <li key={s.t} className="card flex flex-col gap-3 p-6">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-accent-soft text-accent-ink">
                <Icon name={s.icon} size={22} stroke={2} />
              </span>
              <h3 className="text-[18px] font-semibold tracking-[-0.015em]">
                <span className="text-ink-2">{i + 1}. </span>
                {s.t}
              </h3>
              <p className="text-[15px] leading-relaxed text-ink-2">{s.b}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ─── Owner CTA ─── */}
      <section className="wrap mt-20">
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
              <Link href="/get-started" className="btn bg-white text-accent-hover hover:bg-white/90">
                List your vehicle
              </Link>
              <Link href="/contact" className="btn bg-white/15 text-white hover:bg-white/25">
                Talk to us
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
