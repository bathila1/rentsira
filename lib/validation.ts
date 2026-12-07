import { z } from "zod";
import { CATEGORIES, DISTRICTS, SECTIONS } from "@/lib/catalog";
import { todayLK } from "@/lib/time";

/**
 * Input rules shared by forms (instant feedback) and server actions (the
 * real check). The server always re-validates: anything from the browser can
 * be forged.
 */

/** Sri Lankan mobile → 07XXXXXXXX, or a validation error. */
export const slMobile = z
  .string()
  .trim()
  .transform((v, ctx) => {
    let d = v.replace(/[\s\-()]/g, "");
    if (/[^\d+]/.test(d)) {
      ctx.addIssue({ code: "custom", message: "Enter a Sri Lankan mobile number" });
      return z.NEVER;
    }
    d = d.replace(/^\+/, "");
    if (d.startsWith("94")) d = d.slice(2);
    if (d.startsWith("0")) d = d.slice(1);
    if (!/^7[01245678]\d{7}$/.test(d)) {
      ctx.addIssue({ code: "custom", message: "Enter a Sri Lankan mobile number, like 077 123 4567" });
      return z.NEVER;
    }
    return `0${d}`;
  });

/** Plain text only: control characters stripped, length capped. */
const plain = (max: number) =>
  z
    .string()
    .transform((v) => v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim())
    .pipe(z.string().max(max));

export const VEHICLE_TYPES = ["Car", "Van", "Wedding Hire", "Bus", "Bike", "3wheel", "Lorry", "Truck", "Trailer", "Other"] as const;
export const FUEL_TYPES = ["Petrol", "Diesel", "Hybrid", "Electric"] as const;
/** Self-drive, with a driver, or the owner offers both. */
export const DRIVER_MODES = ["self", "driver", "both"] as const;

const districtNames = DISTRICTS.map((d) => d.name) as [string, ...string[]];
const thisYear = new Date().getFullYear();

const optionalRate = z
  .union([z.literal(""), z.coerce.number().int().min(100).max(10_000_000)])
  .transform((v) => (v === "" ? null : v));

export const listingSchema = z.object({
  type: z.enum(VEHICLE_TYPES, { errorMap: () => ({ message: "Choose the vehicle type" }) }),
  make: plain(40).pipe(z.string().min(2, "Enter the make")),
  model: plain(40).pipe(z.string().min(1, "Enter the model")),
  // No longer asked when posting (renters don't need them); kept as-is on
  // older ads that have them.
  year: z
    .union([z.literal(""), z.null(), z.undefined(), z.coerce.number().int().min(1950).max(thisYear + 1)])
    .transform((v) => (typeof v === "number" ? v : null)),
  fuel_type: z
    .union([z.literal(""), z.null(), z.undefined(), z.enum(FUEL_TYPES)])
    .transform((v) => (v ? v : null)),
  seat_count: z.coerce.number().int().min(1).max(80),
  with_driver: z.boolean(),
  driver_mode: z.enum(DRIVER_MODES).optional(),
  district: z.enum(districtNames, { errorMap: () => ({ message: "Choose your district" }) }),
  daily_rate: z.coerce.number().int().min(100, "Enter a daily rate").max(10_000_000),
  weekly_rate: optionalRate,
  monthly_rate: optionalRate,
  description: plain(2000),
  latitude: z.number().min(5.8).max(10).nullable(),
  longitude: z.number().min(79.4).max(82).nullable(),
  image_urls: z.array(z.string().url().max(400)).min(1, "Add at least one photo").max(10),
});
export type ListingInput = z.input<typeof listingSchema>;

/**
 * The row to store: driver_mode decides, and with_driver follows it (true
 * for "driver" and "both"), since searches for a driver filter on it.
 */
