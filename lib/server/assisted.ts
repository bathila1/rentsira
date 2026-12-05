import "server-only";
import { randomBytes } from "node:crypto";
import { createServiceClient } from "./supabase";
import { sendSms } from "./sms";
import { absoluteUrl } from "@/utils/seo";
import { categoryForType, cityPath, getDistrict, listingSlug, slugify } from "@/lib/catalog";

/**
 * Ads an admin posts for a customer.
 *
 * The ad waits as `awaiting_owner` until the customer taps the link we text
 * them and presses "Publish my ad" — that is their consent. A link scanner
 * that opens the page can't publish it: publishing needs the button (POST).
 * Links last 14 days; resending makes a fresh one.
 */

export const CONFIRM_DAYS = 14;

export const newConfirmToken = () => randomBytes(24).toString("base64url");
export const confirmUrl = (token: string) => absoluteUrl(`/confirm/${token}`);

/** "0771234567" → "94771234567", for wa.me links. */
export const waNumber = (phone07: string) => `94${phone07.replace(/^0/, "")}`;

export function confirmMessage(name: string | null, title: string, token: string) {
  const hi = name ? `Hi ${name.split(" ")[0]}, ` : "";
  return `${hi}renta.lk has prepared your ad for ${title}. Check it and tap Publish to put it live (free): ${confirmUrl(token)}`;
}

/** Texts the customer their confirmation link and records the outcome. */
export async function sendConfirmation(listingId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const db = createServiceClient();
  const { data: c } = await db
    .from("ad_confirmations")
    .select("id, phone, name, token, listing:uploaded_rent_vehicles(make, model, year, type)")
    .eq("listing_id", listingId)
    .maybeSingle();
  if (!c) return { ok: false, error: "No customer on this ad." };
  const l = (Array.isArray(c.listing) ? c.listing[0] : c.listing) as { make: string | null; model: string | null; year: number | null; type: string | null } | null;
  const title = [l?.make, l?.model, l?.year].filter(Boolean).join(" ") || l?.type || "your vehicle";

  const sent = await sendSms(c.phone, confirmMessage(c.name, title, c.token));
  await db
    .from("ad_confirmations")
    .update(sent.ok ? { sms_sent_at: new Date().toISOString(), sms_error: null } : { sms_error: sent.reason })
    .eq("id", c.id);
  if (!sent.ok) {
    const why = { not_configured: "SMS isn’t set up on the server", rejected: "the SMS service refused it", unreachable: "the SMS service couldn’t be reached" }[sent.reason];
    return { ok: false, error: `The ad is saved, but the text wasn’t sent (${why}). Send the link on WhatsApp instead.` };
  }
  return { ok: true };
}

type VehicleRow = { id: string; make: string | null; model: string | null; year: number | null; type: string | null; district: string | null };

/** Public path of a vehicle ad, from its raw row. */
export function vehiclePath(r: VehicleRow) {
  const category = categoryForType(r.type);
  const district = r.district ? getDistrict(slugify(r.district)) : null;
  const base = district ? cityPath(category, district) : `/${category.slug}/sri-lanka`;
  return `${base}/${listingSlug({ make: r.make ?? "", model: r.model ?? "", year: r.year, id: r.id })}`;
}

/**
 * Puts an awaiting ad live (customer tapped Publish, or an admin confirmed it
 * for them) and texts the customer the link to their live ad.
 */
export async function publishAssisted(listingId: string, by: "link" | "admin"): Promise<{ ok: true; path: string } | { ok: false; error: string }> {
  const db = createServiceClient();
  const { data: row } = await db
    .from("uploaded_rent_vehicles")
    .update({ status: "active", reject_reason: null })
    .eq("id", listingId)
    .eq("status", "awaiting_owner")
    .select("id, make, model, year, type, district")
    .maybeSingle();
  if (!row) return { ok: false, error: "This ad has already been published or removed." };

  const { data: c } = await db
    .from("ad_confirmations")
    .update({ confirmed_at: new Date().toISOString(), confirmed_by: by })
    .eq("listing_id", listingId)
    .select("phone")
    .maybeSingle();
  const path = vehiclePath(row);
  if (c?.phone) {
    await sendSms(
      c.phone,
      `Your renta.lk ad is live: ${absoluteUrl(path)} — To edit or pause it any time, sign up at renta.lk with this number.`,
    );
  }
  return { ok: true, path };
}

export async function declineAssisted(listingId: string) {
  const db = createServiceClient();
  await db
    .from("uploaded_rent_vehicles")
    .update({ status: "rejected", reject_reason: "Declined by the owner from the confirmation link." })
    .eq("id", listingId)
    .eq("status", "awaiting_owner");
  await db.from("ad_confirmations").update({ declined_at: new Date().toISOString() }).eq("listing_id", listingId);
}
