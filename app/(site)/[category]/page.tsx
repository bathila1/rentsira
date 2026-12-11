import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import CatalogPage from "@/components/site/CatalogPage";
import SectionPage from "@/components/site/SectionPage";
import {
  ALL_CATEGORIES,
  cityPath,
  getSection,
  resolveAlias,
  resolveSectionAlias,
  SECTIONS,
} from "@/lib/catalog";
import { findCategory, getApprovedItemTypes } from "@/lib/item-types";
import { countFor, getInventory, minRateFor, sectionCount } from "@/lib/listings";
import { ogImage } from "@/lib/og";
import { pageDescription, pageTitle, sectionDescription, sectionTitle } from "@/lib/content";

export const revalidate = 3600;
// Anything that is not a known page is checked against the alias resolver.
export const dynamicParams = true;

export async function generateStaticParams() {
  const approved = await getApprovedItemTypes();
  return [
    // /vehicles has its own route folder.
    ...SECTIONS.filter((s) => s.slug !== "vehicles").map((s) => ({ category: s.slug })),
    ...[...ALL_CATEGORIES, ...approved].map((c) => ({ category: c.slug })),
  ];
}

type Params = { params: Promise<{ category: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { category: slug } = await params;
  const inv = await getInventory();

  const section = getSection(slug);
  if (section) {
    const types = ALL_CATEGORIES.filter((c) => c.section === section.slug);
    const minRate = types.map((t) => minRateFor(inv, t)).filter((n): n is number => !!n).sort((a, b) => a - b)[0] ?? null;
    const title = sectionTitle(section, minRate);
    const live = sectionCount(inv, section.slug);
    const description = sectionDescription(section, live);
    return {
      title,
      description,
      alternates: { canonical: `/${section.slug}` },
      openGraph: { title, description, url: `/${section.slug}`, images: ogImage(`/og/c/${section.slug}`, title) },
      // Empty pages read as thin content to Google ("Crawled – currently not
      // indexed"); they come back on their own once the first ad is posted.
      robots: live > 0 ? undefined : { index: false, follow: true },
    };
  }

  const category = await findCategory(slug);
  if (!category) return { robots: { index: false } };

  const count = countFor(inv, category);
  const minRate = minRateFor(inv, category);
  const title = pageTitle(category, null, minRate, count);
  const description = pageDescription(category, null, count, minRate);

  return {
    title,
    description,
    alternates: { canonical: `/${category.slug}` },
    openGraph: { title, description, url: `/${category.slug}`, images: ogImage(`/og/c/${category.slug}`, title) },
    // Only pages with ads are offered to Google (empty ones read as thin).
    robots: count > 0 ? undefined : { index: false, follow: true },
  };
}

export default async function CategoryRoute({ params }: Params) {
  const { category: slug } = await params;

  if (slug === "vehicles") permanentRedirect("/vehicles");
  const section = getSection(slug);
  if (section) return <SectionPage section={section} />;

  const category = await findCategory(slug);
  if (!category) {
    // /campingequipment → /camping-gear
    const sectionAlias = resolveSectionAlias(slug);
    if (sectionAlias) permanentRedirect(`/${sectionAlias.slug}`);
    // /carforrent, /tentrentkandy, /bbq-machine-hire-colombo … → the one canonical page.
    const alias = resolveAlias(slug, await getApprovedItemTypes());
    if (!alias) notFound();
    permanentRedirect(alias.district ? cityPath(alias.category, alias.district) : `/${alias.category.slug}`);
  }

  return <CatalogPage category={category} district={null} />;
}
