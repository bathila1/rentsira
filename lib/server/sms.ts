import "server-only";
import { reportProblem } from "./report";

/**
 * SMS through SMSLenz (https://smslenz.lk/developers/api).
 * Needs SMSLENZ_UID (or SMSLENZ_USER_ID), SMSLENZ_API_KEY and SMSLENZ_SENDER_ID.
 *
 * Returns *why* a send failed, so the person sees a message that matches the
 * real problem (and the logs say exactly what to fix).
 */
export type SmsResult =
  | { ok: true }
  | { ok: false; reason: "not_configured" | "rejected" | "unreachable" };

export async function sendSms(phone07: string, message: string): Promise<SmsResult> {
  const userId = process.env.SMSLENZ_UID || process.env.SMSLENZ_USER_ID;
  const apiKey = process.env.SMSLENZ_API_KEY;
  const senderId = process.env.SMSLENZ_SENDER_ID;
  const contact = `+94${phone07.replace(/^0/, "")}`;

  if (!userId || !apiKey || !senderId) {
    if (process.env.NODE_ENV !== "production") {
      // Local development without SMS credentials: show the message in the
      // server console so flows can be tested. Never happens in production.
      console.info(`[sms:dev] to ${contact}: ${message}`);
      return { ok: true };
    }
    const missing = [!userId && "SMSLENZ_UID", !apiKey && "SMSLENZ_API_KEY", !senderId && "SMSLENZ_SENDER_ID"].filter(Boolean);
    console.error(`SMS is not configured — missing ${missing.join(", ")} in the server environment.`);
    reportProblem(`SMS not configured: missing ${missing.join(", ")}`, "sms");
    return { ok: false, reason: "not_configured" };
  }

  try {
    const res = await fetch("https://smslenz.lk/api/send-sms", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ user_id: userId, api_key: apiKey, sender_id: senderId, contact, message }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    const data = (await res.json().catch(() => null)) as { success?: boolean; message?: string } | null;
    if (!res.ok || !data?.success) {
      // e.g. low balance or an unapproved sender ID — logged for the admin.
      console.error("SMS rejected by SMSLenz:", res.status, String(data?.message ?? "").slice(0, 200));
      reportProblem(`SMS rejected by SMSLenz (${res.status}): ${String(data?.message ?? "").slice(0, 150)}`, "sms");
      return { ok: false, reason: "rejected" };
    }
    return { ok: true };
  } catch (err) {
    console.error("SMS provider unreachable:", (err as Error).message);
    reportProblem(`SMS provider unreachable: ${(err as Error).message}`, "sms");
    return { ok: false, reason: "unreachable" };
  }
}
