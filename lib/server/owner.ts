import "server-only";
import { createUserClient } from "./supabase";
import { categoryForType, cityPath, getDistrict, listingSlug, slugify } from "@/lib/catalog";

/** An owner's own listings, any status. Read through their session (RLS). */
export type OwnerListing = {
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
