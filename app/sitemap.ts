import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/utils/seo";
import { ALL_CATEGORIES, DISTRICTS, MIN_LISTINGS_TO_INDEX, SECTIONS, cityPath } from "@/lib/catalog";
import { countFor, findListings, getInventory, sectionCount, type Listing } from "@/lib/listings";
import { findItems } from "@/lib/items";
import { getApprovedItemTypes } from "@/lib/item-types";
import { getBusiness, listBusinesses } from "@/lib/business";

// Regenerate at most once an hour rather than on every crawler hit.
export const revalidate = 3600;

/**
 * Only pages that are indexable go in: the hub, and every section, category,
 * category × city and business page that has at least one ad, plus every ad.
 * Empty pages are noindex (Google reads them as thin) and join the sitemap on
 * their own once their first ad is posted. Alias spellings (/carforrent …) are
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

  const sections: MetadataRoute.Sitemap = SECTIONS.filter((s) => sectionCount(inv, s.slug) > 0).map((s) => ({
    url: absoluteUrl(`/${s.slug}`),
    lastModified: now,
    changeFrequency: "daily",
    priority: 0.95,
  }));

  const portals: MetadataRoute.Sitemap = categories
    .filter((c) => countFor(inv, c) > 0)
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

  // Same test as the business page's robots rule: its own ads or ones attached to it.
  const hasAds = async (slug: string) => {
    const b = await getBusiness(slug);
    if (!b) return false;
    const [vehicles, items] = await Promise.all([
      findListings({ business: { id: b.id, ownerId: b.ownerId }, limit: 1 }),
      b.ownerId ? findItems({ ownerId: b.ownerId, limit: 1 }) : Promise.resolve({ items: [] }),
    ]);
    return vehicles.items.length + items.items.length > 0;
  };
  const all = await listBusinesses();
  const live = await Promise.all(all.map((b) => hasAds(b.slug)));
  const businesses: MetadataRoute.Sitemap = all.filter((_, i) => live[i]).map((b) => ({
    url: absoluteUrl(`/b/${b.slug}`),
    lastModified: new Date(b.updated),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [...fixed, ...sections, ...portals, ...cities, ...businesses, ...listings];
}
