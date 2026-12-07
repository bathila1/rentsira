"use server";

import { refreshPublicData } from "@/lib/server/refresh";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/server/auth";
import { createServiceClient } from "@/lib/server/supabase";
import { audit } from "@/lib/server/audit";
import { isAllowedVideoUrl } from "@/lib/welcome";
import { PHOTO_BUCKET } from "@/lib/server/supabase";
import { rateLimit, tooManyMessage } from "@/lib/server/ratelimit";
import { CONFIRM_DAYS, newConfirmToken, publishAssisted, sendConfirmation } from "@/lib/server/assisted";
import { businessSchema, fieldErrors, listingSchema, missingDriverMode, slMobile, vehicleRow, type BusinessInput, type ListingInput } from "@/lib/validation";
import { checkSlug } from "@/app/(site)/dashboard/business/actions";
import { ALL_CATEGORIES, getCategory, getSection, itemSynonyms, slugify } from "@/lib/catalog";

/**
 * Admin actions. requireAdmin() runs first in every one — the /admin layout
 * check is only for the UI; server actions can be called directly, so each
 * must authorise itself. Every change is written to the audit log.
 */

type Result = { ok: true } | { ok: false; error: string };
const id = z.string().uuid();

function refresh() {
  refreshPublicData();
}

export async function moderateListing(listingId: string, action: "approve" | "reject" | "pause" | "delete", reason = ""): Promise<Result> {
  const { user } = await requireAdmin();
  if (!id.safeParse(listingId).success) return { ok: false, error: "Invalid listing." };
  const db = createServiceClient();

  if (action === "delete") {
    const { error } = await db.from("uploaded_rent_vehicles").delete().eq("id", listingId);
    if (error) return { ok: false, error: error.message };
  } else {
    const patch =
      action === "approve" ? { status: "active", reject_reason: null }
      : action === "pause" ? { status: "paused" }
      : { status: "rejected", reject_reason: reason.trim().slice(0, 300) || "Doesn’t meet our listing rules." };
    const { error } = await db.from("uploaded_rent_vehicles").update(patch).eq("id", listingId);
    if (error) return { ok: false, error: error.message };
  }
  await audit(user.id, `listing.${action}`, "listing", listingId, reason ? { reason } : {});
  refresh();
  return { ok: true };
}

export async function grantBoost(listingId: string, kind: "bump" | "featured", hours: number): Promise<Result> {
  const { user } = await requireAdmin();
  if (!id.safeParse(listingId).success || !Number.isInteger(hours) || hours < 1 || hours > 24 * 90) return { ok: false, error: "Invalid request." };
  const db = createServiceClient();
  const column = kind === "featured" ? "featured_until" : "bumped_until";
  const { data } = await db.from("uploaded_rent_vehicles").select(column).eq("id", listingId).maybeSingle();
  if (!data) return { ok: false, error: "Listing not found." };
  const current = (data as Record<string, string | null>)[column];
  const from = current && new Date(current) > new Date() ? new Date(current) : new Date();
  const until = new Date(from.getTime() + hours * 3_600_000).toISOString();
  await db.from("uploaded_rent_vehicles").update({ [column]: until }).eq("id", listingId);
  await db.from("listing_boosts").insert({ listing_id: listingId, user_id: user.id, kind, source: "admin", hours });
  await audit(user.id, `listing.grant_${kind}`, "listing", listingId, { hours });
  refresh();
  return { ok: true };
}

export async function clearBoosts(listingId: string): Promise<Result> {
  const { user } = await requireAdmin();
  if (!id.safeParse(listingId).success) return { ok: false, error: "Invalid listing." };
  await createServiceClient().from("uploaded_rent_vehicles").update({ bumped_until: null, featured_until: null }).eq("id", listingId);
  await audit(user.id, "listing.clear_boosts", "listing", listingId);
  refresh();
  return { ok: true };
}

const USER_STATUSES = ["standard", "premium", "banned"] as const;

