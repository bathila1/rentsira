"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/server/auth";
import { createServiceClient } from "@/lib/server/supabase";
import { audit } from "@/lib/server/audit";

/**
 * Admin actions. requireAdmin() runs first in every one — the /admin layout
 * check is only for the UI; server actions can be called directly, so each
 * must authorise itself. Every change is written to the audit log.
 */

type Result = { ok: true } | { ok: false; error: string };
const id = z.string().uuid();

function refresh() {
  revalidatePath("/", "layout");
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
  revalidatePath("/", "layout");
  return { ok: true };
}
