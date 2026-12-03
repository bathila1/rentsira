/**
 * Section images (the home-page cards and section share cards).
 *
 * Default: served from /public/sections/<slug>.webp — Vercel's global CDN
 * caches them at the edge and next/image resizes them per device, so no
 * extra service is needed.
 *
 * Optional: set NEXT_PUBLIC_IMAGE_CDN to serve the same files from somewhere
 * else, keeping the /sections/<slug>.webp layout, e.g. jsDelivr from the
 * public GitHub repo:
 *   https://cdn.jsdelivr.net/gh/bathila1/rentsira@master/public
 * (cdn.jsdelivr.net is already allowed in next.config.ts and the CSP.)
 *
 * Source PNGs from ChatGPT: public/images_generated/ (see docs/image-prompts.md).
 */
const CDN = (process.env.NEXT_PUBLIC_IMAGE_CDN ?? "").replace(/\/+$/, "");

/** Sections that have an image in /public/sections. */
const HAS_IMAGE = new Set([
  "vehicles", "camping-gear", "bbq-party", "sound-lighting", "event-items", "cameras-drones",
  "tools-machinery", "electronics", "sports-outdoor", "baby-kids", "clothing-costumes", "musical-instruments",
]);

export function sectionImage(slug: string): string | null {
  return HAS_IMAGE.has(slug) ? `${CDN}/sections/${slug}.webp` : null;
}