export async function updateUser(userId: string, patch: { phone_verified?: boolean; user_status?: (typeof USER_STATUSES)[number] }): Promise<Result> {
  const { user } = await requireAdmin();
  if (!id.safeParse(userId).success) return { ok: false, error: "Invalid user." };
  if (userId === user.id && patch.user_status === "banned") return { ok: false, error: "You can’t ban yourself." };
  const clean: Record<string, unknown> = {};
  if (typeof patch.phone_verified === "boolean") {
    clean.phone_verified = patch.phone_verified;
    clean.phone_verified_at = patch.phone_verified ? new Date().toISOString() : null;
  }
  if (patch.user_status && USER_STATUSES.includes(patch.user_status)) clean.user_status = patch.user_status;
  if (!Object.keys(clean).length) return { ok: false, error: "Nothing to change." };

  const db = createServiceClient();
  const { error } = await db.from("profiles").update(clean).eq("id", userId);
  if (error) return { ok: false, error: error.message };
  // A banned owner's listings come off the site immediately.
  if (clean.user_status === "banned") {
    await db.from("uploaded_rent_vehicles").update({ status: "paused" }).eq("seller_id", userId).eq("status", "active");
    await db.from("item_listings").update({ status: "paused" }).eq("owner_id", userId).eq("status", "active");
    refresh();
  }
  await audit(user.id, "user.update", "user", userId, clean);
  revalidatePath("/admin/users");
  return { ok: true };
}

const ENQ = ["new", "seen", "contacted", "closed", "spam"] as const;

export async function adminSetEnquiry(enquiryId: string, status: (typeof ENQ)[number]): Promise<Result> {
  const { user } = await requireAdmin();
  if (!id.safeParse(enquiryId).success || !ENQ.includes(status)) return { ok: false, error: "Invalid request." };
  await createServiceClient().from("enquiries").update({ status }).eq("id", enquiryId);
  await audit(user.id, "enquiry.status", "enquiry", enquiryId, { status });
  revalidatePath("/admin/enquiries");
  return { ok: true };
}

const BOOKING = ["pending", "confirmed", "rejected", "completed"] as const;

export async function setBookingStatus(bookingId: string, status: (typeof BOOKING)[number]): Promise<Result> {
  const { user } = await requireAdmin();
  if (!BOOKING.includes(status) || !/^[0-9a-z-]{1,40}$/i.test(bookingId)) return { ok: false, error: "Invalid request." };
  const { error } = await createServiceClient().from("booking_requests").update({ status }).eq("id", bookingId);
  if (error) return { ok: false, error: error.message };
  await audit(user.id, "booking.status", "booking", bookingId, { status });
  revalidatePath("/admin/bookings");
  return { ok: true };
}

export async function markRefunded(orderNo: string, revokeBoost: boolean): Promise<Result> {
  const { user } = await requireAdmin();
  if (!/^RL[0-9A-Z]{6,20}$/.test(orderNo)) return { ok: false, error: "Invalid order." };
  const db = createServiceClient();
  const { data: order } = await db.from("orders").select("id, status, listing_id, product_snapshot").eq("order_no", orderNo).maybeSingle();
  if (!order || order.status !== "paid") return { ok: false, error: "Only paid orders can be marked refunded." };
  await db.from("orders").update({ status: "refunded" }).eq("id", order.id);
  if (revokeBoost && order.listing_id) {
    const kind = (order.product_snapshot as { kind?: string }).kind;
    await db.from("uploaded_rent_vehicles").update(kind === "featured" ? { featured_until: null } : { bumped_until: null }).eq("id", order.listing_id);
    refresh();
  }
  await audit(user.id, "order.refunded", "order", orderNo, { revokeBoost });
  revalidatePath("/admin/orders");
  return { ok: true };
}

const productPatch = z.object({
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().max(200),
  price_lkr: z.coerce.number().min(50).max(1_000_000),
  duration_hours: z.coerce.number().int().min(1).max(24 * 90),
  active: z.boolean(),
});

export async function updateProduct(code: string, input: z.input<typeof productPatch>): Promise<Result> {
  const { user } = await requireAdmin();
  if (!/^[a-z0-9_]{2,40}$/.test(code)) return { ok: false, error: "Invalid product." };
  const parsed = productPatch.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const { error } = await createServiceClient()
    .from("products")
    .update({ ...parsed.data, updated_at: new Date().toISOString() })
    .eq("code", code);
  if (error) return { ok: false, error: error.message };
  await audit(user.id, "product.update", "product", code, parsed.data);
  revalidatePath("/admin/products");
  revalidatePath("/get-started");
  return { ok: true };
}

