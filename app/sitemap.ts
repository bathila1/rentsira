import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/utils/seo";
import { CATEGORIES, DISTRICTS, MIN_LISTINGS_TO_INDEX, cityPath } from "@/lib/catalog";
import { countFor, findListings, getInventory } from "@/lib/listings";

// Regenerate at most once an hour rather than on every crawler hit.
export const revalidate = 3600;

/**
 * Only pages that are indexable go in: category portals and category × city
 * pages with listings, and every listing. Alias spellings (/carforrent …) are
 * redirects and never appear here.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const inv = await getInventory();

  const fixed: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: absoluteUrl("/get-started"), lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: absoluteUrl("/book"), lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: absoluteUrl("/contact"), lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: absoluteUrl("/terms"), lastModified: now, changeFrequency: "yearly", priority: 0.2 },
    { url: absoluteUrl("/privacy-policy"), lastModified: now, changeFrequency: "yearly", priority: 0.2 },
    { url: absoluteUrl("/refund-policy"), lastModified: now, changeFrequency: "yearly", priority: 0.2 },
  ];

  const portals: MetadataRoute.Sitemap = CATEGORIES.filter((c) => countFor(inv, c) > 0).map((c) => ({
    url: absoluteUrl(`/${c.slug}`),
    lastModified: now,
    changeFrequency: "daily",
    priority: 0.9,
  }));

  const cities: MetadataRoute.Sitemap = CATEGORIES.flatMap((c) =>
    DISTRICTS.filter((d) => countFor(inv, c, d) >= MIN_LISTINGS_TO_INDEX).map((d) => ({
      url: absoluteUrl(cityPath(c, d)),
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: 0.85,
    })),
  );

  const listings: MetadataRoute.Sitemap = [];
  for (let offset = 0; offset < 5000; offset += 60) {
    const { items } = await findListings({ limit: 60, offset });
    for (const l of items) {
      listings.push({
        url: absoluteUrl(l.url),
        lastModified: new Date(l.createdAt),
        changeFrequency: "weekly",
        priority: 0.8,
        images: l.images.slice(0, 1),
      });
    }
    if (items.length < 60) break;
  }

  return [...fixed, ...portals, ...cities, ...listings];
}
