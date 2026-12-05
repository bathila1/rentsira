import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { cache } from "react";
import { createClient } from "@/utils/supabase/server";

/**
 * The visitor's own Supabase client (their session, row level security on).
 * One per request: every query on a page shares it, so an expired login is
 * refreshed once instead of once per query (parallel refreshes could race).
 */
export const createUserClient = cache(createClient);

/**
 * Service-role client: bypasses row level security.
 *
 * Only for writes the public API deliberately cannot do — enquiries, OTP
 * codes, orders, payment events, the audit log — and only after the calling
 * code has validated input and checked who is asking. Never import this into
 * anything that can end up in the browser; "server-only" above enforces that.
 */
export function createServiceClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set on the server.");
  }
  return createSupabaseClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Public URL prefix of an owner's folder in the listing-photos bucket. */
export function ownerPhotoPrefix(userId: string) {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/vehicle-images/${userId}/`;
}

export const PHOTO_BUCKET = "vehicle-images";
