import "server-only";
import { cache } from "react";
import { createPublicClient } from "@/utils/supabase/public";
import { isOwnStorageUrl } from "@/lib/storage-url";
import { reportProblem } from "@/lib/server/report";
import { byNewest, getItemInventoryRows, getItemSnapshot, liveRank, searchWords, SNAPSHOT_CAP } from "@/lib/items";
import {
  type Category,
  type District,
  categoryForType,
  cityPath,
  DISTRICTS,
  getDistrict,
  listingSlug,
  slugify,
} from "@/lib/catalog";

/**
 * Read-only access to public listings.
 *
 * Pages never see raw table rows: everything goes through toListing(), so the
 * v2 schema migration only has to change this file. Uses the cookie-free
 * client, so these pages stay statically cacheable.
 */

/** Columns public pages may read. Never select("*") on a public page. */
const COLUMNS =
  "id, created_at, type, make, model, year, seller_id, image_urls, fuel_type, with_driver, daily_rate, weekly_rate, monthly_rate, latitude, longitude, district, bumped_until, featured_until, boost_rank, description, seat_count, manual_seller_name, manual_seller_phone";
/** Added by 20261211_driver_both.sql; read only once the column exists. */
const DRIVER_MODE = ", driver_mode";
/** Until when to leave driver_mode out after finding it missing (re-checked every 5 min). */
let driverModeUntil = 0;
const isDriverModeMissing = (e: { code?: string; message?: string } | null) => !!e && /driver_mode/.test(e.message ?? "");

/** Active listings only, with boost_rank (2 featured, 1 bumped, 0 regular). */
const VIEW = "listings_public";

/**
 * Fallback for a database where the v2 migration hasn't been run yet: the
 * view doesn't exist, so read the original v1 table (which has no status or
 * featured columns). The first customers' listings must show either way.
 */
const BASE = "uploaded_rent_vehicles";
const BASE_COLUMNS =
  "id, created_at, type, make, model, year, seller_id, image_urls, fuel_type, with_driver, daily_rate, weekly_rate, monthly_rate, latitude, longitude, district, bumped_until, description, seat_count, manual_seller_name, manual_seller_phone";

/** Until when to skip the view after finding it missing (re-checked every 5 min). */
let baseUntil = 0;
const viewMissing = (e: { code?: string } | null) => !!e && (e.code === "PGRST205" || e.code === "42P01" || e.code === "42703");

function source(): { table: string; columns: string; v1: boolean } {
  return Date.now() < baseUntil
    ? { table: BASE, columns: BASE_COLUMNS, v1: true }
    : { table: VIEW, columns: COLUMNS + (Date.now() < driverModeUntil ? "" : DRIVER_MODE), v1: false };
}

function markViewMissing() {
  baseUntil = Date.now() + 5 * 60_000;
}

type Row = {
  id: string;
  created_at: string;
  type: string | null;
  make: string | null;
  model: string | null;
  year: number | null;
  seller_id: string | null;
  image_urls: string[] | null;
  fuel_type: string | null;
  with_driver: boolean | null;
  driver_mode?: string | null;
  daily_rate: number | null;
  weekly_rate: number | null;
  monthly_rate: number | null;
  latitude: number | null;
  longitude: number | null;
  district: string | null;
  bumped_until: string | null;
  featured_until?: string | null;
  boost_rank?: number | null;
  description: string | null;
  seat_count: number | null;
  manual_seller_name: string | null;
  manual_seller_phone: string | null;
};

export type Listing = {
  /** Which table it came from; vehicles keep the v1 table, items have their own. */
  kind: "vehicle" | "item";
  id: string;
  url: string;
  title: string;
  make: string;
  model: string;
  year: number | null;
  type: string;
  category: Category;
  district: District | null;
  districtName: string;
  dailyRate: number | null;
  weeklyRate: number | null;
  monthlyRate: number | null;
  fuel: string | null;
  seats: number | null;
  withDriver: boolean;
  /** self, driver, or both (owner offers either). */
  driverMode: DriverMode;
  images: string[];
  /** Bumped or featured right now. */
  boosted: boolean;
  featured: boolean;
  description: string;
  lat: number | null;
  lng: number | null;
  sellerId: string | null;
  manualSellerName: string | null;
  manualSellerPhone: string | null;
  createdAt: string;
  /** Items only. */
  town?: string | null;
  quantity?: number | null;
  delivery?: boolean;
  eventRate?: number | null;
  /** Set on "near me" results. */
  distanceKm?: number;
};

