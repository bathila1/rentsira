/**
 * The v2 catalog: what can be rented, where, and the URL for each.
 *
 * Every public URL on the site is built from these lists, and every slug that
 * arrives in a URL is resolved against them — never interpolated into a query
 * directly — so a visitor cannot make a page say or query arbitrary text.
 */

export type Category = {
  slug: string;
  /** "Car" — used in "Car for Rent in Kandy". */
  noun: string;
  /** "Cars" — used in headings and navigation. */
  plural: string;
  /** Values of `uploaded_rent_vehicles.type` that belong here. Empty = all. */
  types: readonly string[];
  /** One line for portal headers and cards. */
  tagline: string;
  /** Extra spellings people type. Matched with hyphens removed. */
  synonyms: readonly string[];
  /** Icon key, see components/site/Icon.tsx. */
  icon: string;
  /** Shown in the main navigation and on the home category rail. */
  featured: boolean;
};

export const CATEGORIES: readonly Category[] = [
  {
    slug: "car-rent",
    noun: "Car",
    plural: "Cars",
    types: ["Car"],
    tagline: "Sedans, hatchbacks and hybrids — self-drive or with a driver.",
    synonyms: ["carrent", "carforrent", "carsforrent", "rentcar", "rentacar", "carhire", "hirecar", "carrental", "carrentals", "cars", "car"],
    icon: "car",
    featured: true,
  },
  {
    slug: "van-rent",
    noun: "Van",
    plural: "Vans",
    types: ["Van"],
    tagline: "KDH, Caravan and family vans for tours, trips and airport runs.",
    synonyms: ["vanrent", "vanforrent", "vansforrent", "rentvan", "rentavan", "vanhire", "vanrental", "kdhrent", "kdhforrent", "vans", "van"],
    icon: "van",
    featured: true,
  },
  {
    slug: "wedding-car-rent",
    noun: "Wedding Car",
    plural: "Wedding Cars",
    types: ["Wedding Hire"],
    tagline: "Decorated luxury and classic cars, with a chauffeur.",
    synonyms: ["weddingcarrent", "weddingcarforrent", "weddingcarsforrent", "weddingcar", "weddingcars", "weddingcarhire", "weddinghire", "rentweddingcar", "weddingcarrental", "bridalcar"],
    icon: "wedding",
    featured: true,
  },
  {
    slug: "bus-rent",
    noun: "Bus",
    plural: "Buses",
    types: ["Bus"],
    tagline: "Coaches and minibuses for staff transport, pilgrimages and groups.",
    synonyms: ["busrent", "busforrent", "rentbus", "bushire", "busrental", "buses", "bus"],
    icon: "bus",
    featured: true,
  },
  {
    slug: "bike-rent",
    noun: "Bike",
    plural: "Bikes",
    types: ["Bike"],
    tagline: "Scooters and motorbikes for getting around town.",
    synonyms: ["bikerent", "bikeforrent", "rentbike", "motorbikerent", "bikehire", "scooterrent", "bikes", "bike"],
    icon: "bike",
    featured: true,
  },
  {
    slug: "tuk-tuk-rent",
    noun: "Tuk-Tuk",
    plural: "Tuk-Tuks",
    types: ["3wheel"],
    tagline: "Three-wheelers to drive yourself or hire with a driver.",
    synonyms: ["tuktukrent", "tuktukforrent", "renttuktuk", "threewheelrent", "threewheelerrent", "3wheelrent", "tuktuk"],
    icon: "tuk",
    featured: true,
  },
  {
    slug: "lorry-rent",
    noun: "Lorry",
    plural: "Lorries",
    types: ["Lorry", "Truck"],
    tagline: "Lorries and trucks for moving house and goods.",
    synonyms: ["lorryrent", "lorryforrent", "rentlorry", "lorryhire", "truckrent", "truckforrent", "truckhire", "lorry", "truck"],
    icon: "lorry",
    featured: false,
  },
  {
    slug: "vehicle-rent",
    noun: "Vehicle",
    plural: "Vehicles",
    types: [],
    tagline: "Every vehicle on renta.lk, from tuk-tuks to coaches.",
    synonyms: ["vehiclerent", "vehicleforrent", "vehiclesforrent", "rentvehicle", "vehiclehire", "vehiclerental", "rent", "hire"],
    icon: "grid",
    featured: false,
  },
] as const;

/** The catch-all category: listings whose type has no dedicated portal live here. */
export const ALL_VEHICLES = CATEGORIES.find((c) => c.slug === "vehicle-rent")!;

export type District = { slug: string; name: string };

const DISTRICT_NAMES = [
  "Ampara", "Anuradhapura", "Badulla", "Batticaloa", "Colombo", "Galle",
  "Gampaha", "Hambantota", "Jaffna", "Kalutara", "Kandy", "Kegalle",
  "Kilinochchi", "Kurunegala", "Mannar", "Matale", "Matara", "Moneragala",
  "Mullaitivu", "Nuwara Eliya", "Polonnaruwa", "Puttalam", "Ratnapura",
  "Trincomalee", "Vavuniya",
] as const;

