import "server-only";
import { createServiceClient } from "./supabase";

/**
 * Someone just proved they hold `phone` (a code we texted them). Mark it
 * verified on their profile, put their ads that were waiting only for that
 * live, and hand over what an admin set up for that number: ads posted for
 * them (once published) and a business page made for it.
 */
export async function markPhoneVerified(userId: string, phone: string) {
  const db = createServiceClient();
  await db
    .from("profiles")
    .update({ phone, phone_verified: true, phone_verified_at: new Date().toISOString() })
    .eq("id", userId);
  // Listings that were waiting only for verification go live now.
  await db
    .from("uploaded_rent_vehicles")
    .update({ status: "active" })
    .eq("seller_id", userId)
    .eq("status", "pending_review")
    .is("reject_reason", null);
  // Item ads too — except ones still waiting for a new item type's approval.
  await db
    .from("item_listings")
    .update({ status: "active" })
    .eq("owner_id", userId)
    .eq("status", "pending_review")
    .is("reject_reason", null)
    .is("pending_type_id", null);
  // Ads an admin posted for this number and a business page made for it.
  await db
    .from("uploaded_rent_vehicles")
    .update({ seller_id: userId })
    .is("seller_id", null)
    .eq("manual_seller_phone", phone)
    .in("status", ["active", "paused"]);
  await db.from("businesses").update({ owner_id: userId }).is("owner_id", null).eq("phone", phone);
}

/** Is this number already verified on someone else's account? */
export async function phoneTakenByOther(phone: string, exceptUserId?: string) {
  let q = createServiceClient().from("profiles").select("id").eq("phone", phone).eq("phone_verified", true).limit(1);
  if (exceptUserId) q = q.neq("id", exceptUserId);
  const { data } = await q;
  return !!data?.length;
}