function toListing(r: Row): Listing {
  const make = (r.make ?? "").trim();
  const model = (r.model ?? "").trim();
  const category = categoryForType(r.type);
  const district = r.district ? getDistrict(slugify(r.district)) : null;
  // Listing URLs are always three segments. A row with an unknown district gets
  // "sri-lanka" in that slot; the city route redirects that bare path up to the
  // category portal.
  const base = district ? cityPath(category, district) : `/${category.slug}/sri-lanka`;

  const rank = liveRank(r);

  return {
    kind: "vehicle",
    id: r.id,
    url: `${base}/${listingSlug({ make, model, year: r.year, id: r.id })}`,
    title: [make, model, r.year].filter(Boolean).join(" ") || "Vehicle",
    make,
    model,
    year: r.year,
    type: r.type ?? "Vehicle",
    category,
    district,
    districtName: district?.name ?? r.district ?? "Sri Lanka",
    dailyRate: positive(r.daily_rate),
    weeklyRate: positive(r.weekly_rate),
    monthlyRate: positive(r.monthly_rate),
    fuel: r.fuel_type,
    seats: r.seat_count,
    withDriver: !!r.with_driver,
    driverMode: toDriverMode(r.driver_mode, r.with_driver),
    images: (r.image_urls ?? []).filter(isOwnStorageUrl),
    boosted: rank > 0,
    featured: rank === 2,
    description: (r.description ?? "").trim(),
    lat: r.latitude,
    lng: r.longitude,
    sellerId: r.seller_id,
    manualSellerName: r.manual_seller_name,
    manualSellerPhone: r.manual_seller_phone,
    createdAt: r.created_at,
  };
}

const positive = (n: number | null) => (typeof n === "number" && n > 0 ? n : null);

export type DriverMode = "self" | "driver" | "both";
export function toDriverMode(mode: string | null | undefined, withDriver: boolean | null | undefined): DriverMode {
  return mode === "both" || mode === "driver" || mode === "self" ? mode : withDriver ? "driver" : "self";
}
/** "Without driver", "With driver" or "With or without driver". */
export function driverLabel(mode: DriverMode, chauffeur = false) {
  if (mode === "both") return chauffeur ? "With or without chauffeur" : "With or without driver";
  if (mode === "driver") return chauffeur ? "With chauffeur" : "With driver";
  return "Without driver";
}


/** Escapes % _ and \ so user text is matched literally by ilike. */
function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, (c) => "\\" + c);
}

export type ListingQuery = {
  category?: Category | null;
  district?: District | null;
  /** Free text; reduced to letters, digits and spaces before use. */
  q?: string;
  withDriver?: boolean;
  maxDailyRate?: number;
  /** A business page: its owner's ads plus ads an admin attached to it. */
  business?: { id: string; ownerId: string | null };
  /** "latest": newest first, ignoring boosts (the home page's "Just listed"). */
  sort?: "latest";
  limit?: number;
  offset?: number;
};

/** A snapshot row: the public columns plus which business page the ad is attached to. */
type SnapRow = Row & { business_id?: string | null };

/** Until when to leave business_id out after finding it missing (re-checked every 5 min). */
let businessIdUntil = 0;

/**
 * Every active vehicle ad in one cached read (the whole table is small).
 *
 * Why: the site has a few dozen ads but hundreds of pages. One query per page
 * (list, ad, "similar", business link…) meant ~1,000 separate cached reads,
 * and each was fetched from the database again whenever anything changed and
 * crawlers walked the site. Now every public page filters this one copy, so a
 * change costs a handful of reads, not a thousand. Over SNAPSHOT_CAP ads it
 * returns null and every function falls back to its own database query.
 */
const getVehicleSnapshot = cache(async (): Promise<SnapRow[] | null> => {
  const supabase = createPublicClient();
  const run = () => {
    const src = source();
    const cols = src.v1 || Date.now() < businessIdUntil ? src.columns : src.columns + ", business_id";
    return supabase.from(src.table).select(cols).order("created_at", { ascending: false }).limit(SNAPSHOT_CAP + 1);
  };
  let res = await run();
  // Same self-healing as findListings: a column or view a migration hasn't
  // added yet is left out for five minutes instead of failing the page.
  for (let i = 0; i < 3 && res.error; i++) {
    const msg = res.error.message ?? "";
    if (/driver_mode/.test(msg)) driverModeUntil = Date.now() + 5 * 60_000;
    else if (/business_id/.test(msg)) businessIdUntil = Date.now() + 5 * 60_000;
    else if (viewMissing(res.error) && !source().v1) markViewMissing();
    else break;
    res = await run();
  }
  if (res.error || !res.data || res.data.length > SNAPSHOT_CAP) return null;
  return res.data as unknown as SnapRow[];
});

