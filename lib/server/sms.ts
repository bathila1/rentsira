import "server-only";

/**
 * SMS through SMSLenz (https://smslenz.lk/developers/api).
 * Needs SMSLENZ_USER_ID, SMSLENZ_API_KEY and SMSLENZ_SENDER_ID.
 */
export async function sendSms(phone07: string, message: string): Promise<boolean> {
  const userId = process.env.SMSLENZ_USER_ID;
  const apiKey = process.env.SMSLENZ_API_KEY;
  const senderId = process.env.SMSLENZ_SENDER_ID;
  const contact = `+94${phone07.replace(/^0/, "")}`;

  if (!userId || !apiKey || !senderId) {
    if (process.env.NODE_ENV !== "production") {
      // Local development without SMS credentials: show the message in the
      // server console so flows can be tested. Never happens in production.
      console.info(`[sms:dev] to ${contact}: ${message}`);
      return true;
    }
    console.error("SMS is not configured (SMSLENZ_USER_ID / SMSLENZ_API_KEY / SMSLENZ_SENDER_ID).");
    return false;
  }

  try {
    const res = await fetch("https://smslenz.lk/api/send-sms", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ user_id: userId, api_key: apiKey, sender_id: senderId, contact, message }),
      cache: "no-store",
    });
    const data = (await res.json().catch(() => null)) as { success?: boolean } | null;
    if (!res.ok || !data?.success) {
      console.error("SMS send failed:", res.status);
      return false;
    }
    return true;
  } catch (err) {
    console.error("SMS send error:", (err as Error).message);
    return false;
  }
}
