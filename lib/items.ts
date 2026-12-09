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
  bumped_until?: string | null;
  featured_until?: string | null;
  latitude?: number | null;
  longitude?: number | null;
};

const positive = (n: number | null) => (typeof n === "number" && n > 0 ? n : null);

/** 2 featured, 1 bumped, 0 regular — worked out now, not when the row was cached. */
export function liveRank(r: { featured_until?: string | null; bumped_until?: string | null; boost_rank?: number | null }): number {
  if (r.featured_until === undefined && r.bumped_until === undefined) return r.boost_rank ?? 0;
  const now = Date.now();
  if (r.featured_until && Date.parse(r.featured_until) > now) return 2;
  if (r.bumped_until && Date.parse(r.bumped_until) > now) return 1;
  return 0;
}

/** Newest first; ties broken by the exact timestamp text. */
export function byNewest(a: { created_at: string }, b: { created_at: string }) {
  return Date.parse(b.created_at) - Date.parse(a.created_at) || b.created_at.localeCompare(a.created_at);
}

/** Free text cut to letters, digits and spaces, at most three words (same rule as the database search). */
export function searchWords(q: string | undefined): string[] {
  const clean = (q ?? "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").trim().slice(0, 40);
  return clean ? clean.split(/\s+/).slice(0, 3) : [];
}

/**
 * Every active item ad in one cached read (the whole table is small).
 *
 * The site has a few dozen ads, but hundreds of pages; reading them one query
 * per page meant hundreds of separate cached reads, each fetched again from
 * the database whenever anything changed. One shared read is refreshed once.
 * Over SNAPSHOT_CAP ads (too big to cache as one piece), this returns null
 * and every function falls back to querying the database directly.
 */
export const SNAPSHOT_CAP = 600; // ~1.3 KB an ad: stays well under the 2 MB cache-entry limit
export const getItemSnapshot = cache(async (): Promise<Row[] | null> => {
  const { data, error } = await createPublicClient()
    .from(VIEW)
    .select(COLUMNS)
    .order("created_at", { ascending: false })
    .limit(SNAPSHOT_CAP + 1);
  if (error || !data || data.length > SNAPSHOT_CAP) return null;
  return data as Row[];
});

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
  const rank = liveRank(r);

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

/** The same filters and order as the database query below, applied to the snapshot. */
function matchItems(rows: Row[], query: ItemQuery): Row[] {
  const district = query.district?.name.toLowerCase();
  const max = query.maxDailyRate && query.maxDailyRate > 0 ? Math.floor(query.maxDailyRate) : null;
  const words = searchWords(query.q);
  const has = (v: string | null, w: string) => !!v && v.toLowerCase().includes(w);
  const hits = rows.filter(
    (r) =>
      (!query.ownerId || r.owner_id === query.ownerId) &&
      (query.category ? r.type_slug === query.category.slug : !query.section || r.section === query.section) &&
      (!district || (r.district ?? "").toLowerCase() === district) &&
      (max === null || (r.price_daily !== null && r.price_daily <= max)) &&
      (!words.length || words.some((w) => has(r.title, w) || has(r.description, w) || has(r.town, w))),
  );
  return query.sort === "latest" ? hits.sort(byNewest) : hits.sort((a, b) => liveRank(b) - liveRank(a) || byNewest(a, b));
}

export async function findItems(query: ItemQuery): Promise<{ items: Listing[]; total: number }> {
  const limit = Math.min(Math.max(query.limit ?? 24, 1), 60);
  const offset = Math.max(query.offset ?? 0, 0);

  const snapshot = await getItemSnapshot();
  if (snapshot) {
    const hits = matchItems(snapshot, query);
    // Past the last page: no results (as the database query answers it).
    if (offset > 0 && offset >= hits.length) return { items: [], total: 0 };
    const approved = await getApprovedItemTypes();
    return { items: hits.slice(offset, offset + limit).map((r) => toListing(r, approved)), total: hits.length };
  }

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
  // From the snapshot when it's there; a brand-new ad the snapshot hasn't
  // caught yet still loads from the database below.
  const hit = (await getItemSnapshot())?.find((r) => r.id === id);
  if (hit) return toListing(hit, await getApprovedItemTypes());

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
    const snapshot = await getItemSnapshot();
    if (snapshot) return snapshot;
    const { data, error } = await createPublicClient()
      .from(VIEW)
      .select("type_slug, section, district, price_daily")
      .limit(10000);
    return error || !data ? [] : data;
  },
);
