import "server-only";
import { cache } from "react";
import { createPublicClient } from "@/utils/supabase/public";
import { isOwnStorageUrl } from "@/lib/storage-url";
import { getApprovedItemTypes } from "@/lib/item-types";
import {
  cityPath,
  districtFromName,
  getCategory,
  itemSlug,
  makeItemCategory,
  type Category,
} from "@/lib/catalog";
import type { Listing, ListingQuery } from "@/lib/listings";

/**
 * Read-only access to public item ads (BBQ machines, tents, speakers, …).
 *
 * Mirrors lib/listings.ts for vehicles and returns the same Listing shape, so
 * cards, grids and JSON-LD work for both. Reads the item_listings_public view
 * (active ads only). If the items migration hasn't been run yet every function
 * returns empty results instead of failing the page.
 */

const VIEW = "item_listings_public";
/** "*": every column the view exposes (it only shows public ad fields). */
const COLUMNS = "*";

type Row = {
  id: string;
  created_at: string;
  owner_id: string | null;
  section: string;
  type_slug: string;
  title: string | null;
  description: string | null;
  district: string | null;
  town: string | null;
  price_daily: number | null;
  price_weekly: number | null;
  price_event: number | null;
  quantity: number | null;
  delivery: boolean | null;
  image_urls: string[] | null;
  boost_rank: number | null;
  latitude?: number | null;
  longitude?: number | null;
};

const positive = (n: number | null) => (typeof n === "number" && n > 0 ? n : null);


function categoryFor(r: Row, approved: Category[]): Category {
  return (
    getCategory(r.type_slug, approved) ??
    // A type that was later renamed or removed: keep the ad reachable under a
    // generic name in its section rather than 404ing it.
    makeItemCategory({ slug: r.type_slug, section: r.section, noun: "Item", plural: "Items" })
  );
}

function toListing(r: Row, approved: Category[]): Listing {
  const category = categoryFor(r, approved);
  const district = districtFromName(r.district);
  const title = (r.title ?? "").trim() || category.noun;
  const base = district ? cityPath(category, district) : `/${category.slug}/sri-lanka`;
  const rank = r.boost_rank ?? 0;

  return {
    kind: "item",
    id: r.id,
    url: `${base}/${itemSlug(title, r.id)}`,
    title,
    make: "",
    model: "",
    year: null,
    type: category.noun,
    category,
    district,
    districtName: district?.name ?? r.district ?? "Sri Lanka",
    dailyRate: positive(r.price_daily),
    weeklyRate: positive(r.price_weekly),
    monthlyRate: null,
    eventRate: positive(r.price_event),
    fuel: null,
    seats: null,
    withDriver: false,
    driverMode: "self",
    images: (r.image_urls ?? []).filter(isOwnStorageUrl),
    boosted: rank > 0,
    featured: rank === 2,
    description: (r.description ?? "").trim(),
    lat: r.latitude ?? null,
    lng: r.longitude ?? null,
    sellerId: r.owner_id,
    manualSellerName: null,
    manualSellerPhone: null,
    createdAt: r.created_at,
    town: r.town,
    quantity: r.quantity,
    delivery: !!r.delivery,
  };
}

export type ItemQuery = Omit<ListingQuery, "withDriver" | "business"> & {
  /** One owner's ads (their business page). */
  ownerId?: string;
  /** A whole section ("camping-gear") instead of one type. */
  section?: string | null;
};

export async function findItems(query: ItemQuery): Promise<{ items: Listing[]; total: number }> {
  const limit = Math.min(Math.max(query.limit ?? 24, 1), 60);
  const offset = Math.max(query.offset ?? 0, 0);

  let req = createPublicClient().from(VIEW).select(COLUMNS, { count: "exact" });
  if (query.ownerId) req = req.eq("owner_id", query.ownerId);
  if (query.category) req = req.eq("type_slug", query.category.slug);
  else if (query.section) req = req.eq("section", query.section);
  if (query.district) req = req.ilike("district", query.district.name.replace(/[\\%_]/g, (c) => "\\" + c));
  if (query.maxDailyRate && query.maxDailyRate > 0) req = req.lte("price_daily", Math.floor(query.maxDailyRate));

  // Reduced to letters, digits and spaces before it goes into the or() string.
  const q = (query.q ?? "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").trim().slice(0, 40);
  if (q) {
    const words = q.split(/\s+/).slice(0, 3);
    req = req.or(words.flatMap((w) => [`title.ilike.%${w}%`, `description.ilike.%${w}%`, `town.ilike.%${w}%`]).join(","));
  }

  const [{ data, count, error }, approved] = await Promise.all([
    (query.sort === "latest" ? req : req.order("boost_rank", { ascending: false })).order("created_at", { ascending: false }).range(offset, offset + limit - 1),
    getApprovedItemTypes(),
  ]);
  if (error) return { items: [], total: 0 };
  return { items: ((data ?? []) as Row[]).map((r) => toListing(r, approved)), total: count ?? 0 };
}

export const getItem = cache(async (id: string): Promise<Listing | null> => {
  const [{ data, error }, approved] = await Promise.all([
    createPublicClient().from(VIEW).select(COLUMNS).eq("id", id).maybeSingle(),
    getApprovedItemTypes(),
  ]);
  if (error || !data) return null;
  return toListing(data as Row, approved);
});

/** Narrow scan for counts and price lines; folded into getInventory(). */
export const getItemInventoryRows = cache(
  async (): Promise<{ type_slug: string; section: string; district: string | null; price_daily: number | null }[]> => {
    const { data, error } = await createPublicClient()
      .from(VIEW)
      .select("type_slug, section, district, price_daily")
      .limit(10000);
    return error || !data ? [] : data;
  },
);
