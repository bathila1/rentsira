import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import CatalogPage from "@/components/site/CatalogPage";
import {
  ALL_CATEGORIES,
  cityPath,
  DISTRICTS,
  getDistrict,
  MIN_LISTINGS_TO_INDEX,
  resolveAlias,
} from "@/lib/catalog";
import { findCategory, getApprovedItemTypes } from "@/lib/item-types";
import { countFor, getInventory, minRateFor } from "@/lib/listings";
import { ogImage } from "@/lib/og";
import { pageDescription, pageTitle } from "@/lib/content";

export const revalidate = 3600;
export const dynamicParams = true;

/** Prerender only the category × city pages that have listings. */
export async function generateStaticParams() {
  const [inv, approved] = await Promise.all([getInventory(), getApprovedItemTypes()]);
  return [...ALL_CATEGORIES, ...approved].flatMap((c) =>
    DISTRICTS.filter((d) => countFor(inv, c, d) > 0).map((d) => ({ category: c.slug, district: d.slug })),
  );
}

type Params = { params: Promise<{ category: string; district: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { category: c, district: d } = await params;
  const category = await findCategory(c);
  const district = getDistrict(d);
  if (!category || !district) return { robots: { index: false } };

  const inv = await getInventory();
  const count = countFor(inv, category, district);
  const minRate = minRateFor(inv, category, district);
  const title = pageTitle(category, district, minRate, count);
  const description = pageDescription(category, district, count, minRate);
  const path = cityPath(category, district);

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, images: ogImage(`/og/c${path}`, title) },
    // Thin pages stay reachable for people but out of Google's index.
    robots: count >= MIN_LISTINGS_TO_INDEX ? undefined : { index: false, follow: true },
  };
}

export default async function CityRoute({ params }: Params) {
  const { category: c, district: d } = await params;
  const category = await findCategory(c);
  if (!category) notFound();

  const district = getDistrict(d);
  if (!district) {
    // /car-rent/negombo → /car-rent/gampaha; /car-rent/sri-lanka → /car-rent
    const alias = resolveAlias(d, await getApprovedItemTypes());
    if (alias?.district) permanentRedirect(cityPath(category, alias.district));
    if (d === "sri-lanka") permanentRedirect(`/${category.slug}`);
    notFound();
  }

  return <CatalogPage category={category} district={district} />;
}
