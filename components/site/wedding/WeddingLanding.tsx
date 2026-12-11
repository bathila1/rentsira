import Image from "next/image";
import Link from "next/link";
import Icon from "../Icon";
import SmartSearch from "../SmartSearch";
import Pagination from "../Pagination";
import NearMeChip from "../NearMeChip";
import JsonLd from "@/components/JsonLd";
import { AdSlot, Breadcrumbs, Faq } from "../Blocks";
import { cityPath, getSection, type Category, type District } from "@/lib/catalog";
import { districtsWithListings, findListings, getInventory, minRateFor } from "@/lib/listings";
import { buildFaqs, glanceFacts, rentSteps } from "@/lib/content";
import Glance from "../Glance";
import { breadcrumbJsonLd, faqJsonLd, itemListJsonLd } from "@/utils/seo";
import { WEDDING } from "./font";
import { RingsMark } from "./Art";
import WeddingCard from "./WeddingCard";
import couple from "@/public/wedding-car/couple-evening.jpg";
import mercedes from "@/public/wedding-car/mercedes-golden-hour.jpg";
import drive from "@/public/wedding-car/sri-lankan-wedding-drive.jpg";

const PAGE_SIZE = 24;
export const POST_WEDDING = "/dashboard/listings/new?type=wedding";
export const REQUEST_WEDDING = "/request?for=wedding";

/**
 * /wedding-car-rent and /wedding-car-rent/[district]: the same listings,
 * search and SEO as every category page, presented as a premium collection
 * — black, ivory and champagne gold — with a pitch for couples and owners.
 */
