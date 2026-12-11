import Link from "next/link";
import { rentLabel } from "@/lib/serp";
import {
  ALL_VEHICLES,
  CATEGORIES,
  categoriesInSection,
  cityPath,
  DISTRICTS,
  POPULAR_DISTRICTS,
  SECTIONS,
  getSection,
  type Category,
} from "@/lib/catalog";
import { countFor, type Inventory } from "@/lib/listings";

/**
 * The keyword + location block at the bottom of the hub and section pages.
 *
 * Plain, crawlable links written the way people search ("Tent rent Kandy").
 * Combinations that already have listings come first, so Google's crawl goes
 * to real pages before empty ones. Kept below the fold so the top of every
 * page stays clean.
 */
export default function SeoLinks({
  inventory,
  section,
  extra = [],
}: {
  inventory: Inventory;
  /** Limit to one section (section pages); omit for the hub. */
  section?: string;
  /** Admin-approved owner types. */
  extra?: readonly Category[];
}) {
  const sections = section ? SECTIONS.filter((s) => s.slug === section) : SECTIONS;
  const popular = DISTRICTS.filter((d) => POPULAR_DISTRICTS.includes(d.slug));
  const morePlaces = ["kurunegala", "matara", "hambantota", "badulla", "nuwara-eliya", "anuradhapura", "jaffna", "ratnapura", "kalutara", "trincomalee"]
    .map((s) => DISTRICTS.find((d) => d.slug === s))
    .filter(Boolean) as typeof DISTRICTS[number][];
  const places = [...new Map([...popular, ...morePlaces].map((d) => [d.slug, d])).values()];

  // Type × district combinations, live ones first.
  const types = sections.flatMap((s) => categoriesInSection(s.slug, extra));
  const combos = types
    .flatMap((c) => places.map((d) => ({ c, d, n: countFor(inventory, c, d) })))
    .sort((a, b) => b.n - a.n);
  const live = combos.filter((x) => x.n > 0);
  const filler = combos.filter((x) => x.n === 0);
  // Section pages list every type × popular district; the hub keeps it shorter.
  const want = section ? Math.max(types.length * popular.length, 24) : 48;
  const picks = [...live, ...interleave(filler, types.length)].slice(0, want);

  const place = section && section !== "vehicles" ? getSection(section)?.noun.toLowerCase() : "vehicles";

  return (
    <section aria-labelledby="seo-links" className="wrap mt-16 border-t border-line pt-10">
      <h2 id="seo-links" className="text-[20px] font-bold tracking-[-0.02em]">
        {section ? rentLabel(getSection(section)?.name ?? "", " across Sri Lanka") : "Rent anything, anywhere in Sri Lanka"}
      </h2>
      <p className="mt-2 max-w-3xl text-[14px] leading-relaxed text-ink-2">
        {section
          ? `Find ${rentLabel(place ?? "")} in Colombo, Kandy, Galle, Gampaha, Kurunegala and every district of Sri Lanka. Compare daily rates from local owners and contact them directly — no booking fee.`
          : "renta.lk is Sri Lanka’s rental marketplace: rent a car, van or wedding car, a tent or sleeping bag for camping, a BBQ machine, JBL speaker or projector for a party, tools and generators for a job — from local owners in every district, with no booking fees."}
      </p>

      <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        {sections.map((s) => {
          const list = categoriesInSection(s.slug, extra);
          return (
            <div key={s.slug} className="flex flex-col gap-2">
              <Link href={`/${s.slug}`} className="text-[14px] font-semibold text-ink hover:text-accent-ink">
                {rentLabel(s.name)}
              </Link>
              <ul className="flex flex-col gap-1.5">
                {list.map((c) => (
                  <li key={c.slug}>
                    <Link href={`/${c.slug}`} className="text-[13px] text-ink-2 hover:text-ink">
                      {c.noun} for rent
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <h3 className="mt-10 text-[14px] font-semibold">Popular searches</h3>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
        {picks.map(({ c, d }) => (
          <li key={`${c.slug}/${d.slug}`}>
            <Link href={cityPath(c, d)} className="text-[13px] text-ink-2 hover:text-ink">
              {c.noun} rent {d.name}
            </Link>
          </li>
        ))}
      </ul>

      {(!section || section === "vehicles") && (
        <>
          <h3 className="mt-10 text-[14px] font-semibold">Vehicle rent by district</h3>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
            {DISTRICTS.map((d) => (
              <li key={d.slug}>
                <Link href={cityPath(ALL_VEHICLES, d)} className="text-[13px] text-ink-2 hover:text-ink">
                  Rent in {d.name}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      {!section && (
        <>
          <h3 className="mt-10 text-[14px] font-semibold">Car &amp; van hire by city</h3>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
            {CATEGORIES.filter((c) => ["car-rent", "van-rent", "wedding-car-rent"].includes(c.slug)).flatMap((c) =>
              popular.map((d) => (
                <li key={`${c.slug}/${d.slug}`}>
                  <Link href={cityPath(c, d)} className="text-[13px] text-ink-2 hover:text-ink">
                    {c.noun} for rent in {d.name}
                  </Link>
                </li>
              )),
            )}
          </ul>
        </>
      )}
    </section>
  );
}

/** Spreads empty combos across types so one type doesn't fill the whole list. */
function interleave<T extends { c: Category }>(items: T[], buckets: number): T[] {
  const byType = new Map<string, T[]>();
  for (const x of items) byType.set(x.c.slug, [...(byType.get(x.c.slug) ?? []), x]);
  const lists = [...byType.values()];
  const out: T[] = [];
  for (let i = 0; out.length < items.length && i < 50; i++) {
    for (const l of lists) if (l[i]) out.push(l[i]);
  }
  return buckets ? out : items;
}
