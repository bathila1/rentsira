import type { Metadata } from "next";
import { rentLabel } from "@/lib/serp";
import Link from "next/link";
import Icon from "@/components/site/Icon";
import SmartSearch from "@/components/site/SmartSearch";
import RotatingWord from "@/components/site/RotatingWord";
import HubCards from "@/components/site/HubCards";
import WeddingFeature from "@/components/site/wedding/WeddingFeature";
import LatestListings from "@/components/site/LatestListings";
import FreeBanner from "@/components/site/FreeBanner";
import FlagLK from "@/components/site/FlagLK";
import SeoLinks from "@/components/site/SeoLinks";
import JsonLd from "@/components/JsonLd";
import { SECTIONS } from "@/lib/catalog";
import { getInventory, sectionCount } from "@/lib/listings";
import { getApprovedItemTypes } from "@/lib/item-types";
import { absoluteUrl } from "@/utils/seo";
import { sectionImage } from "@/lib/images";
import { ogImage } from "@/lib/og";

// Rebuilt in the background at most hourly (changes refresh it at once).
export const revalidate = 3600;

export const metadata: Metadata = {
  // Google result: short title + fact line (see lib/serp.ts for the rules).
  title: "Rent Cars, Vans, Tents, BBQ & More in Sri Lanka",
  description: "Cars · Vans · Wedding cars · Tents · BBQ machines · Speakers · Cameras. Local owners across Sri Lanka. Call or WhatsApp — no booking fee.",
  alternates: { canonical: "/" },
  openGraph: {
    images: ogImage("/og/c/home.jpg", "Rent anything in Sri Lanka on renta.lk"),
    title: "Rent Anything in Sri Lanka | renta.lk",
    description: "Vehicles, camping gear, BBQ & party items, sound systems and more — from local owners, with no booking fees.",
    url: "/",
  },
};

/** Words the headline cycles through. The first one shows without animation. */
const ROTATING = ["vehicles", "tents", "BBQs", "speakers", "cameras", "anything"];

/**
 * The hub. One job: get people to the right section in one tap — or one
 * sentence typed into the search. Everything for Google sits below the fold.
 */
export default async function HubPage() {
  const [inventory, approved] = await Promise.all([getInventory(), getApprovedItemTypes()]);

  return (
    <>
      <section className="wrap pt-4 sm:pt-10 lg:pt-12">
        <FreeBanner />
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-3 text-center">
          <h1 className="sr-only">Rent anything in Sri Lanka — vehicles, camping gear, BBQ machines, speakers, cameras and more</h1>
          <p aria-hidden="true" className="display">
            <span className="block">
              <span className="whitespace-nowrap">
                Rent <RotatingWord words={ROTATING} className="text-accent" />
              </span>
              <span className="flex items-center justify-center gap-3 text-ink-2">
                in Sri Lanka.
                <FlagLK className="text-[0.8em]" />
              </span>
            </span>
          </p>
          {/* <p className="lede max-w-md">From local owners. Call or WhatsApp them directly — no booking fees.</p> */}
        </div>

        <div className="mx-auto mt-5 max-w-2xl sm:mt-8">
          <SmartSearch autoFocus={false} />
        </div>
      </section>

      {/* ─── Sections: the cards ─── */}
      <section id="categories" aria-label="What do you want to rent?" className="wrap mt-6 scroll-mt-20 sm:mt-10">
        <HubCards
          cards={SECTIONS.map((s) => ({
            slug: s.slug,
            name: s.name,
            icon: s.icon,
            tint: s.tint,
            image: sectionImage(s.slug),
            count: sectionCount(inventory, s.slug),
          }))}
        />
      </section>

      {/* ─── The Wedding Collection ─── */}
      <section aria-label="Wedding cars" className="wrap mt-4 sm:mt-5">
        <WeddingFeature />
      </section>

      {/* ─── Owners ─── */}
      <section className="wrap mt-10">
        <Link
          href="/get-started"
          className="card group flex items-center justify-between gap-4 p-5 transition hover:-translate-y-0.5 sm:p-6"
        >
          <span className="flex items-center gap-4">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent text-white">
              <Icon name="plus" size={22} stroke={2.4} />
            </span>
            <span className="flex flex-col">
              <span className="text-[16px] font-semibold tracking-[-0.015em] sm:text-[18px]">Have something to rent out?</span>
              <span className="text-[13px] text-ink-2 sm:text-[14px]">Post a free ad in 2 minutes. Renters call you directly.</span>
            </span>
          </span>
          <Icon name="arrowRight" size={20} stroke={2.2} className="shrink-0 text-ink-2 transition group-hover:translate-x-0.5 group-hover:text-accent" />
        </Link>
      </section>

      {/* ─── Just listed: proof the site is busy ─── */}
      <LatestListings />

      <SeoLinks inventory={inventory} extra={approved} />

      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: "Rental categories on renta.lk",
            itemListElement: SECTIONS.map((s, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: rentLabel(s.name),
              url: absoluteUrl(`/${s.slug}`),
            })),
          },
        ]}
      />
    </>
  );
}
