"use server";

import { createClient } from "@/utils/supabase/server";
import { createServiceClient } from "@/lib/server/supabase";
import { notifyAdmins } from "@/lib/server/notify";
import { clientIp, hashIp } from "@/lib/server/request";
import { rateLimit, tooManyMessage } from "@/lib/server/ratelimit";
import { verifyTurnstile } from "@/lib/server/turnstile";
import { consumeOtp, issueOtp, verifyOtp } from "@/lib/server/otp";
import { markPhoneVerified } from "@/lib/server/claims";
import { profileSchema, slMobile } from "@/lib/validation";
import { isPhoneEmail, phoneEmail } from "@/lib/phone-account";
import { startSessionFor } from "@/lib/server/phone-auth";
import { isBlockedStatus } from "@/lib/server/auth";
import { SITE_URL } from "@/utils/seo";
import { reportProblem } from "@/lib/server/report";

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
  if (!EMAIL.test(email) || isPhoneEmail(email) || typeof password !== "string" || !password || password.length > 128) {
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

// ─── Mobile number sign-in / sign-up (the main way in) ──────────

const SUPPORT = "WhatsApp us on 076 479 0033";

/**
 * Step 1 of signing in or creating an account: text a code to the number.
 *
 * It answers the same whether or not the number has an account, so it can't
 * be used to find out who is registered. Guarded against SMS abuse ("SMS
 * pumping") in layers: a Cloudflare bot check on every send (resends too),
 * 10 sends an hour per device, and inside issueOtp 3 codes an hour per number,
 * 40 a day per device and a daily cap for the whole site. Only Sri Lankan
 * mobile numbers are accepted.
 */
export async function sendSignInCode(phoneRaw: string, turnstile?: string): Promise<Result & { phone?: string }> {
  const phone = slMobile.safeParse(phoneRaw);
  if (!phone.success) {
    const msg = phone.error.issues[0]?.message ?? "Enter your mobile number";
    return { ok: false, error: msg, fields: { phone: msg } };
  }
  const blocked = await guard("signin-code", 10, 60 * 60, turnstile);
  if (blocked) return { ok: false, error: blocked };

  const sent = await issueOtp({ phone: phone.data, purpose: "owner_phone", ipHash: hashIp(await clientIp()) });
  if (!sent.ok) return { ok: false, error: sent.error };
  return { ok: true, phone: phone.data };
}

type VerifyResult =
  | { ok: true; isNew: boolean }
  | { ok: false; error: string; fields?: Record<string, string>; needName?: boolean; emailAccount?: boolean };

/**
 * Step 2: the code proves the number. Then:
 *   · the number is verified on an account → sign in to it;
 *   · no account yet → ask for a name (the code stays valid meanwhile), then
 *     create the account, already verified, and sign in.
 * Only a VERIFIED number ever opens an account: a number someone merely
 * typed into a profile proves nothing, so it never grants access to it.
 * The code is used up only once the person is signed in.
 */
export async function verifySignInCode(input: { phone: string; code: string; name?: string }): Promise<VerifyResult> {
  const phone = slMobile.safeParse(input?.phone ?? "");
  if (!phone.success) return { ok: false, error: "Enter your mobile number again.", fields: { phone: "Enter a Sri Lankan mobile number" } };
  const code = String(input?.code ?? "").replace(/\D/g, "");

  const ipHash = hashIp(await clientIp());
  const perIp = await rateLimit(`signin-verify:ip:${ipHash}`, 30, 60 * 60);
  if (!perIp.ok) return { ok: false, error: tooManyMessage(perIp.retryAfter) };
  const perPhone = await rateLimit(`signin-verify:phone:${phone.data}`, 15, 60 * 60);
  if (!perPhone.ok) return { ok: false, error: tooManyMessage(perPhone.retryAfter) };

  const otp = await verifyOtp({ phone: phone.data, purpose: "owner_phone", code, consume: false });
  if (!otp.ok) return otp;

  let db;
  try {
    db = createServiceClient();
  } catch {
    return { ok: false, error: "Sign-in is temporarily unavailable. Please try again shortly." };
  }

  // Existing account with this number verified → sign in.
  const { data: owners, error: lookupError } = await db
    .from("profiles")
    .select("id, user_status")
    .eq("phone", phone.data)
    .eq("phone_verified", true)
    .limit(2);
  if (lookupError) return { ok: false, error: "We couldn’t sign you in just now. Please try again." };
  if ((owners?.length ?? 0) > 1) {
    return { ok: false, error: `This number is on more than one account. ${SUPPORT} and we’ll sort it out.` };
  }
  if (owners?.length === 1) {
    if (isBlockedStatus(owners[0].user_status)) return { ok: false, error: `This account is suspended. ${SUPPORT} for help.` };
    const session = await startSessionFor(owners[0].id);
    if (!session.ok) return session;
    await consumeOtp(otp.id);
    return { ok: true, isNew: false };
  }

  // No account yet: ask for a name first (keeps the code valid).
  if (!input.name?.trim()) {
    const { count } = await db
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("phone", phone.data)
      .eq("phone_verified", false);
    return { ok: false, error: "", needName: true, emailAccount: (count ?? 0) > 0 };
  }
  const name = profileSchema.shape.full_name.safeParse(input.name);
  if (!name.success) return { ok: false, error: "", needName: true, fields: { full_name: name.error.issues[0]?.message ?? "Enter your name" } };

  const email = phoneEmail(phone.data);
  let userId: string | null = null;
  const { data: created, error: createError } = await db.auth.admin.createUser({
    email,
    email_confirm: true,
    user_metadata: { full_name: name.data, phone: phone.data, phoneWhatsapp: phone.data, is_verified: false, signup: "phone" },
  });
  if (created?.user) {
    userId = created.user.id;
  } else if (/exist|already|registered/i.test(`${createError?.code ?? ""} ${createError?.message ?? ""}`)) {
    // An earlier attempt created the account but stopped before verifying it:
    // find that phone account (its placeholder email is this number's) and finish.
    const { data: candidates } = await db.from("profiles").select("id").eq("phone", phone.data).limit(10);
    for (const c of candidates ?? []) {
      const { data: u } = await db.auth.admin.getUserById(c.id);
      if (u?.user?.email?.toLowerCase() === email) {
        userId = c.id;
        break;
      }
    }
  }
  if (!userId) {
    console.error("phone sign-up: createUser failed:", createError?.message);
    reportProblem(`Mobile sign-up: createUser failed: ${createError?.message ?? "unknown"}`, "sign-up");
    return { ok: false, error: "We couldn’t create your account just now. Please try again." };
  }

  await markPhoneVerified(userId, phone.data);
  // The profile trigger doesn't copy WhatsApp: same number unless they change it.
  await db.from("profiles").update({ phoneWhatsapp: phone.data }).eq("id", userId).is("phoneWhatsapp", null);
  const session = await startSessionFor(userId);
  if (!session.ok) return session;
  await consumeOtp(otp.id);
  notifyAdmins({ title: "New user signed up", body: `${name.data} · ${phone.data} ✓`, url: "/admin/users" });
  return { ok: true, isNew: true };
}

export async function sendPasswordReset(emailRaw: string, turnstile?: string): Promise<Result> {
  const email = String(emailRaw ?? "").trim().toLowerCase().slice(0, 254);
  if (!EMAIL.test(email)) return { ok: false, error: "Enter a valid email" };
  const blocked = await guard("reset", 5, 60 * 60, turnstile);
  if (blocked) return { ok: false, error: blocked };
  // Mobile-number accounts have no password and their email is a placeholder
  // that can't receive mail: never send there (bounces hurt our sender name).
  if (isPhoneEmail(email)) return { ok: true };

  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${SITE_URL}/auth/callback?next=/reset-password`,
  });
  // Same answer whether or not the email has an account.
  return { ok: true };
}