export const DISTRICTS: readonly District[] = DISTRICT_NAMES.map((name) => ({
  name,
  slug: slugify(name),
}));

/** Districts shown first on the home page; the busiest rental areas. */
export const POPULAR_DISTRICTS = ["colombo", "gampaha", "kandy", "kurunegala", "galle", "matara"];

/**
 * Towns people search for by name, mapped to their district. Only used to
 * redirect a typed URL like /carrentnegombo to a real page.
 */
const TOWN_TO_DISTRICT: Record<string, string> = {
  negombo: "gampaha", kadawatha: "gampaha", jaela: "gampaha", wattala: "gampaha", kiribathgoda: "gampaha",
  moratuwa: "colombo", dehiwala: "colombo", nugegoda: "colombo", maharagama: "colombo", homagama: "colombo",
  panadura: "kalutara", horana: "kalutara", beruwala: "kalutara",
  hikkaduwa: "galle", unawatuna: "galle", bentota: "galle", ambalangoda: "galle",
  mirissa: "matara", weligama: "matara",
  ella: "badulla", bandarawela: "badulla",
  sigiriya: "matale", dambulla: "matale",
  kuliyapitiya: "kurunegala",
  chilaw: "puttalam", kalpitiya: "puttalam",
  peradeniya: "kandy", katugastota: "kandy",
  monaragala: "moneragala", nuwaraeliya: "nuwara-eliya",
};

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const compact = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

export function getCategory(slug: string): Category | null {
  return CATEGORIES.find((c) => c.slug === slug) ?? null;
}

export function getDistrict(slug: string): District | null {
  return DISTRICTS.find((d) => d.slug === slug) ?? null;
}

/** Districts matched by name or a known alias, after hyphens are removed. */
function districtFromCompact(value: string): District | null {
  if (!value) return null;
  const direct = DISTRICTS.find((d) => compact(d.name) === value);
  if (direct) return direct;
  const town = TOWN_TO_DISTRICT[value];
  return town ? getDistrict(town) : null;
}

/** Which category a listing with this `type` belongs to. */
export function categoryForType(type: string | null | undefined): Category {
  const t = (type ?? "").toLowerCase();
  return (
    CATEGORIES.find((c) => c.types.some((x) => x.toLowerCase() === t)) ??
    ALL_VEHICLES
  );
}

// Longest first, so "weddingcarrent" is tried before "carrent".
const SYNONYM_INDEX: { key: string; category: Category }[] = CATEGORIES.flatMap(
  (category) =>
    [compact(category.slug), ...category.synonyms].map((key) => ({ key, category })),
).sort((a, b) => b.key.length - a.key.length);

const CONNECTORS = /^(in|at|near)|(in|at|near)$/g;

/**
 * Resolves a one-segment URL that is not a canonical page.
 *
 *   carforrent          → { category: car-rent }
 *   carrentkurunegala   → { category: car-rent, district: kurunegala }
 *   kurunegalarentcar   → same
 *   car-rent-in-kandy   → { category: car-rent, district: kandy }
 *   negombo             → { category: vehicle-rent, district: gampaha }
 *
 * Returns null for anything else, which the caller turns into a 404. The
 * result is only ever used to build a redirect to a canonical URL — these
 * spellings never render pages of their own (that would be duplicate content).
 */
export function resolveAlias(
  segment: string,
): { category: Category; district: District | null } | null {
  const value = compact(decodeURIComponentSafe(segment));
  if (!value || value.length > 60) return null;

  for (const { key, category } of SYNONYM_INDEX) {
    if (value === key) return { category, district: null };
  }

  for (const { key, category } of SYNONYM_INDEX) {
    if (value.startsWith(key)) {
      const district = districtFromCompact(value.slice(key.length).replace(CONNECTORS, ""));
      if (district) return { category, district };
    }
    if (value.endsWith(key)) {
      const district = districtFromCompact(value.slice(0, -key.length).replace(CONNECTORS, ""));
      if (district) return { category, district };
    }
  }

  const district = districtFromCompact(value);
  if (district) return { category: ALL_VEHICLES, district };

  return null;
}

function decodeURIComponentSafe(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

// ─── URL builders ───────────────────────────────────────────

export const categoryPath = (c: Category) => `/${c.slug}`;
export const cityPath = (c: Category, d: District) => `/${c.slug}/${d.slug}`;

/** Matches the UUID at the end of a listing slug. */
const LISTING_ID = /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

export function listingSlug(l: { make: string; model: string; year: number | null; id: string }) {
  const words = slugify(`${l.make} ${l.model} ${l.year ?? ""}`) || "vehicle";
  return `${words}-${l.id}`;
}

export function listingIdFromSlug(slug: string): string | null {
  return slug.match(LISTING_ID)?.[1]?.toLowerCase() ?? null;
}

/**
 * Below this many listings a category × city page is still shown to people
 * but marked noindex, so empty pages do not count against the domain.
 * Kept at 1 while the catalogue is small; raise it as listings grow.
 */
export const MIN_LISTINGS_TO_INDEX = 1;