export async function updateSettings(input: { payments_enabled: boolean; payhere_mode: "sandbox" | "live"; free_bump_enabled: boolean }): Promise<Result> {
  const { user } = await requireAdmin();
  const mode = input.payhere_mode === "live" ? "live" : "sandbox";
  if (mode === "live" && !input.payments_enabled) return { ok: false, error: "Turn payments on before switching to live." };
  if (input.payments_enabled && (!process.env.PAYHERE_MERCHANT_ID || !process.env.PAYHERE_MERCHANT_SECRET)) {
    return { ok: false, error: "Add PAYHERE_MERCHANT_ID and PAYHERE_MERCHANT_SECRET to the server environment first." };
  }
  const patch = {
    payments_enabled: !!input.payments_enabled,
    payhere_mode: mode,
    free_bump_enabled: !!input.free_bump_enabled,
    updated_at: new Date().toISOString(),
    updated_by: user.id,
  };
  const { error } = await createServiceClient().from("site_settings").update(patch).eq("id", 1);
  if (error) return { ok: false, error: error.message };
  await audit(user.id, "settings.update", "settings", "1", patch);
  refreshPublicData();
  return { ok: true };
}

// ─── Item ads (tents, BBQ machines, …) ──────────────────────

export async function moderateItem(itemId: string, action: "approve" | "reject" | "pause" | "delete", reason = ""): Promise<Result> {
  const { user } = await requireAdmin();
  if (!id.safeParse(itemId).success) return { ok: false, error: "Invalid ad." };
  const db = createServiceClient();

  if (action === "delete") {
    const { error } = await db.from("item_listings").delete().eq("id", itemId);
    if (error) return { ok: false, error: error.message };
  } else {
    if (action === "approve") {
      // An ad can't go live while its type is still a suggestion.
      const { data } = await db.from("item_listings").select("pending_type_id").eq("id", itemId).maybeSingle();
      if (data?.pending_type_id) return { ok: false, error: "Approve or merge its new item type first (top of this page)." };
    }
    const patch =
      action === "approve" ? { status: "active", reject_reason: null }
      : action === "pause" ? { status: "paused" }
      : { status: "rejected", reject_reason: reason.trim().slice(0, 300) || "Doesn’t meet our listing rules." };
    const { error } = await db.from("item_listings").update(patch).eq("id", itemId);
    if (error) return { ok: false, error: error.message };
  }
  await audit(user.id, `item.${action}`, "item_listing", itemId, reason ? { reason } : {});
  refresh();
  return { ok: true };
}

