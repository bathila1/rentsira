import "server-only";
import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import { createServiceClient } from "./supabase";
import { rateLimit, tooManyMessage } from "./ratelimit";
import { sendSms } from "./sms";
import { settingsData } from "@/settings";

/** "+94764790033" → "076 479 0033" for messages people read. */
const SUPPORT_WA = settingsData.SupportWhatsappNumber.replace(/^\+94/, "0").replace(/^(\d{3})(\d{3})(\d{4})$/, "$1 $2 $3");

/**
 * One-time codes sent by SMS.
 *
 * Codes are stored only as a peppered hash, expire after 10 minutes, allow 5
 * guesses, and work once. Sending is rate-limited per phone and per IP —
 * SMS endpoints are a favourite target for "SMS pumping" fraud, which bills
 * the site for every message an attacker triggers.
 */

type Purpose = "enquiry" | "owner_phone";

const TTL_MINUTES = 10;
const MAX_ATTEMPTS = 5;

function hashCode(code: string, phone: string, purpose: Purpose) {
  const pepper = process.env.OTP_PEPPER || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  return createHash("sha256").update(`${pepper}|${purpose}|${phone}|${code}`).digest("hex");
}

export async function issueOtp(opts: {
  phone: string;
  purpose: Purpose;
  ipHash: string;
  userId?: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const { phone, purpose, ipHash, userId } = opts;

  const perPhone = await rateLimit(`otp:phone:${phone}`, 3, 60 * 60);
  if (!perPhone.ok) return { ok: false, error: tooManyMessage(perPhone.retryAfter) };
  // Sri Lankan mobile networks put many phones behind one address, and codes
  // are now how everyone signs in — so this is per day, generous, and backed
  // by the bot check, the per-number limit and the site-wide daily cap.
  const perIp = await rateLimit(`otp:ip:${ipHash}`, 40, 24 * 60 * 60);
  if (!perIp.ok) return { ok: false, error: tooManyMessage(perIp.retryAfter) };
  // Global ceiling: caps the SMS bill even if an attacker rotates IPs.
  const global = await rateLimit("otp:global", Number(process.env.OTP_DAILY_CAP || 500), 24 * 60 * 60);
  if (!global.ok) return { ok: false, error: "Verification is busy right now. Please try again later." };

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const db = createServiceClient();
  const { error } = await db.from("otp_codes").insert({
    phone,
    purpose,
    user_id: userId ?? null,
    code_hash: hashCode(code, phone, purpose),
    expires_at: new Date(Date.now() + TTL_MINUTES * 60_000).toISOString(),
    ip_hash: ipHash,
  });
  if (error) {
    console.error("otp insert failed:", error.message);
    return { ok: false, error: "Could not send a code. Please try again." };
  }

  const sent = await sendSms(phone, `${code} is your renta.lk verification code. It expires in ${TTL_MINUTES} minutes. Never share it.`);
  if (!sent.ok) {
    // The code was never delivered: don't leave it usable.
    await db.from("otp_codes").delete().eq("phone", phone).eq("purpose", purpose).is("consumed_at", null);
    const messages = {
      not_configured: `Text messages aren’t switched on yet, so we can’t send your code. WhatsApp us on ${SUPPORT_WA} and we’ll verify your number for you.`,
      rejected: `Our SMS service couldn’t deliver the code right now. Please try again in a few minutes, or WhatsApp us on ${SUPPORT_WA}.`,
      unreachable: "We couldn’t reach our SMS service. Check your internet connection and try again.",
    } as const;
    return { ok: false, error: messages[sent.reason] };
  }
  return { ok: true };
}

export async function verifyOtp(opts: {
  phone: string;
  purpose: Purpose;
  code: string;
  userId?: string;
  /** false: check only, and use it up later with consumeOtp() — so a failed next step doesn't burn the code. */
  consume?: boolean;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const { phone, purpose, code, userId, consume = true } = opts;
  if (!/^\d{6}$/.test(code)) return { ok: false, error: "Enter the 6-digit code." };

  const db = createServiceClient();
  let query = db
    .from("otp_codes")
    .select("id, code_hash, attempts, expires_at")
    .eq("phone", phone)
    .eq("purpose", purpose)
    .is("consumed_at", null)
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false })
    .limit(1);
  if (userId) query = query.eq("user_id", userId);

  const { data } = await query.maybeSingle();
  if (!data) return { ok: false, error: "That code has expired. Send a new one." };
  if (data.attempts >= MAX_ATTEMPTS) return { ok: false, error: "Too many wrong codes. Send a new one." };

  await db.from("otp_codes").update({ attempts: data.attempts + 1 }).eq("id", data.id);

  const expected = Buffer.from(data.code_hash, "hex");
  const actual = Buffer.from(hashCode(code, phone, purpose), "hex");
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    return { ok: false, error: "That code isn’t right." };
  }

  if (consume) await consumeOtp(data.id);
  return { ok: true, id: data.id };
}

/** Uses a code up so it can never be entered again. */
export async function consumeOtp(id: string) {
  await createServiceClient().from("otp_codes").update({ consumed_at: new Date().toISOString() }).eq("id", id);
}
