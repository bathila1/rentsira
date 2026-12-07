import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createServiceClient, createUserClient } from "./supabase";

export type Profile = {
  id: string;
  full_name: string | null;
  phone: string | null;
  phoneWhatsapp: string | null;
  phone_verified: boolean | null;
  user_role: string | null;
  user_status: string | null;
  created_at: string | null;
};

/** The fields the app uses about the signed-in person. */
export type SessionUser = { id: string; email: string | undefined };

/**
 * The signed-in user, cached per request.
 *
 * getClaims() checks the login token's signature itself — locally, with the
 * project's published signing keys — so dashboard pages no longer wait on a
 * round trip to the auth server every time. If the project still signs with
 * a shared secret, it falls back to asking the auth server (getUser), so it
 * is never weaker than before. Never getSession(): that trusts the cookie.
 */
export const getUser = cache(async (): Promise<SessionUser | null> => {
  const supabase = await createUserClient();
  const { data, error } = await supabase.auth.getClaims();
  const sub = data?.claims?.sub;
  if (error || !sub) return null;
  return { id: sub, email: typeof data.claims.email === "string" ? data.claims.email : undefined };
});

/**
 * The signed-in person's profile, by the id getUser() verified.
 *
 * Read with the server key, not the visitor's session: the id is already
 * proven, and a session read can come back empty for a moment while the
 * login token refreshes — which used to send admins to "No access". A failed
 * read is retried once, then thrown (an error page with "Try again"), never
 * mistaken for "this person isn't an admin".
 */
export const getProfile = cache(async (userId: string): Promise<Profile | null> => {
  const db = createServiceClient();
  const read = () =>
    db
      .from("profiles")
      .select("id, full_name, phone, phoneWhatsapp, phone_verified, user_role, user_status, created_at")
      .eq("id", userId)
      .maybeSingle();
  let { data, error } = await read();
  if (error) ({ data, error } = await read());
  if (error) throw new Error("Couldn’t load your account. Please try again.");
  return (data as Profile) ?? null;
});

const BLOCKED_STATUSES = new Set(["suspended", "banned", "blocked"]);

export function isBlocked(profile: Profile | null) {
  return isBlockedStatus(profile?.user_status);
}

export function isBlockedStatus(status: string | null | undefined) {
  return !!status && BLOCKED_STATUSES.has(status.toLowerCase());
}

/** For pages and actions that need a signed-in, non-suspended user. */
export async function requireUser(next = "/dashboard") {
  const user = await getUser();
  // New people far outnumber returning ones here: Create account first.
  if (!user) redirect(`/register?next=${encodeURIComponent(next)}`);
  const profile = await getProfile(user.id);
  if (isBlocked(profile)) redirect("/unauthorized");
  return { user, profile };
}

/**
 * Admin gate. Checked on every admin page AND inside every admin action —
 * a layout check alone is not a security boundary in Next.js.
 */
export async function requireAdmin() {
  const user = await getUser();
  if (!user) redirect("/login?next=/admin");
  const profile = await getProfile(user.id);
  if (profile?.user_role !== "admin") redirect("/unauthorized");
  return { user, profile };
}
