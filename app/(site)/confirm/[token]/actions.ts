"use server";

import { createServiceClient } from "@/lib/server/supabase";
import { declineAssisted, publishAssisted } from "@/lib/server/assisted";
import { rateLimit, tooManyMessage } from "@/lib/server/ratelimit";
import { clientIp, hashIp } from "@/lib/server/request";
import { notifyAdmins } from "@/lib/server/notify";
import { refreshPublicData } from "@/lib/server/refresh";

type Result = { ok: true; path?: string } | { ok: false; error: string };

/** The token is the customer's permission; look it up, still valid and unused. */
async function findByToken(token: string) {
  if (!/^[A-Za-z0-9_-]{24,64}$/.test(token)) return null;
  const { data } = await createServiceClient()
    .from("ad_confirmations")
    .select("listing_id, name, expires_at, confirmed_at, declined_at")
    .eq("token", token)
    .maybeSingle();
  if (!data || data.confirmed_at || new Date(data.expires_at) < new Date()) return null;
  return data;
}

async function limited() {
  const r = await rateLimit(`confirm-ad:${hashIp(await clientIp())}`, 20, 60 * 60);
  return r.ok ? null : tooManyMessage(r.retryAfter);
}

export async function publishFromLink(token: string): Promise<Result> {
  const busy = await limited();
  if (busy) return { ok: false, error: busy };
  const c = await findByToken(token);
  if (!c) return { ok: false, error: "This link has expired or was already used. Ask us for a new one." };
  const r = await publishAssisted(c.listing_id, "link");
  if (!r.ok) return r;
  refreshPublicData();
  notifyAdmins({ title: "Customer published their ad", body: `${c.name ?? "A customer"} confirmed the ad you posted for them.`, url: `/admin/listings/${c.listing_id}` });
  return { ok: true, path: r.path };
}

export async function declineFromLink(token: string): Promise<Result> {
  const busy = await limited();
  if (busy) return { ok: false, error: busy };
  const c = await findByToken(token);
  if (!c) return { ok: false, error: "This link has expired or was already used." };
  await declineAssisted(c.listing_id);
  notifyAdmins({ title: "Customer said the ad isn’t right", body: `${c.name ?? "A customer"} declined the ad you posted. Call them to fix it.`, url: `/admin/listings/${c.listing_id}` });
  return { ok: true };
}
