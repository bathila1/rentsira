import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createUserClient } from "./supabase";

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

/**
 * The signed-in user, verified with Supabase Auth (getUser, not getSession:
 * getSession trusts whatever is in the cookie). Cached per request.
 */
export const getUser = cache(async (): Promise<User | null> => {
  const supabase = await createUserClient();
  const { data } = await supabase.auth.getUser();
  return data.user ?? null;
});

export const getProfile = cache(async (userId: string): Promise<Profile | null> => {
  const supabase = await createUserClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, full_name, phone, phoneWhatsapp, phone_verified, user_role, user_status, created_at")
    .eq("id", userId)
    .maybeSingle();
  return (data as Profile) ?? null;
});

const BLOCKED_STATUSES = new Set(["suspended", "banned", "blocked"]);

export function isBlocked(profile: Profile | null) {
  return !!profile?.user_status && BLOCKED_STATUSES.has(profile.user_status.toLowerCase());
}

/** For pages and actions that need a signed-in, non-suspended user. */
export async function requireUser(next = "/dashboard") {
  const user = await getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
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
