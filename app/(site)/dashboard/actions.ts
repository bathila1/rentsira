"use server";

import { refreshPublicData } from "@/lib/server/refresh";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/server/auth";
import { createServiceClient, createUserClient, ownerPhotoPrefix, PHOTO_BUCKET } from "@/lib/server/supabase";
import { rateLimit, tooManyMessage } from "@/lib/server/ratelimit";
import { notifyAdmins } from "@/lib/server/notify";
import { issueOtp, verifyOtp } from "@/lib/server/otp";
import { clientIp, hashIp } from "@/lib/server/request";
import { fieldErrors, listingSchema, missingDriverMode, profileSchema, vehicleRow, type ListingInput } from "@/lib/validation";

/**
 * Owner actions. Each one: re-checks the session, validates input, rate
 * limits, and only touches rows the caller owns — the database's row level
 * security and triggers enforce the same rules a second time underneath.
 */

type Result<T = unknown> = { ok: true; data?: T } | { ok: false; error: string; fields?: Record<string, string> };

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function refreshPublic() {
  // Listing changes affect home, portals, city pages and the sitemap.
  refreshPublicData();
}

// ─── Photos ─────────────────────────────────────────────────

const MAX_UPLOAD = 6 * 1024 * 1024;

function sniffImage(buf: Buffer): boolean {
  const hex = buf.subarray(0, 12).toString("hex");
  return (
    hex.startsWith("ffd8ff") || // JPEG
    hex.startsWith("89504e47") || // PNG
    (hex.startsWith("52494646") && hex.slice(16, 24) === "57454250") // WEBP
  );
}

