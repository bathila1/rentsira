import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/utils/seo";
import { ALL_CATEGORIES, DISTRICTS, MIN_LISTINGS_TO_INDEX, SECTIONS, cityPath } from "@/lib/catalog";
import { countFor, findListings, getInventory, type Listing } from "@/lib/listings";
import { findItems } from "@/lib/items";
import { getApprovedItemTypes } from "@/lib/item-types";
import { listBusinesses } from "@/lib/business";

// Regenerate at most once an hour rather than on every crawler hit.
export const revalidate = 3600;

/**
 * Only pages that are indexable go in: the hub, section pages, item portals
 * (they carry real copy from day one), vehicle portals and category × city
 * pages with listings, and every listing. Alias spellings (/carforrent …) are
 * redirects and never appear here.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const [inv, approved] = await Promise.all([getInventory(), getApprovedItemTypes()]);
  const categories = [...ALL_CATEGORIES, ...approved];

  const fixed: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: absoluteUrl("/get-started"), lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: absoluteUrl("/request"), lastModified: now, changeFrequency: "monthly", priority: 0.4 },
    { url: absoluteUrl("/contact"), lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: absoluteUrl("/terms"), lastModified: now, changeFrequency: "yearly", priority: 0.2 },
    { url: absoluteUrl("/privacy-policy"), lastModified: now, changeFrequency: "yearly", priority: 0.2 },
    { url: absoluteUrl("/refund-policy"), lastModified: now, changeFrequency: "yearly", priority: 0.2 },
  ];

  const sections: MetadataRoute.Sitemap = SECTIONS.map((s) => ({
    url: absoluteUrl(`/${s.slug}`),
    lastModified: now,
    changeFrequency: "daily",
    priority: 0.95,
  }));

  const portals: MetadataRoute.Sitemap = categories
    .filter((c) => c.kind === "item" || countFor(inv, c) > 0)
    .map((c) => ({
      url: absoluteUrl(`/${c.slug}`),
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    }));

  const cities: MetadataRoute.Sitemap = categories.flatMap((c) =>
    DISTRICTS.filter((d) => countFor(inv, c, d) >= MIN_LISTINGS_TO_INDEX).map((d) => ({
      url: absoluteUrl(cityPath(c, d)),
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: 0.85,
    })),
  );

  const listings: MetadataRoute.Sitemap = [];
  const add = (items: Listing[]) => {
    for (const l of items) {
      listings.push({
        url: absoluteUrl(l.url),
        lastModified: new Date(l.createdAt),
        changeFrequency: "weekly",
        priority: 0.8,
        images: l.images.slice(0, 1),
      });
    }
  };
  for (const find of [findListings, findItems]) {
    for (let offset = 0; offset < 5000; offset += 60) {
      const { items } = await find({ limit: 60, offset });
      add(items);
      if (items.length < 60) break;
    }
  }

  const businesses: MetadataRoute.Sitemap = (await listBusinesses()).map((b) => ({
    url: absoluteUrl(`/b/${b.slug}`),
    lastModified: new Date(b.updated),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [...fixed, ...sections, ...portals, ...cities, ...businesses, ...listings];
}
