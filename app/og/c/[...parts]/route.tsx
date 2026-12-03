import { notFound } from "next/navigation";
import { getDistrict, getSection, SECTIONS } from "@/lib/catalog";
import { findCategory } from "@/lib/item-types";
import { countFor, formatRs, getInventory, minRateFor } from "@/lib/listings";
import { sectionImage } from "@/lib/images";
import { pageCard, photoDataUri } from "@/lib/og";

const SQUARE = { width: 440, height: 440 };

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
    return pageCard(
      slug === "home"
        ? { title: "Rent anything in Sri Lanka", subtitle: "Vehicles, camping gear, BBQ & party items, sound, cameras, tools and more." }
        : { title: "Post a free rental ad", subtitle: "Rent out your vehicle or anything else. Renters call you directly." },
    );
  }

  const section = getSection(slug);
  if (section && !districtSlug) {
    return pageCard({ title: `${section.name} for rent`, subtitle: section.tagline, photo: await photoDataUri(sectionImage(section.slug), SQUARE), tint: section.tint });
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
  });
}
