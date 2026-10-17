import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import CatalogPage from "@/components/site/CatalogPage";
import { CATEGORIES, cityPath, getCategory, resolveAlias } from "@/lib/catalog";
import { countFor, getInventory, minRateFor } from "@/lib/listings";
import { pageDescription, pageTitle } from "@/lib/content";

export const revalidate = 600;
// Anything that is not a category is checked against the alias resolver.
export const dynamicParams = true;

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ category: c.slug }));
}

type Params = { params: Promise<{ category: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { category: slug } = await params;
  const category = getCategory(slug);
  if (!category) return { robots: { index: false } };

  const inv = await getInventory();
  const count = countFor(inv, category);
  const minRate = minRateFor(inv, category);
  const title = pageTitle(category, null, minRate);
  const description = pageDescription(category, null, count, minRate);

  return {
    title,
    description,
    alternates: { canonical: `/${category.slug}` },
    openGraph: { title, description, url: `/${category.slug}` },
    robots: count > 0 ? undefined : { index: false, follow: true },
  };
}

export default async function CategoryRoute({ params }: Params) {
  const { category: slug } = await params;
  const category = getCategory(slug);

  if (!category) {
    // /carforrent, /rentcarkurunegala, /kandy … → the one canonical page.
    const alias = resolveAlias(slug);
    if (!alias) notFound();
    permanentRedirect(alias.district ? cityPath(alias.category, alias.district) : `/${alias.category.slug}`);
  }

  return <CatalogPage category={category} district={null} />;
}