export async function uploadPhoto(formData: FormData): Promise<Result<{ url: string }>> {
  const { user } = await requireUser();
  const limit = await rateLimit(`photo:${user.id}`, 60, 60 * 60);
  if (!limit.ok) return { ok: false, error: tooManyMessage(limit.retryAfter) };

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Choose a photo." };
  if (file.size > MAX_UPLOAD) return { ok: false, error: "That photo is too large (max 6 MB)." };

  const input = Buffer.from(await file.arrayBuffer());
  if (!sniffImage(input)) return { ok: false, error: "Use a JPG, PNG or WEBP photo." };

  // Re-encode on the server too: this normalises orientation, caps the size,
  // strips every bit of metadata (EXIF GPS included) and neutralises any
  // payload hidden in the original file.
  let output: Buffer;
  try {
    output = await sharp(input, { limitInputPixels: 40_000_000 })
      .rotate()
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();
  } catch {
    return { ok: false, error: "We couldn’t read that photo." };
  }

  const path = `${user.id}/${randomUUID()}.webp`;
  const supabase = await createUserClient();
  const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(path, output, {
    contentType: "image/webp",
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) return { ok: false, error: "Upload failed. Please try again." };

  return { ok: true, data: { url: supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl } };
}

// ─── Listings ───────────────────────────────────────────────

export async function saveListing(id: string | null, input: ListingInput): Promise<Result<{ id: string; pending: boolean }>> {
  const { user } = await requireUser();
  const limit = await rateLimit(`listing-save:${user.id}`, 30, 60 * 60);
  if (!limit.ok) return { ok: false, error: tooManyMessage(limit.retryAfter) };

  const parsed = listingSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the highlighted fields.", fields: fieldErrors(parsed.error) };
  const v = parsed.data;

  const row: Record<string, unknown> = vehicleRow(v);
  const supabase = await createUserClient();

  // Photos must be ones this owner uploaded — or already on this ad (an ad we
  // posted for them keeps the photos we uploaded) — never someone else's URLs.
  const prefix = ownerPhotoPrefix(user.id);
  let current: string[] = [];
  if (id && uuid.test(id)) {
    const { data: own } = await supabase.from("uploaded_rent_vehicles").select("image_urls").eq("id", id).eq("seller_id", user.id).maybeSingle();
    current = (own?.image_urls as string[] | null) ?? [];
  }
  if (!v.image_urls.every((u) => u.startsWith(prefix) || current.includes(u))) {
    return { ok: false, error: "One of the photos isn’t yours. Remove it and upload again." };
  }

  if (id) {
    if (!uuid.test(id)) return { ok: false, error: "Listing not found." };
    const update = () => supabase.from("uploaded_rent_vehicles").update(row).eq("id", id).eq("seller_id", user.id).select("*").maybeSingle();
    let { data, error } = await update();
    if (missingDriverMode(error)) {
      delete row.driver_mode;
      ({ data, error } = await update());
    }
    if (error || !data) return { ok: false, error: "Couldn’t save that listing." };
    refreshPublic();
    return { ok: true, data: { id, pending: data.status === "pending_review" } };
  }

  // Free-plan cap, so the site can't be flooded from one account.
  const { count } = await supabase
    .from("uploaded_rent_vehicles")
    .select("id", { count: "exact", head: true })
    .eq("seller_id", user.id);
  if ((count ?? 0) >= Number(process.env.MAX_LISTINGS_PER_OWNER || 20)) {
    return { ok: false, error: "You’ve reached the listing limit for your account. Contact us to raise it." };
  }

  const insert = () => supabase.from("uploaded_rent_vehicles").insert({ ...row, seller_id: user.id }).select("*").single();
  let { data, error } = await insert();
  if (missingDriverMode(error)) {
    delete row.driver_mode;
    ({ data, error } = await insert());
  }
  if (error || !data) return { ok: false, error: "Couldn’t create the listing. Please try again." };
  refreshPublic();
  notifyAdmins({
    title: data.status === "pending_review" ? "Vehicle ad to review" : "New vehicle ad live",
    body: `${[v.make, v.model].filter(Boolean).join(" ") || v.type} · ${v.district}`,
    url: data.status === "pending_review" ? "/admin/listings?status=pending_review" : "/admin/listings",
  });
  return { ok: true, data: { id: data.id, pending: data.status === "pending_review" } };
}

export async function setPaused(id: string, paused: boolean): Promise<Result> {
  const { user } = await requireUser();
  if (!uuid.test(id)) return { ok: false, error: "Listing not found." };
  const supabase = await createUserClient();
  const { data } = await supabase
    .from("uploaded_rent_vehicles")
    .update({ status: paused ? "paused" : "active" })
    .eq("id", id)
    .eq("seller_id", user.id)
    .in("status", ["active", "paused"])
    .select("id")
    .maybeSingle();
  if (!data) return { ok: false, error: "That listing can’t be changed right now." };
  refreshPublic();
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

export async function deleteListing(id: string): Promise<Result> {
  const { user } = await requireUser();
  if (!uuid.test(id)) return { ok: false, error: "Listing not found." };
  const supabase = await createUserClient();
  const { data } = await supabase
    .from("uploaded_rent_vehicles")
    .delete()
    .eq("id", id)
    .eq("seller_id", user.id)
    .select("image_urls")
    .maybeSingle();
  if (!data) return { ok: false, error: "Couldn’t delete that listing." };

  // Remove the photos too, but only from this owner's own folder.
  const prefix = ownerPhotoPrefix(user.id);
  const base = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${PHOTO_BUCKET}/`;
  const paths = ((data.image_urls as string[]) ?? [])
    .filter((u) => u.startsWith(prefix))
    .map((u) => u.slice(base.length));
  if (paths.length) {
    try {
      await createServiceClient().storage.from(PHOTO_BUCKET).remove(paths);
    } catch {
      // Orphaned photos are harmless; never fail the delete over them.
    }
  }
  refreshPublic();
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

export async function freeBump(id: string, hours: number, kind: "vehicle" | "item" = "vehicle"): Promise<Result> {
  const { user } = await requireUser();
  if (!uuid.test(id) || ![24, 48, 72].includes(hours)) return { ok: false, error: "Invalid request." };
  const limit = await rateLimit(`bump:${user.id}`, 10, 60 * 60);
  if (!limit.ok) return { ok: false, error: tooManyMessage(limit.retryAfter) };

  const supabase = await createUserClient();
  // Item ads use their own function (20261205_item_boost.sql), same rules.
  const { data, error } = await supabase.rpc(kind === "item" ? "free_bump_item" : "free_bump", { p_listing_id: id, p_hours: hours });
  const res = data as { ok: boolean; error?: string; retry_at?: string } | null;
  if (error || !res?.ok) {
    const map: Record<string, string> = {
      cooldown: "You can bump this listing again 6 hours after the last bump.",
      free_bumps_disabled: "Free bumps are switched off right now.",
      not_found: "Only active listings can be bumped.",
    };
    return { ok: false, error: map[res?.error ?? ""] ?? "Couldn’t bump the listing." };
  }
  refreshPublic();
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

// ─── Enquiries ──────────────────────────────────────────────

const ENQUIRY_STATUSES = ["seen", "contacted", "closed", "spam"] as const;

export async function setEnquiryStatus(id: string, status: (typeof ENQUIRY_STATUSES)[number]): Promise<Result> {
  const { user } = await requireUser();
  if (!uuid.test(id) || !ENQUIRY_STATUSES.includes(status)) return { ok: false, error: "Invalid request." };

  // Read through the owner's own session first: RLS only returns their rows.
  const supabase = await createUserClient();
  const { data } = await supabase.from("enquiries").select("id").eq("id", id).eq("owner_id", user.id).maybeSingle();
  if (!data) return { ok: false, error: "Request not found." };

  await createServiceClient().from("enquiries").update({ status }).eq("id", id).eq("owner_id", user.id);
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

// ─── Profile + phone verification ───────────────────────────

export async function updateProfile(input: { full_name: string; phone: string; phoneWhatsapp: string }): Promise<Result> {
  const { user } = await requireUser();
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the highlighted fields.", fields: fieldErrors(parsed.error) };

  const supabase = await createUserClient();
  // Changing the phone number clears verification (enforced by a DB trigger).
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.full_name,
      phone: parsed.data.phone,
      phoneWhatsapp: parsed.data.phoneWhatsapp || parsed.data.phone,
      updated_at: new Date().toISOString(),
    })
    .eq("id", user.id);
  if (error) return { ok: false, error: "Couldn’t save your profile." };
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

export async function sendPhoneCode(): Promise<Result> {
  const { user, profile } = await requireUser();
  if (!profile?.phone) return { ok: false, error: "Add your mobile number first." };
  if (profile.phone_verified) return { ok: true };
  const phone = profileSchema.shape.phone.safeParse(profile.phone);
  if (!phone.success) return { ok: false, error: "Your saved number isn’t a valid Sri Lankan mobile. Update it first." };

  const res = await issueOtp({ phone: phone.data, purpose: "owner_phone", userId: user.id, ipHash: hashIp(await clientIp()) });
  return res.ok ? { ok: true } : res;
}

export async function confirmPhoneCode(code: string): Promise<Result> {
  const { user, profile } = await requireUser();
  const limit = await rateLimit(`otp-verify:${user.id}`, 10, 60 * 60);
  if (!limit.ok) return { ok: false, error: tooManyMessage(limit.retryAfter) };
  const phone = profileSchema.shape.phone.safeParse(profile?.phone ?? "");
  if (!phone.success) return { ok: false, error: "Add your mobile number first." };

  const res = await verifyOtp({ phone: phone.data, purpose: "owner_phone", code: code.trim(), userId: user.id });
  if (!res.ok) return res;

  const db = createServiceClient();
  await db
    .from("profiles")
    .update({ phone_verified: true, phone_verified_at: new Date().toISOString() })
    .eq("id", user.id);
  // Listings that were waiting only for verification go live now.
  await db
    .from("uploaded_rent_vehicles")
    .update({ status: "active" })
    .eq("seller_id", user.id)
    .eq("status", "pending_review")
    .is("reject_reason", null);
  // Item ads too — except ones still waiting for a new item type's approval.
  // (Ignored if the items table doesn't exist yet.)
  await db
    .from("item_listings")
    .update({ status: "active" })
    .eq("owner_id", user.id)
    .eq("status", "pending_review")
    .is("reject_reason", null)
    .is("pending_type_id", null);
  // Ads an admin posted for this number (once published) and a business page
  // made for it move into this account: the verified number proves it's them.
  await db
    .from("uploaded_rent_vehicles")
    .update({ seller_id: user.id })
    .is("seller_id", null)
    .eq("manual_seller_phone", phone.data)
    .in("status", ["active", "paused"]);
  await db.from("businesses").update({ owner_id: user.id }).is("owner_id", null).eq("phone", phone.data);
  refreshPublic();
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

export async function signOut() {
  const supabase = await createUserClient();
  await supabase.auth.signOut();
  redirect("/");
}
