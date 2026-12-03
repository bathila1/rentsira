import type { Metadata } from "next";
import Link from "next/link";
import Icon from "@/components/site/Icon";
import SmartSearch from "@/components/site/SmartSearch";
import RotatingWord from "@/components/site/RotatingWord";
import SeoLinks from "@/components/site/SeoLinks";
import JsonLd from "@/components/JsonLd";
import { SECTIONS } from "@/lib/catalog";
import { getInventory, sectionCount } from "@/lib/listings";
import { getApprovedItemTypes } from "@/lib/item-types";
import { absoluteUrl } from "@/utils/seo";
import { sectionImage } from "@/lib/images";
import { ogImage } from "@/lib/og";
import Image from "next/image";

// Rebuilt in the background at most every 10 minutes.
export const revalidate = 600;

export const metadata: Metadata = {
  title: "Rent Anything in Sri Lanka — Cars, Vans, Tents, BBQ & More | renta.lk",
  description:
    "Sri Lanka’s rental marketplace. Rent cars, vans, wedding cars, tents, BBQ machines, JBL speakers, projectors, tools and more from local owners in every district. No booking fees.",
  alternates: { canonical: "/" },
  openGraph: {
    images: ogImage("/og/c/home", "Rent anything in Sri Lanka on renta.lk"),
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
      <section className="wrap pt-6 sm:pt-14 lg:pt-16">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-3 text-center">
          <h1 className="display">
            <span className="sr-only">Rent anything in Sri Lanka — vehicles, camping gear, BBQ machines, speakers, cameras and more</span>
            <span aria-hidden="true" className="block">
              <span className="whitespace-nowrap">
                Rent <RotatingWord words={ROTATING} className="text-accent" />
              </span>
              <span className="block text-ink-2">in Sri Lanka.</span>
            </span>
          </h1>
          {/* <p className="lede max-w-md">From local owners. Call or WhatsApp them directly — no booking fees.</p> */}
        </div>

        <div className="mx-auto mt-5 max-w-2xl sm:mt-8">
          <SmartSearch autoFocus={false} />
        </div>
      </section>

      {/* ─── Sections: the cards ─── */}
      <section id="categories" aria-label="What do you want to rent?" className="wrap mt-6 scroll-mt-20 sm:mt-10">
        <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-6">
          {SECTIONS.map((s, i) => {
            const n = sectionCount(inventory, s.slug);
            const img = sectionImage(s.slug);
            return (
              <li key={s.slug}>
                <Link
                  href={`/${s.slug}`}
                  className="card group flex h-full items-center gap-3 p-3.5 transition duration-300 hover:-translate-y-0.5 sm:flex-col sm:items-start sm:gap-4 sm:p-5"
                >
                  {img ? (
                    <span className="relative size-11 shrink-0 overflow-hidden rounded-2xl transition group-hover:scale-105 sm:size-16">
                      <Image src={img} alt="" fill sizes="64px" priority={i < 4} className="object-cover" />
                    </span>
                  ) : (
                    <span
                      className="flex size-11 shrink-0 items-center justify-center rounded-2xl transition group-hover:scale-105 sm:size-12"
                      style={{ background: `rgb(${s.tint} / 0.12)`, color: `color-mix(in srgb, rgb(${s.tint}) 78%, var(--ink))` }}
                    >
                      <Icon name={s.icon} size={24} stroke={1.8} />
                    </span>
                  )}
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-[15px] leading-tight font-semibold tracking-[-0.015em] text-ink sm:text-[17px]">{s.name}</span>
                    <span className="truncate text-[12px] text-ink-2 sm:text-[13px] sm:whitespace-normal">
                      {n > 0 ? `${n} listed · ` : ""}
                      {s.examples}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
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
              name: `${s.name} for rent`,
              url: absoluteUrl(`/${s.slug}`),
            })),
          },
        ]}
      />
    </>
  );
}