export default async function WeddingLanding({ category, district }: { category: Category; district: District | null }) {
  const [{ items, total }, inventory] = await Promise.all([
    findListings({ category, district, limit: PAGE_SIZE }),
    getInventory(),
  ]);
  const section = getSection(category.section);
  const place = district?.name ?? "Sri Lanka";
  const minRate = minRateFor(inventory, category, district);
  const faqs = buildFaqs(category, district, minRate);
  const cities = districtsWithListings(inventory, category).filter((d) => d.slug !== district?.slug);

  const trail = [
    { name: "Home", path: "/" },
    ...(section ? [{ name: section.name, path: `/${section.slug}` }] : []),
    { name: `${category.plural} for rent`, path: `/${category.slug}` },
    ...(district ? [{ name: district.name, path: cityPath(category, district) }] : []),
  ];

  return (
    <div className={`${WEDDING} bg-canvas`}>
      {/* ─── Hero: the couple, full-bleed ─── */}
      <section className="relative isolate flex min-h-[86svh] items-end overflow-hidden bg-[#0e0c08] text-[#f6efe0] sm:min-h-[620px] lg:min-h-[680px] lg:items-center">
        <Image
          src={couple}
          alt="A bride and groom beside a decorated white wedding car"
          fill
          priority
          placeholder="blur"
          sizes="100vw"
          className="wed-zoom -z-20 object-cover object-[64%_center]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(14_12_8/0.15)_0%,rgb(14_12_8/0.35)_40%,rgb(14_12_8/0.92)_100%)] lg:bg-[linear-gradient(90deg,rgb(14_12_8/0.9)_0%,rgb(14_12_8/0.6)_42%,rgb(14_12_8/0)_75%)]"
        />
        <div className="wrap flex w-full flex-col gap-5 pt-32 pb-10 sm:pb-14 lg:py-20">
          <p className="wed-rise text-[11.5px] font-semibold tracking-[0.28em] text-[#e9d39a] uppercase" style={{ ["--d" as string]: "0ms" }}>
            Wedding Car Collection{district ? ` · ${district.name}` : ""}
          </p>
          <h1 className="wed-display max-w-3xl">
            <span className="sr-only">
              {category.plural} for rent in {place} —{" "}
            </span>
            <span className="wed-rise block" style={{ ["--d" as string]: "120ms" }}>
              The first drive
            </span>{" "}
            <span className="wed-rise block italic gold-text" style={{ ["--d" as string]: "260ms" }}>
              of forever.
            </span>
          </h1>
          <div className="wed-rise mt-1 flex flex-col gap-2.5 min-[420px]:flex-row" style={{ ["--d" as string]: "420ms" }}>
            <a href="#collection" className="btn btn-gold">
              Find your wedding car <Icon name="arrowRight" size={16} stroke={2.2} className="transition group-hover:translate-x-0.5" />
            </a>
            <Link href={POST_WEDDING} className="btn btn-ghost-light backdrop-blur-sm">
              <RingsMark size={18} /> Post Free
            </Link>
          </div>
        </div>
      </section>

      {/* ─── The collection ─── */}
      <section id="collection" className="wrap scroll-mt-20 pt-10 sm:pt-14" aria-label={`${category.plural} for rent in ${place}`}>
        <div className="hidden sm:block">
          <Breadcrumbs trail={trail} />
        </div>
        <div className="mt-2 flex flex-col gap-2 sm:mt-6">
          <h2 className="wed-title">
            Wedding cars <span className="text-ink-2 italic">in {place}</span>
          </h2>
        </div>

        <div className="mt-5 max-w-3xl">
          <SmartSearch
            section={category.section}
            district={district?.slug ?? ""}
            size="md"
            filters={false}
            examples={["White wedding car", "Vintage car with decorations", `Wedding car in ${district?.name ?? "Gampaha"}`]}
          />
        </div>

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

        {items.length > 0 ? (
          <div className="mt-6 grid grid-cols-1 gap-5 min-[560px]:grid-cols-2 lg:grid-cols-3">
            {items.map((l, i) => (
              <div key={l.id} className={i > 2 ? "wed-reveal" : undefined}>
                <WeddingCard listing={l} priority={i < 2} />
              </div>
            ))}
          </div>
        ) : (
          <div className="relative isolate mt-6 flex flex-col overflow-hidden rounded-[28px] bg-[#0e0c08] text-[#f6efe0] lg:min-h-[480px] lg:justify-end">
            <div className="relative -z-10 aspect-[4/3] min-[480px]:aspect-[16/9] lg:absolute lg:inset-0 lg:aspect-auto">
              <Image
                src={drive}
                alt="A Sri Lankan bride and groom beside a decorated white wedding car at sunset"
                fill
                placeholder="blur"
                sizes="(min-width: 1280px) 1200px, 100vw"
                className="object-cover object-[30%_center] lg:object-[center_40%]"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-[linear-gradient(180deg,rgb(14_12_8/0)_50%,rgb(14_12_8/1)_100%)] lg:bg-[linear-gradient(180deg,rgb(14_12_8/0)_25%,rgb(14_12_8/0.7)_62%,rgb(14_12_8/0.96)_100%)]"
              />
            </div>
            <div className="-mt-8 flex flex-col items-center gap-4 px-6 pb-9 text-center sm:pb-12 lg:mt-0">
              <RingsMark size={30} className="text-[#e9d39a]" />
              <h3 className="font-wed text-[32px] leading-tight text-[#f6efe0] sm:text-[44px]">
                The collection{district ? ` in ${district.name}` : ""} <span className="italic gold-text">is opening.</span>
              </h3>
              <div className="flex w-full flex-col gap-2.5 min-[420px]:w-auto min-[420px]:flex-row">
                <Link href={REQUEST_WEDDING} className="btn btn-gold">Request a wedding car</Link>
                <Link href={POST_WEDDING} className="btn btn-ghost-light backdrop-blur-sm">
                  <RingsMark size={18} /> List yours — free
                </Link>
              </div>
            </div>
          </div>
        )}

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

      {/* ─── For couples ─── */}
      <section className="wrap mt-20 sm:mt-28">
        <div className="wed-reveal flex flex-col items-center gap-2 text-center">
          <RingsMark size={30} className="text-accent" />
          <h2 className="wed-title max-w-2xl">
            Every love story deserves <span className="italic gold-text">a beautiful arrival.</span>
          </h2>
        </div>
        <ol className="mt-10 grid gap-4 sm:grid-cols-3 sm:gap-5">
          {[
            ["01", "Choose", "Decorated cars near you, with photos and packages."],
            ["02", "Talk directly", "Call or WhatsApp the owner. No middleman."],
            ["03", "Arrive together", "Flowers, ribbons and a chauffeur at the door."],
          ].map(([n, t, d]) => (
            <li key={n} className="wed-reveal flex">
              <div className="card wed-lift flex flex-1 flex-col gap-2 p-6 sm:p-7">
                <span className="font-wed text-[44px] leading-none gold-text">{n}</span>
                <h3 className="text-[18px] font-semibold tracking-[-0.015em]">{t}</h3>
                <p className="text-[15px] leading-relaxed text-ink-2">{d}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="wed-reveal mt-8 flex justify-center">
          <Link href={REQUEST_WEDDING} className="btn btn-quiet">
            Can’t decide? Tell us your date <Icon name="arrowRight" size={16} stroke={2.2} />
          </Link>
        </div>
      </section>

      {/* ─── For owners: the Mercedes ─── */}
      <section className="wrap mt-20 sm:mt-28">
        <div className="wed-reveal relative isolate flex flex-col overflow-hidden rounded-[32px] bg-[#0e0c08] text-[#f6efe0] lg:min-h-[440px] lg:justify-center">
          <div className="relative -z-10 aspect-[16/10] lg:absolute lg:inset-0 lg:aspect-auto">
            <Image
              src={mercedes}
              alt="A white wedding car decorated with roses at golden hour"
              fill
              placeholder="blur"
              sizes="(min-width: 1280px) 1200px, 100vw"
              className="object-cover object-[70%_center]"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[linear-gradient(180deg,rgb(14_12_8/0)_55%,rgb(14_12_8/1)_100%)] lg:bg-[linear-gradient(90deg,rgb(14_12_8/0.94)_0%,rgb(14_12_8/0.6)_42%,rgb(14_12_8/0)_70%)]"
            />
          </div>
          <div className="-mt-6 flex flex-col gap-4 px-6 pb-8 sm:px-12 sm:pb-12 lg:mt-0 lg:max-w-[560px] lg:py-12">
            <p className="text-[11.5px] font-semibold tracking-[0.28em] text-[#e9d39a] uppercase">For owners</p>
            <h2 className="wed-title">
              Your car. <span className="italic gold-text">Their big day.</span>
            </h2>
            <ul className="flex flex-wrap gap-2">
              {["Free to list", "Couples call you directly", "Boost in wedding season"].map((t) => (
                <li key={t} className="flex items-center gap-1.5 rounded-full bg-white/[0.08] px-3 py-1.5 text-[13px] text-[#f6efe0] ring-1 ring-[rgb(244_230_191/0.18)] backdrop-blur-sm">
                  <Icon name="check" size={14} stroke={2.6} className="text-[#e9d39a]" /> {t}
                </li>
              ))}
            </ul>
            <div className="mt-2">
              <Link href={POST_WEDDING} className="btn btn-gold">
                <RingsMark size={18} /> List your wedding car — free
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="wrap mt-16">
        <AdSlot placement={district ? "city_inline" : "portal_top"} tone="wedding" />
      </div>

      {/* ─── Copy + FAQ: what the page ranks on ─── */}
      <section className="wrap mt-16 grid gap-10 lg:grid-cols-[1fr_1.2fr]">
        <div className="wed-reveal flex flex-col gap-4">
          <p className="wed-eyebrow">Good to know</p>
          <Glance
            titleClass="wed-title"
            facts={glanceFacts(category, district, total, minRate, districtsWithListings(inventory, category).length)}
            steps={rentSteps(category)}
          />
        </div>
        <div className="wed-reveal">
          <Faq items={faqs} />
        </div>
      </section>

      <div className="h-16" />

      <JsonLd data={[breadcrumbJsonLd(trail), faqJsonLd(faqs), ...(items.length ? [itemListJsonLd(items)] : [])]} />
    </div>
  );
}
