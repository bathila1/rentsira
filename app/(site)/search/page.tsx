import type { Metadata } from "next";
import Link from "next/link";
import Icon from "@/components/site/Icon";
import ListingCard from "@/components/site/ListingCard";
import { EmptyState } from "@/components/site/Blocks";
import { CATEGORIES, DISTRICTS, getCategory, getDistrict } from "@/lib/catalog";
import { findListings } from "@/lib/listings";

// Endless parameter combinations: keep them out of the index, but let Google
// follow through to the listings.
export const metadata: Metadata = {
  title: "Search vehicles for rent — renta.lk",
  robots: { index: false, follow: true },
  alternates: { canonical: "/search" },
};

const PAGE_SIZE = 24;
const PRICE_CAPS = [5000, 10000, 15000, 25000, 50000];

type SP = Promise<Record<string, string | string[] | undefined>>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function SearchPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const category = getCategory(one(sp.category));
  const district = getDistrict(one(sp.district));
  const q = one(sp.q).slice(0, 60);
  const withDriver = one(sp.driver) === "1";
  const max = Number(one(sp.max)) || 0;
  const page = Math.min(Math.max(parseInt(one(sp.page), 10) || 1, 1), 100);

  const { items, total } = await findListings({
    category,
    district,
    q,
    withDriver,
    maxDailyRate: PRICE_CAPS.includes(max) ? max : undefined,
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  });

  const pages = Math.max(Math.ceil(total / PAGE_SIZE), 1);
  const pageHref = (n: number) => {
    const params = new URLSearchParams();
    if (category) params.set("category", category.slug);
    if (district) params.set("district", district.slug);
    if (q) params.set("q", q);
    if (withDriver) params.set("driver", "1");
    if (PRICE_CAPS.includes(max)) params.set("max", String(max));
    if (n > 1) params.set("page", String(n));
    return `/search?${params.toString()}`;
  };

  return (
    <div className="wrap pt-8 sm:pt-12">
      <h1 className="title-1">Search</h1>

      <form action="/search" method="get" role="search" className="card mt-6 grid gap-3 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-[1.4fr_1fr_1fr_1fr_auto]">
        <label className="relative">
          <span className="sr-only">Make or model</span>
          <Icon name="search" size={18} stroke={2} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-2" />
          <input name="q" defaultValue={q} placeholder="Toyota, Premio, KDH…" maxLength={60} className="field pl-11" />
        </label>
        <label>
          <span className="sr-only">Type</span>
          <select name="category" defaultValue={category?.slug ?? ""} className="field cursor-pointer">
            <option value="">Any type</option>
            {CATEGORIES.filter((c) => c.slug !== "vehicle-rent").map((c) => (
              <option key={c.slug} value={c.slug}>{c.plural}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">District</span>
          <select name="district" defaultValue={district?.slug ?? ""} className="field cursor-pointer">
            <option value="">All districts</option>
            {DISTRICTS.map((d) => (
              <option key={d.slug} value={d.slug}>{d.name}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Maximum daily rate</span>
          <select name="max" defaultValue={PRICE_CAPS.includes(max) ? String(max) : ""} className="field cursor-pointer">
            <option value="">Any price</option>
            {PRICE_CAPS.map((p) => (
              <option key={p} value={p}>Up to Rs {p.toLocaleString("en-LK")}/day</option>
            ))}
          </select>
        </label>
        <div className="flex items-center gap-3 sm:col-span-2 lg:col-span-1">
          <label className="flex h-12 cursor-pointer items-center gap-2 rounded-2xl bg-sunken px-4 text-[15px] font-medium whitespace-nowrap">
            <input type="checkbox" name="driver" value="1" defaultChecked={withDriver} className="size-4 accent-[var(--accent)]" />
            With driver
          </label>
          <button type="submit" className="btn btn-primary flex-1 lg:flex-none">Search</button>
        </div>
      </form>

      <p className="mt-8 text-[15px] text-ink-2" aria-live="polite">
        {total === 0 ? "No matches" : `${total} ${total === 1 ? "vehicle" : "vehicles"}`}
        {district ? ` in ${district.name}` : ""}
      </p>

      <div className="mt-5">
        {items.length > 0 ? (
          <div className="grid grid-cols-1 gap-x-5 gap-y-9 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((l, i) => (
              <ListingCard key={l.id} listing={l} priority={i < 3} />
            ))}
          </div>
        ) : (
          <EmptyState title="Nothing matches yet" body="Try fewer filters — or tell us what you need and we’ll find an owner for you." />
        )}
      </div>

      {pages > 1 && (
        <nav aria-label="Pages" className="mt-12 flex items-center justify-center gap-3">
          {page > 1 && <Link href={pageHref(page - 1)} className="btn btn-quiet btn-sm">Previous</Link>}
          <span className="text-[14px] text-ink-2 tabular-nums">Page {page} of {pages}</span>
          {page < pages && <Link href={pageHref(page + 1)} className="btn btn-quiet btn-sm">Next</Link>}
        </nav>
      )}
    </div>
  );
}
