"use server";

import { createClient } from "@/utils/supabase/server";
import { createServiceClient } from "@/lib/server/supabase";
import { notifyAdmins } from "@/lib/server/notify";
import { clientIp, hashIp } from "@/lib/server/request";
import { rateLimit, tooManyMessage } from "@/lib/server/ratelimit";
import { verifyTurnstile } from "@/lib/server/turnstile";
import { profileSchema } from "@/lib/validation";
import { SITE_URL } from "@/utils/seo";

/**
 * Sign in, create account and forgot password, run on the server so every
 * attempt is checked twice before Supabase sees it:
 *   1. Cloudflare Turnstile — proves a real browser, stops scripted bots.
 *   2. Per-IP (and per-email for sign-in) rate limits — stops password
 *      guessing and mass sign-ups even from solved challenges.
 * The Supabase session cookies are set by the server client, exactly as the
 * browser client did before.
 */

type Result = { ok: true; signedIn?: boolean } | { ok: false; error: string; fields?: Record<string, string> };

const CHECK_FAILED = "Please complete the security check and try again.";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function guard(action: string, limit: number, windowSeconds: number, turnstile: string | undefined) {
  const ip = await clientIp();
  const ipHash = hashIp(ip);
  const perIp = await rateLimit(`${action}:ip:${ipHash}`, limit, windowSeconds);
  if (!perIp.ok) return tooManyMessage(perIp.retryAfter);
  if (!(await verifyTurnstile(turnstile, ip))) return CHECK_FAILED;
  return null;
}

export async function signInWithEmail(emailRaw: string, password: string, turnstile?: string): Promise<Result> {
  const email = String(emailRaw ?? "").trim().toLowerCase().slice(0, 254);
  if (!EMAIL.test(email) || typeof password !== "string" || !password || password.length > 128) {
    return { ok: false, error: "Email or password is incorrect." };
  }
  const blocked = await guard("login", 20, 15 * 60, turnstile);
  if (blocked) return { ok: false, error: blocked };
  // Slows password guessing against one account from many addresses.
  const perEmail = await rateLimit(`login:email:${email}`, 10, 15 * 60);
  if (!perEmail.ok) return { ok: false, error: tooManyMessage(perEmail.retryAfter) };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  // One message for every failure, so the form can't reveal which emails exist.
  if (error) return { ok: false, error: "Email or password is incorrect." };
  return { ok: true };
}

export async function registerAccount(
  input: { full_name: string; phone: string; phoneWhatsapp?: string; email: string; password: string },
  turnstile?: string,
): Promise<Result> {
  const fields: Record<string, string> = {};
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) for (const i of parsed.error.issues) fields[String(i.path[0])] ??= i.message;
  const email = String(input?.email ?? "").trim().toLowerCase().slice(0, 254);
  const password = typeof input?.password === "string" ? input.password : "";
  if (!EMAIL.test(email)) fields.email = "Enter a valid email";
  if (password.length < 8) fields.password = "Use at least 8 characters";
  else if (password.length > 128) fields.password = "Use 128 characters or fewer";
  if (!parsed.success || Object.keys(fields).length) return { ok: false, error: "Please fix the highlighted fields.", fields };

  const blocked = await guard("register", 5, 60 * 60, turnstile);
  if (blocked) return { ok: false, error: blocked };

  // Created here, only after the bot check and rate limit have passed —
  // the same call (and metadata) the old "sign-up-seller" edge function made,
  // so the existing profile trigger fills in name and phone numbers as before.
  let admin;
  try {
    admin = createServiceClient();
  } catch {
    return { ok: false, error: "Sign-up is temporarily unavailable. Please try again shortly." };
  }
  const { error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      full_name: parsed.data.full_name,
      phone: parsed.data.phone,
      phoneWhatsapp: parsed.data.phoneWhatsapp || parsed.data.phone,
      is_verified: false,
    },
  });
  if (error) return { ok: false, error: "We couldn’t create that account. If you already have one, sign in instead." };
  notifyAdmins({ title: "New user signed up", body: `${parsed.data.full_name} · ${parsed.data.phone}`, url: "/admin/users" });

  const supabase = await createClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
  return { ok: true, signedIn: !signInError };
}

export async function sendPasswordReset(emailRaw: string, turnstile?: string): Promise<Result> {
  const email = String(emailRaw ?? "").trim().toLowerCase().slice(0, 254);
  if (!EMAIL.test(email)) return { ok: false, error: "Enter a valid email" };
  const blocked = await guard("reset", 5, 60 * 60, turnstile);
  if (blocked) return { ok: false, error: blocked };

  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${SITE_URL}/auth/callback?next=/reset-password`,
  });
  // Same answer whether or not the email has an account.
  return { ok: true };
}
