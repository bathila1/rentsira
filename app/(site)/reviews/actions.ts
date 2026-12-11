"use server";

import { z } from "zod";
import { getProfile, getUser, isBlocked } from "@/lib/server/auth";
import { createServiceClient } from "@/lib/server/supabase";
import { clientIp, hashIp } from "@/lib/server/request";
import { rateLimit, tooManyMessage } from "@/lib/server/ratelimit";
import { verifyTurnstile } from "@/lib/server/turnstile";
import { refreshPublicData } from "@/lib/server/refresh";
import { notifyAdmins } from "@/lib/server/notify";
import { getListing } from "@/lib/listings";
import { getItem } from "@/lib/items";
import { REPORT_REASONS, checkComment, checkReply, displayName, isValidRating } from "@/lib/review-rules";
import type { PublicReview } from "@/lib/reviews";

/**
 * Ratings & reviews. Every write runs here with the service role, after:
 * sign-in → verified mobile number → not suspended → rate limits →
 * Cloudflare Turnstile. The ad's owner is always taken from the ad, never
 * from the form. Spec: docs/superpowers/specs/2026-12-11-reviews-design.md
 */

type Kind = "vehicle" | "item";
type Done = { ok: boolean; error?: string };
const kindSchema = z.enum(["vehicle", "item"]);
const uuid = z.string().uuid();
const RETURN_COLS = "id, listing_kind, listing_id, reviewer_name, rating, comment, owner_reply, owner_reply_at, created_at, status";
const SECURITY = "Please complete the security check and try again.";

export type ReviewState =
  | { signedIn: false }
  | { signedIn: true; verified: boolean; blocked: boolean; isOwner: boolean; mine: { id: string; rating: number; comment: string | null } | null };

const findAd = (kind: Kind, id: string) => (kind === "vehicle" ? getListing(id) : getItem(id));

/** What the rate sheet should show for this visitor. */
export async function myReviewState(kind: Kind, id: string): Promise<ReviewState> {
  if (!kindSchema.safeParse(kind).success || !uuid.safeParse(id).success) return { signedIn: false };
  const user = await getUser();
  if (!user) return { signedIn: false };
  const [profile, ad, mine] = await Promise.all([
    getProfile(user.id),
    findAd(kind, id),
    createServiceClient().from("reviews").select("id, rating, comment").eq("listing_kind", kind).eq("listing_id", id).eq("reviewer_id", user.id).maybeSingle(),
  ]);
  return {
    signedIn: true,
    verified: !!profile?.phone_verified,
    blocked: isBlocked(profile),
    isOwner: !!ad && ad.sellerId === user.id,
    mine: mine.data ?? null,
  };
}

export async function postReview(
  input: { kind: Kind; id: string; rating: number; comment?: string },
  turnstile?: string,
): Promise<{ ok: true; review: PublicReview; visible: boolean } | { ok: false; error: string }> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };

  // Free checks first, so a rejected comment doesn't use up the daily limit.
  const kind = kindSchema.safeParse(input?.kind);
  const id = uuid.safeParse(input?.id);
  if (!kind.success || !id.success) return { ok: false, error: "That ad is no longer available." };
  if (!isValidRating(input.rating)) return { ok: false, error: "Tap a star to rate." };
  const comment = checkComment(input.comment ?? "");
  if (!comment.ok) return { ok: false, error: comment.error };

  const ip = await clientIp();
  const perIp = await rateLimit(`review:ip:${hashIp(ip)}`, 10, 60 * 60);
  if (!perIp.ok) return { ok: false, error: tooManyMessage(perIp.retryAfter) };
  const perUser = await rateLimit(`review:user:${user.id}`, 5, 24 * 60 * 60);
  if (!perUser.ok) return { ok: false, error: tooManyMessage(perUser.retryAfter) };
  if (!(await verifyTurnstile(turnstile, ip))) return { ok: false, error: SECURITY };

  const profile = await getProfile(user.id);
  if (isBlocked(profile)) return { ok: false, error: "This account can’t post reviews." };
  if (!profile?.phone_verified || !profile.phone) return { ok: false, error: "Verify your mobile number to post a review." };

  const ad = await findAd(kind.data, id.data);
  if (!ad) return { ok: false, error: "That ad is no longer available." };
  if (ad.sellerId === user.id) return { ok: false, error: "You can’t rate your own ad." };

  const db = createServiceClient();
  if (ad.sellerId) {
    const { data: owner } = await db.from("profiles").select("phone").eq("id", ad.sellerId).maybeSingle();
    if (owner?.phone && owner.phone === profile.phone) return { ok: false, error: "You can’t rate your own ad." };
  }

  // No `status` here: editing a review an admin hid keeps it hidden.
  const { data, error } = await db
    .from("reviews")
    .upsert(
      {
        listing_kind: kind.data,
        listing_id: id.data,
        owner_id: ad.sellerId,
        reviewer_id: user.id,
        reviewer_name: displayName(profile.full_name),
        rating: input.rating,
        comment: comment.text,
        owner_seen: false,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "listing_kind,listing_id,reviewer_id" },
    )
    .select(RETURN_COLS)
    .single();
  if (error || !data) {
    console.error("review save failed:", error?.message);
    return { ok: false, error: "Couldn’t save your review. Please try again." };
  }

  refreshPublicData();
  notifyAdmins({ title: `New review ★${input.rating}`, body: `${ad.title}${comment.text ? `: ${comment.text.slice(0, 100)}` : ""}`, url: "/admin/reviews" });
  const { status, ...review } = data as PublicReview & { status: string };
  return { ok: true, review, visible: status === "visible" };
}

