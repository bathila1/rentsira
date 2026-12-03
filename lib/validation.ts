import { z } from "zod";
import { CATEGORIES, DISTRICTS, SECTIONS } from "@/lib/catalog";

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

const districtNames = DISTRICTS.map((d) => d.name) as [string, ...string[]];
const thisYear = new Date().getFullYear();

const optionalRate = z
  .union([z.literal(""), z.coerce.number().int().min(100).max(10_000_000)])
  .transform((v) => (v === "" ? null : v));

export const listingSchema = z.object({
  type: z.enum(VEHICLE_TYPES),
  make: plain(40).pipe(z.string().min(2, "Enter the make")),
  model: plain(40).pipe(z.string().min(1, "Enter the model")),
  year: z.coerce.number().int().min(1950).max(thisYear + 1),
  fuel_type: z.enum(FUEL_TYPES),
  seat_count: z.coerce.number().int().min(1).max(80),
  with_driver: z.boolean(),
  district: z.enum(districtNames),
  daily_rate: z.coerce.number().int().min(100, "Enter a daily rate").max(10_000_000),
  weekly_rate: optionalRate,
  monthly_rate: optionalRate,
  description: plain(2000),
  latitude: z.number().min(5.8).max(10).nullable(),
  longitude: z.number().min(79.4).max(82).nullable(),
  image_urls: z.array(z.string().url().max(400)).min(1, "Add at least one photo").max(10),
});
export type ListingInput = z.input<typeof listingSchema>;

// ─── Item ads (everything that isn't a vehicle) ─────────────

const ITEM_SECTIONS = SECTIONS.filter((s) => s.slug !== "vehicles").map((s) => s.slug) as [string, ...string[]];

const optionalPrice = z
  .union([z.literal(""), z.coerce.number().int().min(50, "At least Rs 50").max(10_000_000)])
  .transform((v) => (v === "" ? null : v));

export const itemSchema = z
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
  })
  .superRefine((v, ctx) => {
    if (!v.type_slug && v.new_type.length < 3) {
      ctx.addIssue({ code: "custom", path: ["type_slug"], message: "Pick what you’re renting out, or add a new item type" });
    }
    if (!v.type_slug && /[^a-zA-Z0-9 &'-]/.test(v.new_type)) {
      ctx.addIssue({ code: "custom", path: ["new_type"], message: "Use letters and numbers only" });
    }
    if (v.price_daily === null && v.price_event === null) {
      ctx.addIssue({ code: "custom", path: ["price_daily"], message: "Add a price per day or per event" });
    }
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

export const enquirySchema = z
  .object({
    listing_id: z.string().uuid().nullable(),
    category: z.enum(CATEGORIES.map((c) => c.slug) as [string, ...string[]]).nullable(),
    pickup_date: isoDate,
    pickup_time: time,
    return_date: isoDate,
    return_time: time,
    district: z.enum(districtNames),
    pickup_location: plain(80).pipe(z.string().min(2, "Where should you be picked up?")),
    with_driver: z.boolean(),
    passengers: z.coerce.number().int().min(1).max(80),
    purpose: z.enum(PURPOSES),
    wedding_hours: z.coerce.number().int().min(1).max(24).nullable(),
    decoration: z.boolean(),
    renter_name: plain(80).pipe(z.string().min(2, "Enter your name")),
    renter_phone: slMobile,
    whatsapp_same: z.boolean(),
    whatsapp: z.union([z.literal(""), slMobile]),
    residency: z.enum(["Sri Lankan resident", "Foreign national"]),
    licence: z.enum(LICENCE_TYPES).nullable(),
    notes: plain(500),
    agree_documents: z.literal(true, { errorMap: () => ({ message: "Please confirm" }) }),
    agree_terms: z.literal(true, { errorMap: () => ({ message: "Please confirm" }) }),
    code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code"),
    turnstile: z.string().max(2048).optional(),
  })
  .superRefine((v, ctx) => {
    const today = new Date().toISOString().slice(0, 10);
    if (v.pickup_date < today) ctx.addIssue({ code: "custom", path: ["pickup_date"], message: "Pick a future date" });
    if (v.return_date < v.pickup_date) ctx.addIssue({ code: "custom", path: ["return_date"], message: "Return must be after pickup" });
    if (!v.with_driver && !v.licence) ctx.addIssue({ code: "custom", path: ["licence"], message: "Which licence do you hold?" });
  });
export type EnquiryInput = z.input<typeof enquirySchema>;

/** First error per field, for showing next to inputs. */
export function fieldErrors(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = issue.path.join(".") || "_";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