const typeReview = z.discriminatedUnion("decision", [
  z.object({
    decision: z.literal("approve"),
    noun: z.string().trim().min(2).max(40).regex(/^[a-zA-Z0-9 &'-]+$/),
    plural: z.string().trim().min(2).max(44).regex(/^[a-zA-Z0-9 &'-]+$/),
    section: z.string(),
    synonyms: z.string().max(400),
  }),
  z.object({ decision: z.literal("merge"), into: z.string().regex(/^[a-z0-9-]{3,60}$/) }),
  z.object({ decision: z.literal("reject"), reason: z.string().max(300) }),
]);

/**
 * Review an owner-suggested item type.
 *
 * approve → it becomes a real category: its own /<slug> portal, city pages,
 *           sitemap entries and search spellings; waiting ads go live.
 * merge   → it was a duplicate ("JBL box" = JBL Speaker); waiting ads move to
 *           the existing type and go live. No new page is created, so two
 *           pages never compete for the same search.
 * reject  → waiting ads are rejected with the reason shown to the owner.
 */
export async function reviewItemType(typeId: string, input: z.input<typeof typeReview>): Promise<Result> {
  const { user } = await requireAdmin();
  if (!id.safeParse(typeId).success) return { ok: false, error: "Invalid type." };
  const parsed = typeReview.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the fields (letters, numbers, spaces only)." };
  const v = parsed.data;
  const db = createServiceClient();

  const { data: type } = await db.from("item_types").select("id, slug, noun, section, status").eq("id", typeId).maybeSingle();
  if (!type || type.status !== "pending") return { ok: false, error: "That type was already reviewed." };

  if (v.decision === "approve") {
    const section = getSection(v.section);
    if (!section || section.slug === "vehicles") return { ok: false, error: "Pick a section." };
    const slug = `${slugify(v.noun)}-rent`;
    if (getCategory(slug)) return { ok: false, error: `“${v.noun}” already exists — use Merge instead.` };
    const { data: clash } = await db.from("item_types").select("id").eq("slug", slug).neq("id", typeId).eq("status", "approved").maybeSingle();
    if (clash) return { ok: false, error: `“${v.noun}” already exists — use Merge instead.` };

    const synonyms = v.synonyms
      .split(",")
      .map((x) => x.toLowerCase().replace(/[^a-z0-9]/g, ""))
      .filter((x) => x.length >= 2)
      .slice(0, 20);
    // Spellings that already mean something else would hijack that page's redirects.
    const taken = new Set(ALL_CATEGORIES.flatMap((c) => c.synonyms));
    const clean = synonyms.filter((x) => !taken.has(x) && !itemSynonyms(v.noun, v.plural).includes(x));

    const { error } = await db
      .from("item_types")
      .update({ status: "approved", slug, noun: v.noun, plural: v.plural, section: section.slug, synonyms: clean, reviewed_by: user.id, reviewed_at: new Date().toISOString() })
      .eq("id", typeId);
    if (error) return { ok: false, error: error.message };
    await db
      .from("item_listings")
      .update({ type_slug: slug, section: section.slug, pending_type_id: null, status: "active", reject_reason: null })
      .eq("pending_type_id", typeId)
      .eq("status", "pending_review");
    await audit(user.id, "item_type.approve", "item_type", typeId, { slug, synonyms: clean });
  } else if (v.decision === "merge") {
    const target = getCategory(v.into) ?? (await approvedType(db, v.into));
    if (!target || target.kind !== "item") return { ok: false, error: "Pick an existing item type to merge into." };
    await db
      .from("item_types")
      .update({ status: "merged", merged_into: target.slug, reviewed_by: user.id, reviewed_at: new Date().toISOString() })
      .eq("id", typeId);
    await db
      .from("item_listings")
      .update({ type_slug: target.slug, section: target.section, pending_type_id: null, status: "active", reject_reason: null })
      .eq("pending_type_id", typeId)
      .eq("status", "pending_review");
    await audit(user.id, "item_type.merge", "item_type", typeId, { into: target.slug });
  } else {
    const reason = v.reason.trim() || "This item type isn’t something we can list.";
    await db
      .from("item_types")
      .update({ status: "rejected", reject_reason: reason, reviewed_by: user.id, reviewed_at: new Date().toISOString() })
      .eq("id", typeId);
    await db
      .from("item_listings")
      .update({ status: "rejected", reject_reason: `New item type “${type.noun}” wasn’t approved: ${reason}`, pending_type_id: null })
      .eq("pending_type_id", typeId);
    await audit(user.id, "item_type.reject", "item_type", typeId, { reason });
  }

  refresh();
  revalidatePath("/admin/items");
  return { ok: true };
}

async function approvedType(db: ReturnType<typeof createServiceClient>, slug: string) {
  const { data } = await db.from("item_types").select("slug, section").eq("slug", slug).eq("status", "approved").maybeSingle();
  return data ? { slug: data.slug as string, section: data.section as string, kind: "item" as const } : null;
}

// ─── Welcome video (Settings) ───────────────────────────────

const VIDEO_TYPES: Record<string, string> = { "video/mp4": "mp4", "video/webm": "webm" };

/**
 * A one-time signed URL the admin's browser uploads the video to directly —
 * videos are far bigger than a server action may carry (4.5 MB on Vercel).
 */
export async function welcomeUploadUrl(type: string, size: number): Promise<{ ok: true; path: string; token: string; url: string } | { ok: false; error: string }> {
  const { user } = await requireAdmin();
  const ext = VIDEO_TYPES[type];
  if (!ext) return { ok: false, error: "Use an MP4 or WebM video." };
  if (!(size > 0) || size > 50 * 1024 * 1024) return { ok: false, error: "The video must be under 50 MB. Export it at 720p to make it smaller." };
  const path = `welcome/${Date.now()}.${ext}`;
  const db = createServiceClient();
  const { data, error } = await db.storage.from("site-media").createSignedUploadUrl(path);
  if (error || !data) {
    return { ok: false, error: /bucket/i.test(error?.message ?? "") ? "Run the 20261210 migration in Supabase first (it creates the video bucket)." : "Couldn’t start the upload. Try again." };
  }
  await audit(user.id, "welcome.upload", "settings", "1", { path });
  return { ok: true, path: data.path, token: data.token, url: db.storage.from("site-media").getPublicUrl(path).data.publicUrl };
}

export async function updateWelcomeVideo(input: { enabled: boolean; url: string }): Promise<Result> {
  const { user } = await requireAdmin();
  const url = input.url.trim();
  if (url && !isAllowedVideoUrl(url)) return { ok: false, error: "Upload the video here, or use a path like /videos/guide.mp4 from the site’s public folder." };
  if (input.enabled && !url) return { ok: false, error: "Add a video before switching it on." };
  const patch = { welcome_video_enabled: !!input.enabled, welcome_video_url: url || null, updated_at: new Date().toISOString(), updated_by: user.id };
  const { error } = await createServiceClient().from("site_settings").update(patch).eq("id", 1);
  if (error) return { ok: false, error: /column/i.test(error.message) ? "Run the 20261210 migration in Supabase first." : error.message };
  await audit(user.id, "welcome.update", "settings", "1", { enabled: patch.welcome_video_enabled, url: patch.welcome_video_url });
  refreshPublicData();
  return { ok: true };
}

// ─── Ads posted for a customer ──────────────────────────────

const customerSchema = z.object({
  name: z.string().trim().min(2, "Enter the customer’s name").max(80),
  phone: slMobile,
});

/**
 * Create or edit an ad on a customer's behalf. New ads wait as
 * `awaiting_owner` and the customer is texted a link to publish them.
 * Editing a waiting ad and changing the phone sends a fresh link.
 */
export async function saveAssistedListing(
  listingId: string | null,
  input: ListingInput,
  customer: { name: string; phone: string },
  businessId: string | null,
): Promise<{ ok: true; id: string; smsError?: string } | { ok: false; error: string; fields?: Record<string, string> }> {
  const { user } = await requireAdmin();
  const parsed = listingSchema.safeParse(input);
  const who = customerSchema.safeParse(customer);
  if (!parsed.success || !who.success) {
    const fields = {
      ...(parsed.success ? {} : fieldErrors(parsed.error)),
      ...(who.success ? {} : Object.fromEntries(Object.entries(fieldErrors(who.error)).map(([k, v]) => [k === "name" ? "full_name" : k, v]))),
    };
    return { ok: false, error: "Check the highlighted fields.", fields };
  }
  if (businessId && !id.safeParse(businessId).success) return { ok: false, error: "Pick a business page from the list." };
  const bucket = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${PHOTO_BUCKET}/`;
  if (!parsed.data.image_urls.every((u) => u.startsWith(bucket))) return { ok: false, error: "Upload the photos here, not from links." };

  const db = createServiceClient();
  const row: Record<string, unknown> = {
    ...vehicleRow(parsed.data),
    manual_seller_name: who.data.name,
    manual_seller_phone: who.data.phone,
    business_id: businessId,
  };

  if (listingId) {
    if (!id.safeParse(listingId).success) return { ok: false, error: "Ad not found." };
    const { data: existing } = await db.from("uploaded_rent_vehicles").select("seller_id, status").eq("id", listingId).maybeSingle();
    if (!existing) return { ok: false, error: "Ad not found." };
    if (existing.seller_id) return { ok: false, error: "This ad belongs to an owner’s account — they edit it from their dashboard." };
    let { error } = await db.from("uploaded_rent_vehicles").update(row).eq("id", listingId);
    if (missingDriverMode(error)) {
      delete row.driver_mode;
      ({ error } = await db.from("uploaded_rent_vehicles").update(row).eq("id", listingId));
    }
    if (error) return { ok: false, error: /business_id/.test(error.message) ? "Run the 20261210 migration in Supabase first." : error.message };

    let smsError: string | undefined;
    const { data: conf } = await db.from("ad_confirmations").select("phone, confirmed_at").eq("listing_id", listingId).maybeSingle();
    if (conf) {
      const changed = conf.phone !== who.data.phone;
      await db
        .from("ad_confirmations")
        .update({
          phone: who.data.phone,
          name: who.data.name,
          ...(changed && !conf.confirmed_at ? { token: newConfirmToken(), expires_at: new Date(Date.now() + CONFIRM_DAYS * 864e5).toISOString() } : {}),
        })
        .eq("listing_id", listingId);
      if (changed && existing.status === "awaiting_owner") {
        const sent = await sendConfirmation(listingId);
        if (!sent.ok) smsError = sent.error;
      }
    }
    await audit(user.id, "assisted.update", "listing", listingId, { phone: who.data.phone });
    refresh();
    return { ok: true, id: listingId, smsError };
  }

  const insert = () => db.from("uploaded_rent_vehicles").insert({ ...row, seller_id: null, status: "awaiting_owner" }).select("id").single();
  let { data, error } = await insert();
  if (missingDriverMode(error)) {
    delete row.driver_mode;
    ({ data, error } = await insert());
  }
  if (error || !data) {
    return { ok: false, error: /business_id|status_check|awaiting/.test(error?.message ?? "") ? "Run the 20261210 migration in Supabase first." : "Couldn’t save the ad. Try again." };
  }
  const { error: cErr } = await db.from("ad_confirmations").insert({
    listing_id: data.id,
    phone: who.data.phone,
    name: who.data.name,
    token: newConfirmToken(),
    expires_at: new Date(Date.now() + CONFIRM_DAYS * 864e5).toISOString(),
    created_by: user.id,
  });
  if (cErr) {
    await db.from("uploaded_rent_vehicles").delete().eq("id", data.id);
    return { ok: false, error: "Couldn’t prepare the confirmation link. Run the 20261210 migration in Supabase first." };
  }
  await audit(user.id, "assisted.create", "listing", data.id, { phone: who.data.phone, business: businessId });
  const sent = await sendConfirmation(data.id);
  return { ok: true, id: data.id, smsError: sent.ok ? undefined : sent.error };
}

/** New link (the old one stops working) + text it again. */
export async function resendConfirmation(listingId: string): Promise<Result> {
  const { user } = await requireAdmin();
  if (!id.safeParse(listingId).success) return { ok: false, error: "Ad not found." };
  const limit = await rateLimit(`assisted-resend:${listingId}`, 5, 60 * 60);
  if (!limit.ok) return { ok: false, error: tooManyMessage(limit.retryAfter) };
  const db = createServiceClient();
  const { data } = await db
    .from("ad_confirmations")
    .update({ token: newConfirmToken(), expires_at: new Date(Date.now() + CONFIRM_DAYS * 864e5).toISOString(), declined_at: null })
    .eq("listing_id", listingId)
    .is("confirmed_at", null)
    .select("id")
    .maybeSingle();
  if (!data) return { ok: false, error: "This ad is already confirmed." };
  await db.from("uploaded_rent_vehicles").update({ status: "awaiting_owner", reject_reason: null }).eq("id", listingId).in("status", ["awaiting_owner", "rejected"]);
  await audit(user.id, "assisted.resend", "listing", listingId, {});
  const sent = await sendConfirmation(listingId);
  return sent.ok ? { ok: true } : sent;
}

/** The customer said yes on the phone: publish without the link. */
export async function confirmForCustomer(listingId: string): Promise<Result> {
  const { user } = await requireAdmin();
  if (!id.safeParse(listingId).success) return { ok: false, error: "Ad not found." };
  const r = await publishAssisted(listingId, "admin");
  if (!r.ok) return r;
  await audit(user.id, "assisted.confirm", "listing", listingId, {});
  refresh();
  return { ok: true };
}

// ─── Business pages ─────────────────────────────────────────

/**
 * Create a page for a customer (no account yet — it moves to them when they
 * sign up and verify the page's phone number), or edit any page.
 */
export async function adminSaveBusiness(businessId: string | null, input: BusinessInput): Promise<{ ok: true; id: string; slug: string } | { ok: false; error: string; fields?: Record<string, string> }> {
  const { user } = await requireAdmin();
  const parsed = businessSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the highlighted fields.", fields: fieldErrors(parsed.error) };
  const v = parsed.data;
  const bucket = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${PHOTO_BUCKET}/`;
  if ((v.logo_url && !v.logo_url.startsWith(bucket)) || (v.cover_url && !v.cover_url.startsWith(bucket))) return { ok: false, error: "Upload the photos here." };
  if (businessId && !id.safeParse(businessId).success) return { ok: false, error: "Page not found." };
  const taken = await checkSlug(v.slug, businessId);
  if (taken) return { ok: false, error: taken, fields: { slug: taken } };

  const row = {
    name: v.name, slug: v.slug, tagline: v.tagline || null, about: v.about || null,
    logo_url: v.logo_url || null, cover_url: v.cover_url || null, phone: v.phone, whatsapp: v.whatsapp || null,
    district: v.district, address: v.address || null, updated_at: new Date().toISOString(),
  };
  const db = createServiceClient();
  const res = businessId
    ? await db.from("businesses").update(row).eq("id", businessId).select("id").single()
    : await db.from("businesses").insert({ ...row, status: "active" }).select("id").single();
  if (res.error || !res.data) return { ok: false, error: "Couldn’t save the page. Is the 20261210 migration run?" };
  await audit(user.id, businessId ? "business.update" : "business.create", "business", res.data.id, { slug: v.slug });
  refresh();
  return { ok: true, id: res.data.id, slug: v.slug };
}

export async function moderateBusiness(
  businessId: string,
  action: "approve" | "reject" | "pause" | "delete" | "verify" | "unverify",
  reason = "",
): Promise<Result> {
  const { user } = await requireAdmin();
  if (!id.safeParse(businessId).success) return { ok: false, error: "Page not found." };
  const db = createServiceClient();
  const patch =
    action === "approve" ? { status: "active", reject_reason: null }
    : action === "pause" ? { status: "paused" }
    : action === "reject" ? { status: "rejected", reject_reason: reason.trim().slice(0, 300) || "Doesn’t meet our page rules." }
    : action === "verify" ? { verified: true }
    : action === "unverify" ? { verified: false }
    : null;
  const { error } = patch
    ? await db.from("businesses").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", businessId)
    : await db.from("businesses").delete().eq("id", businessId);
  if (error) return { ok: false, error: error.message };
  await audit(user.id, `business.${action}`, "business", businessId, reason ? { reason } : {});
  refresh();
  return { ok: true };
}

// ─── Error log ──────────────────────────────────────────────

export async function setErrorResolved(errorId: string, resolved: boolean): Promise<Result> {
  const { user } = await requireAdmin();
  if (!id.safeParse(errorId).success) return { ok: false, error: "Not found." };
  const { error } = await createServiceClient().from("error_log").update({ resolved_at: resolved ? new Date().toISOString() : null }).eq("id", errorId);
  if (error) return { ok: false, error: error.message };
  await audit(user.id, resolved ? "error.resolve" : "error.reopen", "error_log", errorId, {});
  return { ok: true };
}

export async function deleteErrors(which: string | "fixed"): Promise<Result> {
  const { user } = await requireAdmin();
  const db = createServiceClient();
  const q = which === "fixed" ? db.from("error_log").delete().not("resolved_at", "is", null) : id.safeParse(which).success ? db.from("error_log").delete().eq("id", which) : null;
  if (!q) return { ok: false, error: "Not found." };
  const { error } = await q;
  if (error) return { ok: false, error: error.message };
  await audit(user.id, "error.delete", "error_log", which, {});
  return { ok: true };
}