export function vehicleRow<T extends { with_driver: boolean; driver_mode?: (typeof DRIVER_MODES)[number] }>(v: T) {
  const driver_mode = v.driver_mode ?? (v.with_driver ? "driver" : "self");
  return { ...v, driver_mode, with_driver: driver_mode !== "self" };
}

/** Before 20261211_driver_both.sql the column doesn't exist: save without it. */
export const missingDriverMode = (e: { message?: string } | null | undefined) => !!e && /driver_mode/.test(e.message ?? "");

// ─── Item ads (everything that isn't a vehicle) ─────────────

const ITEM_SECTIONS = SECTIONS.filter((s) => s.slug !== "vehicles").map((s) => s.slug) as [string, ...string[]];

const optionalPrice = z
  .union([z.literal(""), z.coerce.number().int().min(50, "At least Rs 50").max(10_000_000)])
  .transform((v) => (v === "" ? null : v));

export const itemBase = z
  .object({
    section: z.enum(ITEM_SECTIONS, { errorMap: () => ({ message: "Pick a category" }) }),
    /** A known type slug, or "" when the owner suggests a new one. */
    type_slug: z.union([z.literal(""), z.string().regex(/^[a-z0-9-]{3,60}$/)]),
    new_type: plain(40),
    title: plain(80).pipe(z.string().min(3, "Give your ad a short title")),
    description: plain(1500),
    district: z.enum(districtNames, { errorMap: () => ({ message: "Choose your district" }) }),
    town: plain(40),
    price_daily: optionalPrice,
    price_weekly: optionalPrice,
    price_event: optionalPrice,
    quantity: z.coerce.number().int().min(1).max(999),
    delivery: z.boolean(),
    image_urls: z.array(z.string().url().max(400)).min(1, "Add at least one photo").max(10),
    latitude: z.number().min(5.8).max(10).nullable().default(null),
    longitude: z.number().min(79.4).max(82).nullable().default(null),
  });

const blank = (x: unknown) => x === null || x === undefined || x === "";

/**
 * Rules that involve more than one field. A plain function (not only a Zod
 * refinement) so each form step can run them on its own: Zod skips
 * refinements until *every* field in the form is valid, which used to let
 * step 1 pass and then bounce people back from the final submit.
 */