export async function deleteMyReview(kind: Kind, id: string): Promise<Done> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  if (!kindSchema.safeParse(kind).success || !uuid.safeParse(id).success) return { ok: false, error: "Not found." };
  const { error } = await createServiceClient().from("reviews").delete().eq("listing_kind", kind).eq("listing_id", id).eq("reviewer_id", user.id);
  if (error) return { ok: false, error: "Couldn’t delete it. Please try again." };
  refreshPublicData();
  return { ok: true };
}

/** One report per person per review; recounts the total. Never hides anything by itself. */
async function fileReport(reviewId: string, reporterKey: string, reason: string): Promise<Done> {
  const db = createServiceClient();
  const { data: review } = await db.from("reviews").select("id, rating, comment").eq("id", reviewId).maybeSingle();
  if (!review) return { ok: true }; // already gone
  const why = (REPORT_REASONS as readonly string[]).includes(reason) ? reason : "Other";
  const { error } = await db
    .from("review_reports")
    .upsert({ review_id: reviewId, reporter_key: reporterKey, reason: why }, { onConflict: "review_id,reporter_key", ignoreDuplicates: true });
  if (error) return { ok: false, error: "Couldn’t send the report. Please try again." };
  const { count } = await db.from("review_reports").select("review_id", { count: "exact", head: true }).eq("review_id", reviewId);
  await db.from("reviews").update({ report_count: count ?? 0 }).eq("id", reviewId);
  notifyAdmins({ title: "Review reported", body: `${why} · ★${review.rating}${review.comment ? ` · ${review.comment.slice(0, 80)}` : ""}`, url: "/admin/reviews" });
  return { ok: true };
}

/** Public "Report" link under a review. */
export async function reportReview(reviewId: string, reason: string, turnstile?: string): Promise<Done> {
  if (!uuid.safeParse(reviewId).success) return { ok: false, error: "Not found." };
  const ip = await clientIp();
  const ipHash = hashIp(ip);
  const limit = await rateLimit(`review-report:ip:${ipHash}`, 10, 60 * 60);
  if (!limit.ok) return { ok: false, error: tooManyMessage(limit.retryAfter) };
  if (!(await verifyTurnstile(turnstile, ip))) return { ok: false, error: SECURITY };
  const user = await getUser();
  return fileReport(reviewId, user ? `user:${user.id}` : `ip:${ipHash}`, reason);
}

async function ownerOnly(reviewId: string) {
  const user = await getUser();
  if (!user || !uuid.safeParse(reviewId).success) return null;
  if (isBlocked(await getProfile(user.id))) return null;
  const { data } = await createServiceClient().from("reviews").select("id").eq("id", reviewId).eq("owner_id", user.id).maybeSingle();
  return data ? user : null;
}

/** The ad owner's one public reply (empty text removes it). */
export async function replyToReview(reviewId: string, text: string): Promise<Done> {
  const user = await ownerOnly(reviewId);
  if (!user) return { ok: false, error: "Not found." };
  const limit = await rateLimit(`review-reply:user:${user.id}`, 30, 60 * 60);
  if (!limit.ok) return { ok: false, error: tooManyMessage(limit.retryAfter) };
  const reply = checkReply(text);
  if (!reply.ok) return { ok: false, error: reply.error };
  const { error } = await createServiceClient()
    .from("reviews")
    .update({ owner_reply: reply.text, owner_reply_at: reply.text ? new Date().toISOString() : null })
    .eq("id", reviewId)
    .eq("owner_id", user.id);
  if (error) return { ok: false, error: "Couldn’t save your reply. Please try again." };
  refreshPublicData();
  return { ok: true };
}

/** Owner reports a review on their own ad (signed in, so no Turnstile). */
export async function ownerReportReview(reviewId: string, reason: string): Promise<Done> {
  const user = await ownerOnly(reviewId);
  if (!user) return { ok: false, error: "Not found." };
  const limit = await rateLimit(`review-report:user:${user.id}`, 20, 60 * 60);
  if (!limit.ok) return { ok: false, error: tooManyMessage(limit.retryAfter) };
  return fileReport(reviewId, `user:${user.id}`, reason);
}
