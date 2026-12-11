import type { Metadata } from "next";
import { rentLabel } from "@/lib/serp";
import Link from "next/link";
import Icon from "@/components/site/Icon";
import ListingCard from "@/components/site/ListingCard";
import SmartSearch from "@/components/site/SmartSearch";
import { EmptyState } from "@/components/site/Blocks";
import Pagination from "@/components/site/Pagination";
import { cityPath, distanceKm, getDistrict, getSection, nearestDistrict, parseNear, SECTIONS } from "@/lib/catalog";
import { findListings, type Listing } from "@/lib/listings";
import { findItems } from "@/lib/items";
import { findCategory } from "@/lib/item-types";
import { understand } from "@/lib/search";

// Endless parameter combinations: keep them out of the index, but let Google
// follow through to the listings.
export const metadata: Metadata = {
  title: "Search rentals in Sri Lanka — renta.lk",
  robots: { index: false, follow: true },
  alternates: { canonical: "/search" },
};

const PAGE_SIZE = 24;

type SP = Promise<Record<string, string | string[] | undefined>>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function SearchPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const rawQ = one(sp.q).slice(0, 160);
  const page = Math.min(Math.max(parseInt(one(sp.page), 10) || 1, 1), 100);
  const withDriver = one(sp.driver) === "1";
  const maxParam = Math.min(Math.max(parseInt(one(sp.max), 10) || 0, 0), 10_000_000);

  const near = parseNear(one(sp.near));
  let category = await findCategory(one(sp.category));
  let section = category ? getSection(category.section) : getSection(one(sp.section));
  let district = getDistrict(one(sp.district));
  let q = rawQ;
  let max = maxParam;

  // Plain words with no structure (the no-JavaScript path of the search box):
  // run them through the same parser, rules only.
  if (rawQ && !category) {
    const intent = await understand({ query: rawQ, district: district?.slug, section: section?.slug }, { ai: false });
    category = intent.category;
    section = intent.section ?? section;
    district = intent.district ?? district;
    q = intent.q;
    max = intent.maxDailyRate ?? max;
  }

  const query = { district, q, maxDailyRate: max || undefined, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE };
  let items: Listing[] = [];
  let total = 0;
  let mixedPages: number | null = null;

  if (near) {
    // "Near me": the 60 closest ads in scope, by the ad's own pin when it has
    // one, otherwise its district's capital.
    const wide = { q, maxDailyRate: max || undefined, limit: 60 };
    const wantVehicles = category ? category.kind === "vehicle" : !section || section.slug === "vehicles";
    const wantItems = category ? category.kind === "item" : !section || section.slug !== "vehicles";
    const [v, i] = await Promise.all([
      wantVehicles ? findListings({ ...wide, category: category?.kind === "vehicle" ? category : null, withDriver }) : { items: [] as Listing[], total: 0 },
      wantItems ? findItems({ ...wide, category: category?.kind === "item" ? category : null, section: !category && section && section.slug !== "vehicles" ? section.slug : null }) : { items: [] as Listing[], total: 0 },
    ]);
    items = [...v.items, ...i.items]
      .map((l) => {
        const lat = l.lat ?? l.district?.lat;
        const lng = l.lng ?? l.district?.lng;
        return { ...l, distanceKm: lat != null && lng != null ? distanceKm(near.lat, near.lng, lat, lng) : 9999 };
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);
    total = items.length;
    district = null;
  } else if (category) {
    ({ items, total } = category.kind === "item"
      ? await findItems({ ...query, category })
      : await findListings({ ...query, category, withDriver }));
  } else if (section?.slug === "vehicles") {
    ({ items, total } = await findListings({ ...query, withDriver }));
  } else if (section) {
    ({ items, total } = await findItems({ ...query, section: section.slug }));
  } else {
    // Everything: half a page from each table, so every page is exactly one
    // page of results (both queries are paged in the database).
    const half = PAGE_SIZE / 2;
    const both = { ...query, limit: half, offset: (page - 1) * half };
    const [v, i] = await Promise.all([findListings({ ...both, withDriver }), findItems(both)]);
    items = [...v.items, ...i.items].sort((a, b) => (a.boosted === b.boosted ? b.createdAt.localeCompare(a.createdAt) : a.boosted ? -1 : 1));
    total = v.total + i.total;
    mixedPages = Math.max(Math.ceil(v.total / half), Math.ceil(i.total / half), 1);
  }

  const pages = near ? 1 : (mixedPages ?? Math.max(Math.ceil(total / PAGE_SIZE), 1));
  const pageHref = (n: number) => {
    const params = new URLSearchParams();
    if (category) params.set("category", category.slug);
    else if (section) params.set("section", section.slug);
    if (district) params.set("district", district.slug);
    if (q) params.set("q", q);
    if (withDriver) params.set("driver", "1");
    if (max) params.set("max", String(max));
    if (near) params.set("near", `${near.lat},${near.lng}`);
    if (n > 1) params.set("page", String(n));
    return `/search?${params.toString()}`;
  };
  const scopeHref = (s: string | null) => {
    const params = new URLSearchParams();
    if (s) params.set("section", s);
    if (district) params.set("district", district.slug);
    if (near) params.set("near", `${near.lat},${near.lng}`);
    if (q) params.set("q", q);
    return `/search?${params.toString()}`;
  };
  const nearArea = near ? nearestDistrict(near.lat, near.lng) : null;

  const what = category?.plural.toLowerCase() ?? (section && section.slug !== "vehicles" ? section.noun.toLowerCase() : section ? "vehicles" : "rentals");

  return (
    <div className="wrap pt-5 sm:pt-10">
      <h1 className="title-1">
        {category ? `${category.plural} for rent` : section ? rentLabel(section.name) : "Search"}
        {district ? ` in ${district.name}` : ""}
        {near ? " near you" : ""}
      </h1>
      {nearArea && <p className="mt-1 text-[14px] text-ink-2">Closest first · around {nearArea.name}</p>}

      <div className="mt-4 max-w-3xl">
        <SmartSearch key={`${rawQ}|${category?.slug ?? section?.slug ?? ""}|${district?.slug ?? ""}`} section={section?.slug ?? ""} district={district?.slug ?? ""} query={rawQ || category?.plural || ""} size="md" />
      </div>

      {/* Minimal filters: scope chips, plus the driver toggle for vehicles. */}
      <nav aria-label="Filter by section" className="rail rail-wrap mt-4">
        <Link replace scroll={false} href={scopeHref(null)} className={`chip ${!section ? "chip-active" : ""}`}>All</Link>
        {SECTIONS.map((s) => (
          <Link replace scroll={false} key={s.slug} href={scopeHref(s.slug)} className={`chip ${section?.slug === s.slug && !category ? "chip-active" : ""}`}>
            <Icon name={s.icon} size={15} /> {s.name}
          </Link>
        ))}
      </nav>

      <div className="mt-4 flex flex-wrap items-center gap-3 text-[14px] text-ink-2" aria-live="polite">
        <span>
          {total === 0 ? "No matches" : `${total} ${what}`}
          {q ? ` matching “${q}”` : ""}
          {max ? ` under Rs ${max.toLocaleString("en-LK")}/day` : ""}
        </span>
        {category && district && (
          <Link href={cityPath(category, district)} className="text-accent-ink hover:underline">
            See the {category.noun.toLowerCase()} page for {district.name}
          </Link>
        )}
        {(!section || section.slug === "vehicles") && (
          <Link
            replace
            scroll={false}
            href={(() => {
              const p = new URL(pageHref(1), "http://x").searchParams;
              if (withDriver) p.delete("driver");
              else p.set("driver", "1");
              return `/search?${p.toString()}`;
            })()}
            className={`chip h-8 text-[13px] ${withDriver ? "chip-active" : ""}`}
          >
            <Icon name="steering" size={14} stroke={2} /> With driver
          </Link>
        )}
      </div>

      <div className="mt-5">
        {items.length > 0 ? (
          <div className="grid grid-cols-1 gap-x-5 gap-y-9 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((l, i) => (
              <ListingCard key={`${l.kind}-${l.id}`} listing={l} priority={i < 3} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="Nothing matches yet"
            body="Try fewer words or another district. Own one? Post a free ad and be the first renters find."
            actions={
              <>
                <Link href={category?.kind === "item" ? `/dashboard/items/new?section=${category.section}&type=${category.slug}` : "/get-started"} className="btn btn-primary">
                  Post a free ad
                </Link>
                <Link href="/" className="btn btn-quiet">Browse categories</Link>
              </>
            }
          />
        )}
      </div>

      <Pagination page={Math.min(page, pages)} pages={pages} href={pageHref} />
    </div>
  );
}
