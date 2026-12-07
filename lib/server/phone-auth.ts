import "server-only";
import { createClient } from "@/utils/supabase/server";
import { createServiceClient } from "./supabase";
import { reportProblem } from "./report";

/**
 * Signs a person in as `userId` — only ever called after they proved their
 * mobile number with a code we texted (see app/(site)/(auth)/actions.ts).
 *
 * Supabase has no "sign in by user id", so the server asks it for a one-time
 * magic-link token for the account (nothing is emailed: generateLink only
 * returns it) and immediately redeems it with the visitor's cookie-bound
 * client. That writes the normal session cookies — the same long-lived
 * session as any other sign-in. It never changes the account's password, so
 * people who also sign in by email keep doing so.
 */
export async function startSessionFor(userId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const admin = createServiceClient();
  const { data: found, error: findError } = await admin.auth.admin.getUserById(userId);
  const email = found?.user?.email;
  if (findError || !email) {
    reportProblem(`Mobile sign-in: account lookup failed: ${findError?.message ?? "no email on account"}`, "sign-in");
    return { ok: false, error: "We couldn’t sign you in just now. Please try again." };
  }

  const { data: link, error: linkError } = await admin.auth.admin.generateLink({ type: "magiclink", email });
  const tokenHash = link?.properties?.hashed_token;
  if (linkError || !tokenHash) {
    console.error("phone sign-in: generateLink failed:", linkError?.message);
    reportProblem(`Mobile sign-in: generateLink failed: ${linkError?.message ?? "no token"}`, "sign-in");
    return { ok: false, error: "We couldn’t sign you in just now. Please try again." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ type: "magiclink", token_hash: tokenHash });
  if (error) {
    console.error("phone sign-in: verifyOtp failed:", error.message);
    reportProblem(`Mobile sign-in: session start failed: ${error.message}`, "sign-in");
    return { ok: false, error: "We couldn’t sign you in just now. Please try again." };
  }
  return { ok: true };
}
