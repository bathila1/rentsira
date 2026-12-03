import "server-only";
import { createUserClient } from "./supabase";
import { categoryForType, cityPath, districtFromName, getCategory, getDistrict, getSection, itemSlug, listingSlug, slugify } from "@/lib/catalog";

/** An owner's own listings, any status. Read through their session (RLS). */
export type OwnerListing = {
  kind: "vehicle" | "item";
  id: string;
  title: string;
  status: "pending_review" | "active" | "paused" | "rejected";
  rejectReason: string | null;
  image: string | null;
  dailyRate: number | null;
  district: string;
  bumpedUntil: string | null;
  featuredUntil: string | null;
  publicUrl: string;
  createdAt: string;
  /** Items: section name, and whether a suggested type is still in review. */
  label?: string;
  typePending?: boolean;
  priceUnit?: "day" | "event";
};

export async function getOwnerListings(userId: string): Promise<OwnerListing[]> {
  const supabase = await createUserClient();
  const { data } = await supabase
    .from("uploaded_rent_vehicles")
    .select("id, make, model, year, type, district, daily_rate, image_urls, status, reject_reason, bumped_until, featured_until, created_at")
    .eq("seller_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);

  return (data ?? []).map((r) => {
    const category = categoryForType(r.type);
    const district = r.district ? getDistrict(slugify(r.district)) : null;
    const base = district ? cityPath(category, district) : `/${category.slug}/sri-lanka`;
    return {
      kind: "vehicle" as const,
      id: r.id,
      title: [r.make, r.model, r.year].filter(Boolean).join(" ") || "Vehicle",
      status: r.status,
      rejectReason: r.reject_reason,
      image: r.image_urls?.[0] ?? null,
      dailyRate: r.daily_rate,
      district: r.district ?? "",
      bumpedUntil: r.bumped_until,
      featuredUntil: r.featured_until,
      publicUrl: `${base}/${listingSlug({ make: r.make ?? "", model: r.model ?? "", year: r.year, id: r.id })}`,
      createdAt: r.created_at,
    };
  });
}

export const isLive = (ts: string | null) => !!ts && new Date(ts) > new Date();

export function timeLeft(ts: string | null): string | null {
  if (!isLive(ts)) return null;
  const hours = Math.floor((new Date(ts!).getTime() - Date.now()) / 3_600_000);
  if (hours < 1) return "under an hour left";
  if (hours < 24) return `${hours}h left`;
  return `${Math.floor(hours / 24)}d ${hours % 24}h left`;
}

/** An owner's item ads (tents, speakers, …), any status. Empty if the table doesn't exist yet. */
export async function getOwnerItems(userId: string): Promise<OwnerListing[]> {
  const supabase = await createUserClient();
  const { data, error } = await supabase
    .from("item_listings")
    .select("id, section, type_slug, pending_type_id, title, district, price_daily, price_event, image_urls, status, reject_reason, bumped_until, featured_until, created_at")
    .eq("owner_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error || !data) return [];

  return data.map((r) => {
    const category = getCategory(r.type_slug);
    const district = districtFromName(r.district);
    const slug = category?.slug ?? r.type_slug;
    const base = district ? `/${slug}/${district.slug}` : `/${slug}/sri-lanka`;
    return {
      kind: "item" as const,
      id: r.id,
      title: r.title || category?.noun || "Item",
      status: r.status,
      rejectReason: r.reject_reason,
      image: r.image_urls?.[0] ?? null,
      dailyRate: r.price_daily ?? r.price_event,
      priceUnit: r.price_daily ? ("day" as const) : ("event" as const),
      district: r.district ?? "",
      bumpedUntil: r.bumped_until,
      featuredUntil: r.featured_until,
      publicUrl: `${base}/${itemSlug(r.title || "item", r.id)}`,
      createdAt: r.created_at,
      label: getSection(r.section)?.name,
      typePending: !!r.pending_type_id,
    };
  });
}

/** Vehicles and item ads together, newest first. */
export async function getAllOwnerAds(userId: string): Promise<OwnerListing[]> {
  const [vehicles, items] = await Promise.all([getOwnerListings(userId), getOwnerItems(userId)]);
  return [...vehicles, ...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
