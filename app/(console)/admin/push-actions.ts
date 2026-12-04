"use server";

import { z } from "zod";
import { requireAdmin } from "@/lib/server/auth";
import { createServiceClient } from "@/lib/server/supabase";
import { sendToAdmins } from "@/lib/server/notify";

const subSchema = z.object({
  endpoint: z.string().url().max(1000).startsWith("https://"),
  keys: z.object({ p256dh: z.string().min(10).max(200), auth: z.string().min(8).max(100) }),
});

type Result = { ok: true; sent?: number } | { ok: false; error: string };

/** Saves this device so admin notifications reach it. Admins only. */
export async function savePushSubscription(sub: unknown, userAgent: string): Promise<Result> {
  const { user } = await requireAdmin();
  const parsed = subSchema.safeParse(sub);
  if (!parsed.success) return { ok: false, error: "This device returned an invalid subscription." };
  const { endpoint, keys } = parsed.data;
  const { error } = await createServiceClient()
    .from("push_subscriptions")
    .upsert(
      { user_id: user.id, endpoint, p256dh: keys.p256dh, auth: keys.auth, user_agent: String(userAgent ?? "").slice(0, 300) },
      { onConflict: "endpoint" },
    );
  if (error) return { ok: false, error: "Couldn’t save this device. Has the push_subscriptions migration been run?" };
  return { ok: true };
}

export async function removePushSubscription(endpoint: string): Promise<Result> {
  const { user } = await requireAdmin();
  await createServiceClient().from("push_subscriptions").delete().eq("endpoint", String(endpoint).slice(0, 1000)).eq("user_id", user.id);
  return { ok: true };
}

export async function sendTestPush(): Promise<Result> {
  await requireAdmin();
  const sent = await sendToAdmins({ title: "renta.lk notifications are on", body: "You’ll get a ping for new users, ads, item types, payments and messages.", url: "/admin", tag: "test" });
  return sent ? { ok: true, sent } : { ok: false, error: "No device received it. Check the VAPID keys are set in Vercel." };
}
