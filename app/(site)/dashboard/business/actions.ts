"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/server/auth";
import { createServiceClient, ownerPhotoPrefix } from "@/lib/server/supabase";
import { rateLimit, tooManyMessage } from "@/lib/server/ratelimit";
import { notifyAdmins } from "@/lib/server/notify";
import { refreshPublicData } from "@/lib/server/refresh";
import { businessSchema, fieldErrors, type BusinessInput } from "@/lib/validation";

type Result = { ok: true; status: string; slug: string } | { ok: false; error: string; fields?: Record<string, string> };

/** Slugs a page can't take: they'd read like our own pages. */
const RESERVED = new Set(["admin", "renta", "rentalk", "renta-lk", "support", "help", "official", "new", "edit"]);

export async function checkSlug(slug: string, exceptId: string | null): Promise<string | null> {
  if (RESERVED.has(slug)) return "That address is reserved. Try another.";
  let q = createServiceClient().from("businesses").select("id").eq("slug", slug);
  if (exceptId) q = q.neq("id", exceptId);
  const { data, error } = await q.maybeSingle();
  if (error && /relation|does not exist|schema cache/i.test(error.message)) return "Business pages aren’t switched on yet.";
  return data ? "That address is taken. Try another." : null;
}

/**
 * Create or edit the signed-in owner's page. A new page waits for an admin's
 * approval; once approved, edits show straight away. A rejected page goes
 * back to review when it's edited.
 */
export async function saveMyBusiness(input: BusinessInput): Promise<Result> {
  const { user } = await requireUser();
  const limit = await rateLimit(`business-save:${user.id}`, 20, 60 * 60);
  if (!limit.ok) return { ok: false, error: tooManyMessage(limit.retryAfter) };

  const parsed = businessSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the highlighted fields.", fields: fieldErrors(parsed.error) };
  const v = parsed.data;
  const db = createServiceClient();
  const { data: mine, error: readErr } = await db.from("businesses").select("id, status, logo_url, cover_url").eq("owner_id", user.id).maybeSingle();
  if (readErr) return { ok: false, error: "Business pages aren’t switched on yet. Try again soon." };

  // Photos they uploaded, or the ones already on their page (a page we made
  // for them keeps the photos we uploaded).
  const prefix = ownerPhotoPrefix(user.id);
  const okPhoto = (u: string) => !u || u.startsWith(prefix) || u === mine?.logo_url || u === mine?.cover_url;
  if (!okPhoto(v.logo_url) || !okPhoto(v.cover_url)) return { ok: false, error: "Upload the logo and cover photo here." };
  const taken = await checkSlug(v.slug, mine?.id ?? null);
  if (taken) return { ok: false, error: taken, fields: { slug: taken } };

  const row = {
    name: v.name, slug: v.slug, tagline: v.tagline || null, about: v.about || null,
    logo_url: v.logo_url || null, cover_url: v.cover_url || null, phone: v.phone, whatsapp: v.whatsapp || null,
    district: v.district, address: v.address || null, updated_at: new Date().toISOString(),
  };

  if (mine) {
    const status = mine.status === "rejected" ? "pending" : mine.status;
    const { error } = await db.from("businesses").update({ ...row, status, ...(status === "pending" ? { reject_reason: null } : {}) }).eq("id", mine.id);
    if (error) return { ok: false, error: "Couldn’t save your page. Try again." };
    if (mine.status === "rejected") notifyAdmins({ title: "Business page to review", body: v.name, url: "/admin/businesses?status=pending" });
    refreshPublicData();
    revalidatePath("/dashboard", "layout");
    return { ok: true, status, slug: v.slug };
  }

  const { error } = await db.from("businesses").insert({ ...row, owner_id: user.id, status: "pending" });
  if (error) return { ok: false, error: /owner_unique/.test(error.message) ? "You already have a page." : "Couldn’t create your page. Try again." };
  notifyAdmins({ title: "Business page to review", body: `${v.name} · ${v.district}`, url: "/admin/businesses?status=pending" });
  revalidatePath("/dashboard", "layout");
  return { ok: true, status: "pending", slug: v.slug };
}