/** The same filters and order as the database query in findListings, applied to the snapshot. */
function matchVehicles(rows: SnapRow[], query: ListingQuery): SnapRow[] {
  const types = query.category && query.category.types.length ? new Set<string>(query.category.types) : null;
  const district = query.district?.name.toLowerCase();
  const max = query.maxDailyRate && query.maxDailyRate > 0 ? Math.floor(query.maxDailyRate) : null;
  const words = searchWords(query.q);
  const has = (v: string | null, w: string) => !!v && v.toLowerCase().includes(w);
  const biz = query.business;
  const hits = rows.filter(
    (r) =>
      (!types || (r.type !== null && types.has(r.type))) &&
      (!district || (r.district ?? "").toLowerCase() === district) &&
      (!query.withDriver || r.with_driver === true) &&
      (!biz || (!!r.business_id && r.business_id === biz.id) || (!!biz.ownerId && r.seller_id === biz.ownerId)) &&
      (max === null || (r.daily_rate !== null && r.daily_rate <= max)) &&
      (!words.length || words.some((w) => has(r.make, w) || has(r.model, w) || has(r.type, w))),
  );
  return query.sort === "latest" ? hits.sort(byNewest) : hits.sort((a, b) => liveRank(b) - liveRank(a) || byNewest(a, b));
}

/**
 * Which business page a vehicle ad is attached to: the id, null for none, or
 * undefined when the snapshot can't say (then the caller asks the database).
 */
export async function vehicleBusinessId(id: string): Promise<string | null | undefined> {
  const row = (await getVehicleSnapshot())?.find((r) => r.id === id);
  return row && row.business_id !== undefined ? row.business_id : undefined;
}

export async function findListings(
  query: ListingQuery,
): Promise<{ items: Listing[]; total: number }> {
  // Item categories live in their own table.
  if (query.category && query.category.kind === "item") return { items: [], total: 0 };

  const supabase = createPublicClient();
  const limit = Math.min(Math.max(query.limit ?? 24, 1), 60);
  const offset = Math.max(query.offset ?? 0, 0);

  const snapshot = await getVehicleSnapshot();
  // A business filter needs business_id; without it, ask the database.
  if (snapshot && !(query.business && snapshot.some((r) => r.business_id === undefined))) {
    const hits = matchVehicles(snapshot, query);
    // Past the last page: no results (as the database query answers it).
    if (offset > 0 && offset >= hits.length) return { items: [], total: 0 };
    return { items: hits.slice(offset, offset + limit).map(toListing), total: hits.length };
  }

  const run = () => {
    const src = source();
    let req = supabase.from(src.table).select(src.columns, { count: "exact" });

    if (query.category && query.category.types.length) {
      req = req.in("type", [...query.category.types]);
    }
    if (query.district) {
      req = req.ilike("district", escapeLike(query.district.name));
    }
    if (query.withDriver) req = req.eq("with_driver", true);
    if (query.business) {
      const uuid = /^[0-9a-f-]{36}$/i;
      const parts = uuid.test(query.business.id) ? [`business_id.eq.${query.business.id}`] : [];
      if (query.business.ownerId && uuid.test(query.business.ownerId)) parts.push(`seller_id.eq.${query.business.ownerId}`);
      if (!parts.length) return req.limit(0);
      req = req.or(parts.join(","));
    }
    if (query.maxDailyRate && query.maxDailyRate > 0) {
      req = req.lte("daily_rate", Math.floor(query.maxDailyRate));
    }

    // PostgREST's or() takes a filter *string*, so the text is cut down to
    // characters that cannot change the filter's structure before it goes in.
    const q = (query.q ?? "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").trim().slice(0, 40);
    if (q) {
      const words = q.split(/\s+/).slice(0, 3);
      req = req.or(
        words.flatMap((w) => [`make.ilike.%${w}%`, `model.ilike.%${w}%`, `type.ilike.%${w}%`]).join(","),
      );
    }

    const ordered =
      query.sort === "latest"
        ? req
        : src.v1
          ? req.order("bumped_until", { ascending: false, nullsFirst: false })
          : req.order("boost_rank", { ascending: false });
    return ordered.order("created_at", { ascending: false }).range(offset, offset + limit - 1);
  };

  let { data, count, error } = await run();
  // Before 20261211_driver_both.sql: read without driver_mode, don't fall back to v1.
  if (isDriverModeMissing(error)) {
    driverModeUntil = Date.now() + 5 * 60_000;
    ({ data, count, error } = await run());
  }
  if (viewMissing(error) && !source().v1) {
    markViewMissing();
    ({ data, count, error } = await run());
  }

  // A page number past the end of the results (an old "page 3" link): just
  // no results, not a fault.
  if (error && (error.code === "PGRST103" || /range not satisfiable/i.test(error.message))) {
    return { items: [], total: 0 };
  }
  if (error) {
    console.error("findListings failed:", error.message);
    reportProblem(`Listings couldn’t load: ${error.message}`, "data");
    return { items: [], total: 0 };
  }
  return { items: ((data ?? []) as unknown as Row[]).map(toListing), total: count ?? 0 };
}

