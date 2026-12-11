import { notFound } from "next/navigation";
import { rentLabel } from "@/lib/serp";
import { getDistrict, getSection, SECTIONS } from "@/lib/catalog";
import { findCategory } from "@/lib/item-types";
import { countFor, formatRs, getInventory, minRateFor } from "@/lib/listings";
import { sectionImage } from "@/lib/images";
import { homeCard, pageCard, photoDataUri } from "@/lib/og";

const SQUARE = { width: 460, height: 460 };
const TILE = { width: 250, height: 250 };
const HOME_TILES = ["vehicles", "camping-gear", "bbq-party", "sound-lighting"];

/**
 * Share image for the hub, a section, a category or a category × district
 * page: /og/c/home, /og/c/camping-gear, /og/c/tent-rent/kandy.
 * Only known slugs render; anything else is a 404.
 */
export const revalidate = 3600;

export async function GET(_req: Request, { params }: { params: Promise<{ parts: string[] }> }) {
  const [slug, districtSlug, ...rest] = (await params).parts.map((p) => p.replace(/\.jpe?g$/, ""));
  if (rest.length) notFound();

  if (slug === "home" || slug === "post") {
    const tiles = await Promise.all(
      HOME_TILES.map(async (s) => ({ src: await photoDataUri(sectionImage(s), TILE), label: getSection(s)?.name ?? s })),
    );
    return homeCard(
      slug === "home"
        ? { title: ["Rent anything", "in Sri Lanka"], subtitle: "Vehicles, camping gear, BBQ, sound, cameras and more from local owners.", tiles }
        : { title: ["Post a free", "rental ad"], subtitle: "Rent out your vehicle or anything else. Renters call you directly.", tiles },
    );
  }

  const section = getSection(slug);
  if (section && !districtSlug) {
    return pageCard({ title: rentLabel(section.name), subtitle: section.tagline, photo: await photoDataUri(sectionImage(section.slug), SQUARE), tint: section.tint, label: section.name });
  }

  const category = await findCategory(slug);
  const district = districtSlug ? getDistrict(districtSlug) : null;
  if (!category || (districtSlug && !district)) notFound();

  const inv = await getInventory();
  const n = countFor(inv, category, district);
  const from = minRateFor(inv, category, district);
  const sec = SECTIONS.find((s) => s.slug === category.section);
  return pageCard({
    title: `${category.noun} for rent in ${district?.name ?? "Sri Lanka"}`,
    subtitle: n > 0 ? `${n} listed${from ? ` · from ${formatRs(from)}/day` : ""} · ${category.tagline}` : category.tagline,
    photo: sec ? await photoDataUri(sectionImage(sec.slug), SQUARE) : null,
    tint: sec?.tint,
    label: sec?.name,
  });
}
