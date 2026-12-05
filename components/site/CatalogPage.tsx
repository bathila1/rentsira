import Link from "next/link";
import Icon from "./Icon";
import SmartSearch from "./SmartSearch";
import Pagination from "./Pagination";

const PAGE_SIZE = 24;
import NearMeChip from "./NearMeChip";
import WeddingLanding from "./wedding/WeddingLanding";
import ListingCard from "./ListingCard";
import JsonLd from "@/components/JsonLd";
import { AdSlot, Breadcrumbs, EmptyState, Faq } from "./Blocks";
import { CATEGORIES, categoriesInSection, cityPath, getSection, type Category, type District } from "@/lib/catalog";
import { findItems } from "@/lib/items";
import { getApprovedItemTypes } from "@/lib/item-types";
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
  // Wedding cars get their own premium collection page (same data and SEO).
  if (category.slug === "wedding-car-rent") return <WeddingLanding category={category} district={district} />;
  const isItem = category.kind === "item";
  const [{ items, total }, inventory, approved] = await Promise.all([
    isItem ? findItems({ category, district, limit: PAGE_SIZE }) : findListings({ category, district, limit: PAGE_SIZE }),
    getInventory(),
    getApprovedItemTypes(),
  ]);
  const section = getSection(category.section);

  const wedding = category.slug === "wedding-car-rent";
  const minRate = minRateFor(inventory, category, district);
  const place = district?.name ?? "Sri Lanka";
  const faqs = buildFaqs(category, district, minRate);
  const cities = districtsWithListings(inventory, category).filter((d) => d.slug !== district?.slug);
  // Same-section types: ones with listings here first, then the rest, so
  // every portal links to its siblings even before they have ads.
  const pool = isItem ? categoriesInSection(category.section, approved) : CATEGORIES;
  const others = pool.filter((c) => c.slug !== category.slug);
  const siblings = [
    ...others.filter((c) => countFor(inventory, c, district) > 0),
    ...(isItem ? others.filter((c) => countFor(inventory, c, district) === 0) : []),
  ];
  const postHref = isItem
    ? `/dashboard/items/new?section=${category.section}&type=${category.slug}`
    : "/dashboard/listings/new";

  const trail = [
    { name: "Home", path: "/" },
    ...(section ? [{ name: section.name, path: `/${section.slug}` }] : []),
    { name: `${category.plural} for rent`, path: `/${category.slug}` },
    ...(district ? [{ name: district.name, path: cityPath(category, district) }] : []),
  ];

  return (
    <div className={wedding ? "bg-ivory" : undefined}>
      {/* ─── Header ─── */}
      <section className="wrap pt-4 sm:pt-8">
        <div className="hidden sm:block">
          <Breadcrumbs trail={trail} />
        </div>
        <h1 className="title-1 sm:mt-4">
          {category.noun} for Rent <span className="text-ink-2">in {place}</span>
        </h1>
        <p className={`mt-1 text-[14px] ${wedding ? "text-gold" : "text-ink-2"}`}>
          {total > 0
            ? `${total} listed${minRate ? ` · from ${formatRs(minRate)}/day` : ""}`
            : category.tagline}
        </p>

        <div className="mt-4 max-w-3xl">
          <SmartSearch
            section={category.section}
            district={district?.slug ?? ""}
            size="md"
            filters={false}
            examples={
              isItem
                ? [`${category.noun} for the weekend`, `${category.noun} with delivery`, `${category.noun} in ${district?.name ?? "Kandy"}`]
                : category.slug === "wedding-car-rent"
                  ? ["White wedding car", "Vintage car with decorations", `Wedding car in ${district?.name ?? "Gampaha"}`]
                  : ["Toyota Premio", `${category.noun} with driver`, `${category.noun} under Rs 8000 a day`]
            }
          />
        </div>

        {/* District chips: the crawl path between city pages */}
        <div className="rail rail-wrap mt-3" role="list" aria-label="Choose a district">
          <NearMeChip section={category.section} />
          <Link role="listitem" replace href={`/${category.slug}`} className={`chip ${district ? "" : "chip-active"}`}>
            All districts
          </Link>
          {district && (
            <span role="listitem" className="chip chip-active">
              <Icon name="pin" size={14} stroke={2} /> {district.name}
            </span>
          )}
          {cities.map((d) => (
            <Link role="listitem" replace key={d.slug} href={cityPath(category, d)} className="chip">
              {d.name}
            </Link>
          ))}
        </div>
      </section>

      {/* ─── Listings ─── */}
      <section className="wrap mt-5" aria-label={`${category.plural} for rent in ${place}`}>
        {items.length > 0 ? (
          <div className="grid grid-cols-1 gap-x-5 gap-y-9 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((l, i) => (
              <ListingCard key={l.id} listing={l} priority={i < 3} />
            ))}
          </div>
        ) : (
          <EmptyState
            title={`No ${category.plural.toLowerCase()} in ${place} yet`}
            body={
              isItem
                ? `Own a ${category.noun.toLowerCase()}? Post a free ad and be the first renters in ${place} find.`
                : "Tell us what you need and when — we’ll match you with an owner. Or, if you own one, list it free and be the first here."
            }
            actions={
              isItem ? (
                <>
                  <Link href={postHref} className="btn btn-primary">Post a free ad</Link>
                  {district ? (
                    <Link href={`/${category.slug}`} className="btn btn-quiet">All of Sri Lanka</Link>
                  ) : section ? (
                    <Link href={`/${section.slug}`} className="btn btn-quiet">More {section.name.toLowerCase()}</Link>
                  ) : null}
                </>
              ) : undefined
            }
          />
        )}
        {/* Page 1 is this (cached, indexable) page; later pages are served
            by /search, one database page of 24 at a time. */}
        <Pagination
          page={1}
          pages={Math.ceil(total / PAGE_SIZE)}
          href={(n) =>
            n === 1
              ? district ? cityPath(category, district) : `/${category.slug}`
              : `/search?category=${category.slug}${district ? `&district=${district.slug}` : ""}&page=${n}`
          }
        />
      </section>

      <div className="wrap mt-14">
        <AdSlot placement={district ? "city_inline" : "portal_top"} tone={wedding ? "wedding" : "default"} />
      </div>

      {/* ─── Copy + FAQ: what the page ranks on ─── */}
      <section className="wrap mt-16 grid gap-10 lg:grid-cols-[1fr_1.2fr]">
        <div className="flex flex-col gap-4">
          <p className="text-[16px] leading-relaxed text-ink-2">{pageIntro(category, district)}</p>
          <h2 className="title-2">
            {wedding ? "Wedding car hire, made simple" : `Renting a ${category.noun.toLowerCase()} in ${place}`}
          </h2>
          <p className="text-[16px] leading-relaxed text-ink-2">
            {isItem
              ? `Ads on renta.lk come from people and small businesses in ${place}, not one big shop, so you’ll find ${category.plural.toLowerCase()} at every budget. Each ad shows the price, the area and whether the owner delivers, so you can compare before you call.`
              : `Listings on renta.lk come from local owners rather than one fleet, so you’ll find a mix of budget, family and premium ${category.plural.toLowerCase()}. Each one shows the daily rate, seats, fuel and whether a driver is included, so you can compare before you call.`}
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

      {isItem && items.length > 0 && (
        <section className="wrap mt-10">
          <Link href={postHref} className="card group flex items-center justify-between gap-4 p-5 transition hover:-translate-y-0.5">
            <span className="flex flex-col">
              <span className="text-[16px] font-semibold">Have a {category.noun.toLowerCase()} to rent out{district ? ` in ${district.name}` : ""}?</span>
              <span className="text-[14px] text-ink-2">Post a free ad in two minutes.</span>
            </span>
            <Icon name="arrowRight" size={20} stroke={2.2} className="shrink-0 text-ink-2 transition group-hover:text-accent" />
          </Link>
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