/** One listing by id; cached per request so metadata and page share the query. */
export const getListing = cache(async (id: string): Promise<Listing | null> => {
  // From the snapshot when it's there; a brand-new ad the snapshot hasn't
  // caught yet (or an old link to a removed one) is checked in the database.
  const hit = (await getVehicleSnapshot())?.find((r) => r.id === id);
  if (hit) return toListing(hit);

  const supabase = createPublicClient();
  const run = () => {
    const src = source();
    return supabase.from(src.table).select(src.columns).eq("id", id).maybeSingle();
  };
  let { data, error } = await run();
  if (isDriverModeMissing(error)) {
    driverModeUntil = Date.now() + 5 * 60_000;
    ({ data, error } = await run());
  }
  if (viewMissing(error) && !source().v1) {
    markViewMissing();
    ({ data, error } = await run());
  }
  if (error || !data) return null;
  return toListing(data as unknown as Row);
});

export type OwnerContact = {
  name: string;
  phone: string | null;
  whatsapp: string | null;
  verified: boolean;
};

type OwnerRow = { id: string; full_name: string | null; phone: string | null; phoneWhatsapp: string | null; phone_verified: boolean | null };
const OWNER_COLUMNS = "id, full_name, phone, phoneWhatsapp, phone_verified";
/** Most owners read in one query (their ids go in the URL). */
const OWNER_CAP = 150;

/**
 * Contact details of everyone with an active ad, in one cached read: ad pages
 * used to look their owner up one query each.
 */
const getOwnerDirectory = cache(async (): Promise<Map<string, OwnerRow> | null> => {
  const [vehicles, items] = await Promise.all([getVehicleSnapshot(), getItemSnapshot()]);
  if (!vehicles || !items) return null;
  const ids = [...new Set([...vehicles.map((r) => r.seller_id), ...items.map((r) => r.owner_id)])]
    .filter((id): id is string => !!id && /^[0-9a-f-]{36}$/i.test(id))
    .sort();
  if (!ids.length) return new Map();
  if (ids.length > OWNER_CAP) return null;
  const { data, error } = await createPublicClient().from("profiles").select(OWNER_COLUMNS).in("id", ids);
  if (error || !data) return null;
  return new Map((data as OwnerRow[]).map((p) => [p.id, p]));
});

export const getOwnerContact = cache(async (l: Listing): Promise<OwnerContact> => {
  if (!l.sellerId) {
    return {
      name: l.manualSellerName || "Owner",
      phone: l.manualSellerPhone,
      whatsapp: l.manualSellerPhone,
      verified: false,
    };
  }
  let data: Omit<OwnerRow, "id"> | null | undefined = (await getOwnerDirectory())?.get(l.sellerId);
  if (!data) {
    ({ data } = await createPublicClient()
      .from("profiles")
      .select("full_name, phone, phoneWhatsapp, phone_verified")
      .eq("id", l.sellerId)
      .maybeSingle());
  }
  return {
    name: data?.full_name || "Owner",
    phone: data?.phone || null,
    whatsapp: data?.phoneWhatsapp || data?.phone || null,
    verified: !!data?.phone_verified,
  };
});

export type Inventory = {
  /** Listing count per category slug, per district slug. */
  counts: Map<string, Map<string, number>>;
  /** Lowest daily rate per category slug, per district slug ("" = all). */
  minRate: Map<string, Map<string, number>>;
  total: number;
};

/**
 * A narrow scan of every listing (type, district, rate), used to decide which
 * category × city pages exist, for price lines and for the sitemap. Small
 * enough to load whole; cached per request.
 */
/** One pre-totalled row: a vehicle type or item type, in one district. */
type StatRow = { kind: "vehicle" | "item"; key: string; section: string | null; district: string | null; n: number; min_rate: number | null };

