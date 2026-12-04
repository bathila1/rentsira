"use server";

import { refreshPublicData } from "@/lib/server/refresh";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/server/auth";
import { createServiceClient, createUserClient, ownerPhotoPrefix, PHOTO_BUCKET } from "@/lib/server/supabase";
import { rateLimit, tooManyMessage } from "@/lib/server/ratelimit";
import { notifyAdmins } from "@/lib/server/notify";
import { getCategory, itemTypeSlug, slugify } from "@/lib/catalog";
import { fieldErrors, itemSchema, type ItemInput } from "@/lib/validation";

/**
 * Item ad actions (tents, BBQ machines, speakers, …). Same rules as vehicle
 * listings: re-check the session, validate, rate limit, and only touch rows
 * the caller owns. Row level security and the item_listings_guard trigger
 * enforce the same thing again in the database — an owner can never set
 * their own ad live past review, boost it, or move it to another account.
 */

type Result<T = unknown> = { ok: true; data?: T } | { ok: false; error: string; fields?: Record<string, string> };

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function refreshPublic() {
  refreshPublicData();
}

/** "Inflatable bouncer" → "Inflatable Bouncer"; plural is a best guess the admin can fix. */
function titleCase(v: string) {
  return v.trim().replace(/\s+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
function pluralOf(noun: string) {
  if (/(s|x|z|ch|sh)$/i.test(noun)) return `${noun}es`;
  if (/[^aeiou]y$/i.test(noun)) return `${noun.slice(0, -1)}ies`;
  return `${noun}s`;
}

/**
 * Which type an ad goes under. Known types (built-in or admin-approved) are
 * used directly. A new name becomes a *pending* item_types row; the ad waits
 * for review with it and goes live when an admin approves or merges the type.
 */
async function resolveType(
  supabase: Awaited<ReturnType<typeof createUserClient>>,
  userId: string,
  section: string,
  typeSlug: string,
  newType: string,
): Promise<{ ok: true; slug: string; pendingTypeId: string | null } | { ok: false; error: string }> {
  const known = async (slug: string) => {
    const builtIn = getCategory(slug);
    if (builtIn) return builtIn.kind === "item" && builtIn.section === section;
    const { data } = await supabase.from("item_types").select("section, status").eq("slug", slug).maybeSingle();
    return data?.status === "approved" && data.section === section;
  };

  if (typeSlug) {
    return (await known(typeSlug)) ? { ok: true, slug: typeSlug, pendingTypeId: null } : { ok: false, error: "Pick an item type from the list." };
  }

  const noun = titleCase(newType);
  const slug = itemTypeSlug(noun);
  if (!slugify(noun)) return { ok: false, error: "Enter the name of the item." };
  // Someone already added it (or it exists under that name): just use it.
  if (await known(slug)) return { ok: true, slug, pendingTypeId: null };

  const { data: existing } = await supabase.from("item_types").select("id, status, section").eq("slug", slug).maybeSingle();
  if (existing?.status === "pending" && existing.section === section) {
    return { ok: true, slug, pendingTypeId: existing.id };
  }
  if (existing) return { ok: false, error: "That item type isn’t available. Pick one from the list, or contact us." };

  const limit = await rateLimit(`item-type:${userId}`, 5, 24 * 60 * 60);
  if (!limit.ok) return { ok: false, error: tooManyMessage(limit.retryAfter) };

  const { data, error } = await supabase
    .from("item_types")
    .insert({ slug, noun, plural: pluralOf(noun), section, suggested_by: userId })
    .select("id")
    .single();
  if (error || !data) return { ok: false, error: "Couldn’t add that item type. Please try again." };
  notifyAdmins({ title: "New item type to approve", body: `“${noun}” in ${section}`, url: "/admin/items" });
  return { ok: true, slug, pendingTypeId: data.id };
}

export async function saveItem(id: string | null, input: ItemInput): Promise<Result<{ id: string; pending: boolean }>> {
  const { user, profile } = await requireUser();
  if (!profile?.phone) return { ok: false, error: "Add your mobile number so renters can call you." };
  const limit = await rateLimit(`item-save:${user.id}`, 30, 60 * 60);
  if (!limit.ok) return { ok: false, error: tooManyMessage(limit.retryAfter) };

  const parsed = itemSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the highlighted fields.", fields: fieldErrors(parsed.error) };
  const v = parsed.data;

  // Photos must be ones this owner uploaded — never someone else's URLs.
  const prefix = ownerPhotoPrefix(user.id);
  if (!v.image_urls.every((u) => u.startsWith(prefix))) {
    return { ok: false, error: "One of the photos isn’t yours. Remove it and upload again." };
  }

  const supabase = await createUserClient();
  const type = await resolveType(supabase, user.id, v.section, v.type_slug, v.new_type);
  if (!type.ok) return { ok: false, error: type.error, fields: { type_slug: type.error } };

  const row = {
    section: v.section,
    type_slug: type.slug,
    pending_type_id: type.pendingTypeId,
    title: v.title,
    description: v.description,
    district: v.district,
    town: v.town || null,
    price_daily: v.price_daily,
    price_weekly: v.price_weekly,
    price_event: v.price_event,
    quantity: v.quantity,
    delivery: v.delivery,
    image_urls: v.image_urls,
    // Only sent when a pin is set, so posting still works before the
    // 20261204 migration adds these columns.
    // When editing they're always sent, so "Remove pin" clears a saved one.
    ...(id || (v.latitude != null && v.longitude != null)
      ? { latitude: v.latitude ?? null, longitude: v.longitude ?? null }
      : {}),
  };

  if (id) {
    if (!uuid.test(id)) return { ok: false, error: "Ad not found." };
    const { data, error } = await supabase
      .from("item_listings")
      .update(row)
      .eq("id", id)
      .eq("owner_id", user.id)
      .select("id, status")
      .maybeSingle();
    if (error || !data) return { ok: false, error: "Couldn’t save that ad." };
    refreshPublic();
    return { ok: true, data: { id, pending: data.status === "pending_review" } };
  }

  // Per-account cap, so the site can't be flooded from one account.
  const { count } = await supabase
    .from("item_listings")
    .select("id", { count: "exact", head: true })
    .eq("owner_id", user.id);
  if ((count ?? 0) >= Number(process.env.MAX_ITEM_ADS_PER_OWNER || 30)) {
    return { ok: false, error: "You’ve reached the ad limit for your account. Contact us to raise it." };
  }

  const { data, error } = await supabase
    .from("item_listings")
    .insert({ ...row, owner_id: user.id })
    .select("id, status")
    .single();
  if (error || !data) return { ok: false, error: "Couldn’t post the ad. Please try again." };
  refreshPublic();
  notifyAdmins({
    title: data.status === "pending_review" ? "Item ad to review" : "New item ad live",
    body: `${v.title} · ${v.district}`,
    url: "/admin/items",
  });
  revalidatePath("/dashboard", "layout");
  return { ok: true, data: { id: data.id, pending: data.status === "pending_review" } };
}

export async function setItemPaused(id: string, paused: boolean): Promise<Result> {
  const { user } = await requireUser();
  if (!uuid.test(id)) return { ok: false, error: "Ad not found." };
  const supabase = await createUserClient();
  const { data } = await supabase
    .from("item_listings")
    .update({ status: paused ? "paused" : "active" })
    .eq("id", id)
    .eq("owner_id", user.id)
    .in("status", ["active", "paused"])
    .select("id")
    .maybeSingle();
  if (!data) return { ok: false, error: "That ad can’t be changed right now." };
  refreshPublic();
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

export async function deleteItem(id: string): Promise<Result> {
  const { user } = await requireUser();
  if (!uuid.test(id)) return { ok: false, error: "Ad not found." };
  const supabase = await createUserClient();
  const { data } = await supabase
    .from("item_listings")
    .delete()
    .eq("id", id)
    .eq("owner_id", user.id)
    .select("image_urls")
    .maybeSingle();
  if (!data) return { ok: false, error: "Couldn’t delete that ad." };

  // Remove the photos too, but only from this owner's own folder.
  const prefix = ownerPhotoPrefix(user.id);
  const base = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${PHOTO_BUCKET}/`;
  const paths = ((data.image_urls as string[]) ?? []).filter((u) => u.startsWith(prefix)).map((u) => u.slice(base.length));
  if (paths.length) {
    try {
      await createServiceClient().storage.from(PHOTO_BUCKET).remove(paths);
    } catch {
      // Orphaned photos are harmless; never fail the delete over them.
    }
  }
  refreshPublic();
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}
