import Link from "next/link";
import Icon from "./Icon";
import ListingCard from "./ListingCard";
import JsonLd from "@/components/JsonLd";
import { AdSlot, Breadcrumbs, EmptyState, Faq } from "./Blocks";
import { CATEGORIES, cityPath, type Category, type District } from "@/lib/catalog";
import {
  countFor,
  districtsWithListings,
  findListings,
  formatRs,
  getInventory,
  minRateFor,
} from "@/lib/listings";
import { buildFaqs, pageIntro } from "@/lib/content";
import { breadcrumbJsonLd, faqJsonLd, itemListJsonLd } from "@/utils/seo";

/** One template for /[category] and /[category]/[district]. */
export default async function CatalogPage({
  category,
  district,
}: {
  category: Category;
  district: District | null;
}) {
  const [{ items, total }, inventory] = await Promise.all([
    findListings({ category, district, limit: 36 }),
    getInventory(),
  ]);

  const wedding = category.slug === "wedding-car-rent";
  const minRate = minRateFor(inventory, category, district);
  const place = district?.name ?? "Sri Lanka";
  const faqs = buildFaqs(category, district, minRate);
  const cities = districtsWithListings(inventory, category).filter((d) => d.slug !== district?.slug);
  const siblings = CATEGORIES.filter(
    (c) => c.slug !== category.slug && countFor(inventory, c, district) > 0,
  );

  const trail = [
    { name: "Home", path: "/" },
    { name: `${category.plural} for rent`, path: `/${category.slug}` },
    ...(district ? [{ name: district.name, path: cityPath(category, district) }] : []),
  ];

  return (
    <div className={wedding ? "bg-ivory" : undefined}>
      {/* ─── Header ─── */}
      <section className="wrap pt-6 sm:pt-10">
        <Breadcrumbs trail={trail} />
        <div className="mt-6 flex max-w-3xl flex-col gap-4">
          <p className={wedding ? "text-[13px] font-semibold text-gold" : "eyebrow"}>
            {total > 0
              ? `${total} listed${minRate ? ` · from ${formatRs(minRate)}/day` : ""}`
              : `${category.plural} · ${place}`}
          </p>
          <h1 className="title-1">
            {category.noun} for Rent in {place}
          </h1>
          <p className="lede">{pageIntro(category, district)}</p>
        </div>

        {/* District chips: the crawl path between city pages */}
        {(cities.length > 0 || district) && (
          <div className="rail mt-7" role="list" aria-label="Choose a district">
            <Link role="listitem" href={`/${category.slug}`} className={`chip ${district ? "" : "chip-active"}`}>
              All districts
            </Link>
            {district && (
              <span role="listitem" className="chip chip-active">
                <Icon name="pin" size={14} stroke={2} /> {district.name}
              </span>
            )}
            {cities.map((d) => (
              <Link role="listitem" key={d.slug} href={cityPath(category, d)} className="chip">
                {d.name}
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* ─── Listings ─── */}
      <section className="wrap mt-8" aria-label={`${category.plural} for rent in ${place}`}>
        {items.length > 0 ? (
          <div className="grid grid-cols-1 gap-x-5 gap-y-9 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((l, i) => (
              <ListingCard key={l.id} listing={l} priority={i < 3} />
            ))}
          </div>
        ) : (
          <EmptyState
            title={`No ${category.plural.toLowerCase()} in ${place} yet`}
            body="Tell us what you need and when — we’ll match you with an owner. Or, if you own one, list it free and be the first here."
          />
        )}
        {total > items.length && (
          <div className="mt-10 flex justify-center">
            <Link
              href={`/search?category=${category.slug}${district ? `&district=${district.slug}` : ""}&page=2`}
              className="btn btn-quiet"
            >
              Show more
            </Link>
          </div>
        )}
      </section>

      <div className="wrap mt-14">
        <AdSlot placement={district ? "city_inline" : "portal_top"} tone={wedding ? "wedding" : "default"} />
      </div>

      {/* ─── Copy + FAQ: what the page ranks on ─── */}
      <section className="wrap mt-16 grid gap-10 lg:grid-cols-[1fr_1.2fr]">
        <div className="flex flex-col gap-4">
          <h2 className="title-2">
            {wedding ? "Wedding car hire, made simple" : `Renting a ${category.noun.toLowerCase()} in ${place}`}
          </h2>
          <p className="text-[16px] leading-relaxed text-ink-2">
            Listings on renta.lk come from local owners rather than one fleet,
            so you’ll find a mix of budget, family and premium{" "}
            {category.plural.toLowerCase()}. Each one shows the daily rate,
            seats, fuel and whether a driver is included, so you can compare
            before you call.
          </p>
          <p className="text-[16px] leading-relaxed text-ink-2">
            When you find the right one, contact the owner directly by phone or
            WhatsApp. There’s no booking fee and no commission — you agree the
            price, dates and deposit with them.
          </p>
        </div>
        <Faq items={faqs} />
      </section>

      {siblings.length > 0 && (
        <section className="wrap mt-14">
          <h2 className="text-[17px] font-semibold">Also for rent in {place}</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {siblings.map((c) => (
              <Link key={c.slug} href={district ? cityPath(c, district) : `/${c.slug}`} className="chip">
                <Icon name={c.icon} size={16} /> {c.plural}
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="h-4" />

      <JsonLd
        data={[
          breadcrumbJsonLd(trail),
          faqJsonLd(faqs),
          ...(items.length ? [itemListJsonLd(items)] : []),
        ]}
      />
    </div>
  );
}
