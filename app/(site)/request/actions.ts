"use server";

import { randomInt } from "node:crypto";
import { createServiceClient } from "@/lib/server/supabase";
import { issueOtp, verifyOtp } from "@/lib/server/otp";
import { clientIp, hashIp } from "@/lib/server/request";
import { rateLimit, tooManyMessage } from "@/lib/server/ratelimit";
import { verifyTurnstile } from "@/lib/server/turnstile";
import { sendSms } from "@/lib/server/sms";
import { getListing } from "@/lib/listings";
import { enquirySchema, fieldErrors, slMobile, type EnquiryInput } from "@/lib/validation";

type Result<T = unknown> = { ok: true; data?: T } | { ok: false; error: string; fields?: Record<string, string> };

export async function sendRequestCode(phoneRaw: string, turnstile?: string): Promise<Result> {
  const ip = await clientIp();
  if (!(await verifyTurnstile(turnstile, ip))) return { ok: false, error: "Please complete the security check." };
  const phone = slMobile.safeParse(phoneRaw);
  if (!phone.success) return { ok: false, error: phone.error.issues[0].message, fields: { renter_phone: phone.error.issues[0].message } };
  return issueOtp({ phone: phone.data, purpose: "enquiry", ipHash: hashIp(ip) });
}

const REF_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const refCode = () => "RN-" + Array.from({ length: 6 }, () => REF_ALPHABET[randomInt(0, REF_ALPHABET.length)]).join("");

export async function submitRequest(input: EnquiryInput): Promise<Result<{ ref: string; ownerPhone: string | null }>> {
  const ip = await clientIp();
  const ipHash = hashIp(ip);
  const perIp = await rateLimit(`enquiry:ip:${ipHash}`, 5, 60 * 60);
  if (!perIp.ok) return { ok: false, error: tooManyMessage(perIp.retryAfter) };

  const parsed = enquirySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the highlighted fields.", fields: fieldErrors(parsed.error) };
  const v = parsed.data;

  const perPhone = await rateLimit(`enquiry:phone:${v.renter_phone}`, 5, 24 * 60 * 60);
  if (!perPhone.ok) return { ok: false, error: tooManyMessage(perPhone.retryAfter) };

  const otp = await verifyOtp({ phone: v.renter_phone, purpose: "enquiry", code: v.code });
  if (!otp.ok) return { ok: false, error: otp.error, fields: { code: otp.error } };

  // Resolve the listing on the server — the owner is never taken from the form.
  const listing = v.listing_id ? await getListing(v.listing_id) : null;
  if (v.listing_id && !listing) return { ok: false, error: "That listing is no longer available." };

  const db = createServiceClient();
  let ownerPhone: string | null = null;
  if (listing?.sellerId) {
    const { data } = await db.from("profiles").select("phone").eq("id", listing.sellerId).maybeSingle();
    ownerPhone = data?.phone ?? null;
  }

  const ref = refCode();
  const payload = {
    vehicle: listing?.title ?? null,
    category: listing?.category.slug ?? v.category,
    pickup_date: v.pickup_date,
    pickup_time: v.pickup_time,
    return_date: v.return_date,
    return_time: v.return_time,
    district: v.district,
    pickup_location: v.pickup_location,
    with_driver: v.with_driver,
    passengers: v.passengers,
    purpose: v.purpose,
    wedding_hours: v.purpose === "Wedding" ? v.wedding_hours : null,
    decoration: v.purpose === "Wedding" ? v.decoration : false,
    whatsapp: v.whatsapp_same ? v.renter_phone : v.whatsapp || v.renter_phone,
    residency: v.residency,
    licence: v.with_driver ? null : v.licence,
    notes: v.notes,
  };

  const { error } = await db.from("enquiries").insert({
    ref_code: ref,
    listing_id: listing?.id ?? null,
    owner_id: listing?.sellerId ?? null,
    renter_name: v.renter_name,
    renter_phone: v.renter_phone,
    phone_verified: true,
    payload,
    ip_hash: ipHash,
  });
  if (error) {
    console.error("enquiry insert failed:", error.message);
    return { ok: false, error: "Couldn’t send your request. Please try again." };
  }

  // Tell the owner. Short and free of renter details beyond the name, since
  // SMS is not a private channel.
  if (ownerPhone) {
    const phone = slMobile.safeParse(ownerPhone);
    if (phone.success) {
      await sendSms(
        phone.data,
        `renta.lk: New request ${ref} for your ${listing!.title} from ${v.renter_name.split(" ")[0]} (${v.pickup_date}). See it at renta.lk/dashboard/enquiries`,
      );
    }
  }

  return { ok: true, data: { ref, ownerPhone: listing ? ownerPhone : null } };
}