export function itemRuleErrors(v: { type_slug?: unknown; new_type?: unknown; price_daily?: unknown; price_event?: unknown }) {
  const out: Record<string, string> = {};
  const newType = String(v.new_type ?? "").trim();
  if (blank(v.type_slug) && newType.length < 3) out.type_slug = "Pick what you’re renting out, or add a new item type";
  if (blank(v.type_slug) && /[^a-zA-Z0-9 &'-]/.test(newType)) out.new_type = "Use letters and numbers only";
  if (blank(v.price_daily) && blank(v.price_event)) out.price_daily = "Add a price per day or per event";
  return out;
}

export const itemSchema = itemBase.superRefine((v, ctx) => {
  for (const [path, message] of Object.entries(itemRuleErrors(v))) ctx.addIssue({ code: "custom", path: [path], message });
});
export type ItemInput = z.input<typeof itemSchema>;

export const profileSchema = z.object({
  full_name: plain(80).pipe(z.string().min(2, "Enter your name")),
  phone: slMobile,
  phoneWhatsapp: z.union([z.literal(""), slMobile]),
});

export const PURPOSES = ["Personal", "Wedding", "Airport transfer", "Tour", "Business", "Event", "Other"] as const;
export const LICENCE_TYPES = ["Sri Lankan licence", "IDP + AA Ceylon permit", "Foreign licence only"] as const;

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date");
const time = z.string().regex(/^\d{2}:\d{2}$/).or(z.literal(""));

export const enquiryBase = z
  .object({
    listing_id: z.string().uuid().nullable(),
    category: z.enum(CATEGORIES.map((c) => c.slug) as [string, ...string[]], { errorMap: () => ({ message: "Choose what you need" }) }).nullable(),
    pickup_date: isoDate,
    pickup_time: time,
    return_date: isoDate,
    return_time: time,
    district: z.enum(districtNames, { errorMap: () => ({ message: "Choose the district" }) }),
    pickup_location: plain(80).pipe(z.string().min(2, "Where should you be picked up?")),
    with_driver: z.boolean(),
    passengers: z.coerce.number().int().min(1).max(80),
    purpose: z.enum(PURPOSES, { errorMap: () => ({ message: "Choose what it’s for" }) }),
    wedding_hours: z.coerce.number().int().min(1).max(24).nullable(),
    decoration: z.boolean(),
    renter_name: plain(80).pipe(z.string().min(2, "Enter your name")),
    renter_phone: slMobile,
    whatsapp_same: z.boolean(),
    whatsapp: z.union([z.literal(""), slMobile]),
    residency: z.enum(["Sri Lankan resident", "Foreign national"], { errorMap: () => ({ message: "Choose one" }) }),
    licence: z.enum(LICENCE_TYPES, { errorMap: () => ({ message: "Which licence do you hold?" }) }).nullable(),
    notes: plain(500),
    agree_documents: z.literal(true, { errorMap: () => ({ message: "Please confirm" }) }),
    agree_terms: z.literal(true, { errorMap: () => ({ message: "Please confirm" }) }),
    code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code"),
    turnstile: z.string().max(2048).optional(),
  });

/** Cross-field enquiry rules, runnable per step (see itemRuleErrors). */
export function enquiryRuleErrors(v: { pickup_date?: unknown; return_date?: unknown; with_driver?: unknown; licence?: unknown }) {
  const out: Record<string, string> = {};
  const today = todayLK();
  const pick = String(v.pickup_date ?? "");
  const ret = String(v.return_date ?? "");
  if (pick && pick < today) out.pickup_date = "Pick a future date";
  if (pick && ret && ret < pick) out.return_date = "Return must be after pickup";
  if (!v.with_driver && blank(v.licence)) out.licence = "Which licence do you hold?";
  return out;
}

export const enquirySchema = enquiryBase.superRefine((v, ctx) => {
  for (const [path, message] of Object.entries(enquiryRuleErrors(v))) ctx.addIssue({ code: "custom", path: [path], message });
});
export type EnquiryInput = z.input<typeof enquirySchema>;

/**
 * Errors for one step of a multi-step form: field rules from the base schema
 * plus the cross-field rules, limited to that step's fields. Next only moves
 * on when this is empty, so the final submit never sends people back.
 */
export function stepFieldErrors(
  base: z.ZodTypeAny,
  rules: (v: Record<string, unknown>) => Record<string, string>,
  values: Record<string, unknown>,
  fields: readonly string[],
): Record<string, string> {
  const parsed = base.safeParse(values);
  const all = { ...(parsed.success ? {} : fieldErrors(parsed.error)), ...rules(values) };
  return Object.fromEntries(Object.entries(all).filter(([k]) => fields.includes(k)));
}

/** First error per field, for showing next to inputs. */
export function fieldErrors(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = issue.path.join(".") || "_";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

/** A business page (/b/<slug>). Photos are checked to be ours on the server. */
export const businessSchema = z.object({
  name: plain(80).pipe(z.string().min(2, "Enter the business name")),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$/, "3–60 letters, numbers or dashes"),
  tagline: plain(120),
  about: plain(2000),
  logo_url: z.union([z.literal(""), z.string().url().max(500)]),
  cover_url: z.union([z.literal(""), z.string().url().max(500)]),
  phone: slMobile,
  whatsapp: z.union([z.literal(""), slMobile]),
  district: plain(40).pipe(z.string().min(1, "Choose a district")),
  address: plain(200),
});
export type BusinessInput = z.input<typeof businessSchema>;

/** "Rent a Car PVT Ltd" → "rent-a-car-pvt-ltd" */
export function businessSlug(name: string) {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
}
