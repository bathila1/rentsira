import webpush from "web-push";
import { createClient } from "@supabase/supabase-js";

/**
 * Sending push notifications to admins' phones — the part shared by
 * notifyAdmins() (lib/server/notify.ts) and the error reporter, which also
 * runs from instrumentation.ts. That file can't import modules marked
 * "server-only", so this one isn't; it still only ever runs on the server
 * (it needs the service key and VAPID private key, which the browser never has).
 */

function serviceClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export type AdminNotice = { title: string; body: string; url: string; tag?: string };

let configured: boolean | null = null;
function configure() {
  if (configured !== null) return configured;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  try {
    if (pub && priv) webpush.setVapidDetails(process.env.VAPID_SUBJECT || "https://renta.lk", pub, priv);
    configured = !!(pub && priv);
  } catch (e) {
    console.error("push: bad VAPID keys:", (e as Error).message);
    configured = false;
  }
  return configured;
}

/** Sends now. Returns how many devices it reached. */
export async function sendToAdmins(n: AdminNotice): Promise<number> {
  if (!configure()) return 0;
  const db = serviceClient();
  // Only devices of people who are admins right now — a demoted admin stops
  // receiving straight away.
  const { data: admins } = await db.from("profiles").select("id").eq("user_role", "admin");
  const ids = (admins ?? []).map((a) => a.id);
  if (!ids.length) return 0;
  const { data: subs } = await db.from("push_subscriptions").select("id, endpoint, p256dh, auth").in("user_id", ids);
  if (!subs?.length) return 0;

  const payload = JSON.stringify({
    title: n.title.slice(0, 80),
    body: n.body.slice(0, 200),
    url: n.url.startsWith("/") ? n.url : "/admin",
    tag: n.tag,
  });
  let sent = 0;
  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, {
          TTL: 60 * 60 * 24,
          urgency: "high",
          timeout: 8000,
        });
        sent++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        // 404/410: the phone removed the app or turned notifications off.
        if (code === 404 || code === 410) await db.from("push_subscriptions").delete().eq("id", s.id);
        else console.error("push failed:", code ?? (e as Error).message);
      }
    }),
  );
  return sent;
}