/**
 * Counts and lowest daily price per category × district.
 *
 * Reads the listing_stats view (20261206 migration), which totals them in
 * the database — one row per type × district, however many ads exist. Until
 * that view exists it falls back to scanning the listings (type, district,
 * price only) and counting here.
 */
async function loadStats(): Promise<StatRow[]> {
  // Counted from the snapshots (the listing_stats view totals the same two
  // views), so the counts cost no read of their own.
  const [vehicleRows, itemRows] = await Promise.all([getVehicleSnapshot(), getItemSnapshot()]);
  if (vehicleRows && itemRows) {
    return [
      ...vehicleRows.map((r) => ({ kind: "vehicle" as const, key: r.type ?? "", section: null, district: r.district, n: 1, min_rate: r.daily_rate })),
      ...itemRows.map((r) => ({ kind: "item" as const, key: r.type_slug, section: r.section, district: r.district, n: 1, min_rate: r.price_daily })),
    ];
  }

  const supabase = createPublicClient();
  const view = await supabase.from("listing_stats").select("kind, key, section, district, n, min_rate").limit(20000);
  if (!view.error && view.data) return view.data as StatRow[];

  const run = () => supabase.from(source().table).select("type, district, daily_rate").limit(10000);
  let { data, error } = await run();
  if (viewMissing(error) && !source().v1) {
    markViewMissing();
    ({ data, error } = await run());
  }
  const vehicles = ((data ?? []) as Pick<Row, "type" | "district" | "daily_rate">[]).map((r) => ({
    kind: "vehicle" as const, key: r.type ?? "", section: null, district: r.district, n: 1, min_rate: r.daily_rate,
  }));
  const items = (await getItemInventoryRows()).map((r) => ({
    kind: "item" as const, key: r.type_slug, section: r.section, district: r.district, n: 1, min_rate: r.price_daily,
  }));
  return [...vehicles, ...items];
}

export const getInventory = cache(async (): Promise<Inventory> => {
  const rows = await loadStats();
  const counts = new Map<string, Map<string, number>>();
  const minRate = new Map<string, Map<string, number>>();

  const add = (cat: string, dist: string, n: number, rate: number | null) => {
    const c = counts.get(cat) ?? new Map<string, number>();
    c.set(dist, (c.get(dist) ?? 0) + n);
    counts.set(cat, c);
    if (rate) {
      const m = minRate.get(cat) ?? new Map<string, number>();
      m.set(dist, Math.min(m.get(dist) ?? Infinity, rate));
      minRate.set(cat, m);
    }
  };

  let total = 0;
  for (const r of rows) {
    const dist = r.district ? slugify(r.district) : "";
    const rate = positive(r.min_rate);
    total += r.n;
    // Vehicles count towards their portal, "all vehicles" and the section;
    // items towards their type and their section ("section:camping-gear").
    const keys =
      r.kind === "vehicle"
        ? [...new Set([categoryForType(r.key).slug, "vehicle-rent", "section:vehicles"])]
        : [r.key, `section:${r.section}`];
    for (const c of keys) {
      add(c, "", r.n, rate);
      if (dist) add(c, dist, r.n, rate);
    }
  }

  return { counts, minRate, total };
});

/** Listings in a whole section ("vehicles", "camping-gear"), optionally in one district. */
export function sectionCount(inv: Inventory, section: string, district?: District | null) {
  return inv.counts.get(`section:${section}`)?.get(district?.slug ?? "") ?? 0;
}

export function countFor(inv: Inventory, category: Category, district?: District | null) {
  return inv.counts.get(category.slug)?.get(district?.slug ?? "") ?? 0;
}

export function minRateFor(inv: Inventory, category: Category, district?: District | null) {
  return inv.minRate.get(category.slug)?.get(district?.slug ?? "") ?? null;
}

/** Districts that have at least one listing in this category, busiest first. */
export function districtsWithListings(inv: Inventory, category: Category): District[] {
  const c = inv.counts.get(category.slug);
  if (!c) return [];
  return DISTRICTS.filter((d) => (c.get(d.slug) ?? 0) > 0).sort(
    (a, b) => (c.get(b.slug) ?? 0) - (c.get(a.slug) ?? 0),
  );
}

export function formatRs(n: number | null | undefined): string {
  return typeof n === "number" ? `Rs ${n.toLocaleString("en-LK")}` : "Ask owner";
}

/** Sri Lankan numbers to the 94XXXXXXXXX form wa.me expects. */
export function toWhatsAppNumber(phone: string | null): string | null {
  if (!phone) return null;
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("94")) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = digits.slice(1);
  return digits.length === 9 ? `94${digits}` : null;
}
