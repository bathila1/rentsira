import Link from "next/link";
import Icon from "./Icon";
import ListingCard from "./ListingCard";
import SmartSearch from "./SmartSearch";
import Pagination from "./Pagination";

const PAGE_SIZE = 24;
import SeoLinks from "./SeoLinks";
import JsonLd from "@/components/JsonLd";
import { Breadcrumbs, EmptyState, Faq } from "./Blocks";
import { categoriesInSection, DISTRICTS, type Section } from "@/lib/catalog";
import { countFor, formatRs, getInventory, minRateFor, sectionCount } from "@/lib/listings";
import { findItems } from "@/lib/items";
import { getApprovedItemTypes } from "@/lib/item-types";
import { breadcrumbJsonLd, faqJsonLd, itemListJsonLd } from "@/utils/seo";

/**
 * Home of one item section (/camping-gear, /bbq-party, …). Minimal on
 * purpose: search, the item types as chips, the latest ads, and a big
 * "post an ad" button. SEO links sit at the bottom.
 */
export default async function SectionPage({ section }: { section: Section }) {
  const [inventory, approved, { items, total }] = await Promise.all([
    getInventory(),
    getApprovedItemTypes(),
    findItems({ section: section.slug, limit: PAGE_SIZE }),
  ]);

  const types = categoriesInSection(section.slug, approved);
  const cities = DISTRICTS.filter((d) => sectionCount(inventory, section.slug, d) > 0).sort(
    (a, b) => sectionCount(inventory, section.slug, b) - sectionCount(inventory, section.slug, a),
  );
  const fromRate = types
    .map((t) => minRateFor(inventory, t))
    .filter((n): n is number => !!n)
    .sort((a, b) => a - b)[0];
  const postHref = `/dashboard/items/new?section=${section.slug}`;
  const examples = types.slice(0, 4).map((t, i) => `${t.noun} in ${["Colombo", "Kandy", "Galle", "Gampaha"][i]}`);

  const trail = [
    { name: "Home", path: "/" },
    { name: section.name, path: `/${section.slug}` },
  ];
  const faqs = [
    {
      q: `How do I rent ${section.noun.toLowerCase()} on renta.lk?`,
      a: `Pick what you need, open an ad, and call or WhatsApp the owner directly to check dates, price and delivery. There’s no account to create and no booking fee.`,
    },
    {
      q: `How much does it cost?`,
      a: fromRate
        ? `Prices start from around ${formatRs(fromRate)} a day. Each owner sets their own price, and many offer cheaper weekend or event rates.`
        : `Each owner sets their own daily or per-event price. Many offer cheaper weekend, event or longer-term rates — ask when you call.`,
    },
  ];

  return (
    <>
      <section className="wrap pt-4 sm:pt-8">
        <div className="hidden sm:block">
          <Breadcrumbs trail={trail} />
        </div>
        <h1 className="title-1 sm:mt-4">
          {section.noun} for rent <span className="text-ink-2">in Sri Lanka</span>
        </h1>
        <p className="mt-1 text-[14px] text-ink-2">
          {total > 0 ? `${total} listed${fromRate ? ` · from ${formatRs(fromRate)}/day` : ""}` : section.examples}
        </p>

        <div className="mt-4 max-w-3xl">
          <SmartSearch section={section.slug} examples={examples.length ? examples : undefined} size="md" />
        </div>

        {/* Item types: the crawl path into every portal */}
        <nav aria-label={`${section.name} types`} className="rail rail-wrap mt-4">
          {types.map((t) => {
            const n = countFor(inventory, t);
            return (
              <Link key={t.slug} href={`/${t.slug}`} className="chip">
                {t.plural}
                {n > 0 && <span className="text-ink-2">{n}</span>}
              </Link>
            );
          })}
        </nav>
      </section>

      <section className="wrap mt-5" aria-label={`Latest ${section.noun.toLowerCase()} for rent`}>
        {items.length > 0 ? (
          <div className="grid grid-cols-1 gap-x-5 gap-y-9 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((l, i) => (
              <ListingCard key={l.id} listing={l} priority={i < 3} />
            ))}
          </div>
        ) : null}
        {items.length > 0 && (
          <Pagination page={1} pages={Math.ceil(total / PAGE_SIZE)} href={(n) => (n === 1 ? `/${section.slug}` : `/search?section=${section.slug}&page=${n}`)} />
        )}
        {items.length === 0 && (
          <EmptyState
            title="No ads here yet"
            body={`Own ${section.noun.toLowerCase()}? Post a free ad and get the first calls.`}
            actions={
              <Link href={postHref} className="btn btn-primary">
                <Icon name="plus" size={18} stroke={2.4} /> Post a free ad
              </Link>
            }
          />
        )}
      </section>

      {cities.length > 0 && (
        <section className="wrap mt-12">
          <h2 className="text-[17px] font-semibold">Where it’s available</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {cities.map((d) => (
              <Link key={d.slug} href={`/search?section=${section.slug}&district=${d.slug}`} className="chip">
                <Icon name="pin" size={14} stroke={2} /> {d.name}
                <span className="text-ink-2">{sectionCount(inventory, section.slug, d)}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ─── Owners (the empty state already asks, so only when there are ads) ─── */}
      {items.length > 0 && (
        <section className="wrap mt-14">
          <div className="relative overflow-hidden rounded-[28px] bg-[#0f172a] px-6 py-9 sm:px-10 sm:py-12">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -bottom-28 size-[360px] rounded-full blur-3xl"
              style={{ background: `rgb(${section.tint} / 0.45)` }}
            />
            <div className="relative flex max-w-lg flex-col gap-3 text-white">
              <h2 className="text-[26px] leading-[1.1] font-bold tracking-[-0.035em] sm:text-[34px]">
                Own {section.noun.toLowerCase()}? Earn from it.
              </h2>
              <p className="text-[16px] leading-relaxed text-white/75">
                Post a free ad in two minutes. Renters near you call or WhatsApp you directly — no commission.
              </p>
              <Link href={postHref} className="btn mt-2 self-start bg-white text-ink hover:bg-white/90">
                <Icon name="plus" size={18} stroke={2.4} /> Post a free ad
              </Link>
            </div>
          </div>
        </section>
      )}

      <section className="wrap mt-14 grid gap-6 lg:grid-cols-[1fr_1.3fr]">
        <h2 className="title-2">Questions</h2>
        <Faq items={faqs} />
      </section>

      <SeoLinks inventory={inventory} section={section.slug} extra={approved} />

      <JsonLd
        data={[
          breadcrumbJsonLd(trail),
          faqJsonLd(faqs),
          ...(items.length ? [itemListJsonLd(items)] : []),
        ]}
      />
    </>
  );
}
