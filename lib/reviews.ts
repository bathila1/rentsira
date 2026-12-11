import { cache } from "react";
import { createPublicClient } from "@/utils/supabase/public";
import { summarize } from "./review-rules";

export type PublicReview = {
  id: string;
  listing_kind: "vehicle" | "item";
  listing_id: string;
  reviewer_name: string;
  rating: number;
  comment: string | null;
  owner_reply: string | null;
  owner_reply_at: string | null;
  created_at: string;
};
export type ReviewBlock = { count: number; average: number; reviews: PublicReview[] };

const VIEW = "reviews_public";
const COLS = "id, listing_kind, listing_id, reviewer_name, rating, comment, owner_reply, owner_reply_at, created_at";
// ~350 bytes a row → 3,000 rows ≈ 1 MB, under Next's 2 MB fetch-cache entry limit.
const REVIEW_CAP = 3000;
const EMPTY: ReviewBlock = { count: 0, average: 0, reviews: [] };

/**
 * Every visible review in one cached read (tag "public-data"), shared by all
 * ad pages — the same "snapshot" pattern as lib/listings.ts. Null when the
 * table is missing or has outgrown the cap (callers fall back per ad).
 */
export const getReviewSnapshot = cache(async (): Promise<PublicReview[] | null> => {
  const { data, error } = await createPublicClient().from(VIEW).select(COLS).order("created_at", { ascending: false }).limit(REVIEW_CAP + 1);
  if (error || !data || data.length > REVIEW_CAP) return null;
  return data as PublicReview[];
});

/** Reviews for one ad, newest first. Never throws: no table yet → no reviews. */
export const getReviewsFor = cache(async (kind: "vehicle" | "item", id: string): Promise<ReviewBlock> => {
  try {
    const snap = await getReviewSnapshot();
    let rows: PublicReview[];
    if (snap) rows = snap.filter((r) => r.listing_kind === kind && r.listing_id === id);
    else {
      const { data, error } = await createPublicClient()
        .from(VIEW)
        .select(COLS)
        .eq("listing_kind", kind)
        .eq("listing_id", id)
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) return EMPTY;
      rows = (data ?? []) as PublicReview[];
    }
    return { ...summarize(rows.map((r) => r.rating)), reviews: rows };
  } catch {
    return EMPTY;
  }
});
