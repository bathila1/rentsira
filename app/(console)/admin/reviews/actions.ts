"use server";

import { z } from "zod";
import { requireAdmin } from "@/lib/server/auth";
import { createServiceClient } from "@/lib/server/supabase";
import { audit } from "@/lib/server/audit";
import { refreshPublicData } from "@/lib/server/refresh";

/** Review moderation. requireAdmin() first in each — actions are callable directly. */
type Result = { ok: true } | { ok: false; error: string };
const uuid = z.string().uuid();

export async function setReviewStatus(reviewId: string, status: "visible" | "hidden"): Promise<Result> {
  const { user } = await requireAdmin();
  if (!uuid.safeParse(reviewId).success || (status !== "visible" && status !== "hidden")) return { ok: false, error: "Invalid review." };
  const { error } = await createServiceClient().from("reviews").update({ status }).eq("id", reviewId);
  if (error) return { ok: false, error: error.message };
  await audit(user.id, status === "hidden" ? "review.hide" : "review.show", "review", reviewId);
  refreshPublicData();
  return { ok: true };
}

export async function deleteReview(reviewId: string): Promise<Result> {
  const { user } = await requireAdmin();
  if (!uuid.safeParse(reviewId).success) return { ok: false, error: "Invalid review." };
  const { error } = await createServiceClient().from("reviews").delete().eq("id", reviewId);
  if (error) return { ok: false, error: error.message };
  await audit(user.id, "review.delete", "review", reviewId);
  refreshPublicData();
  return { ok: true };
}
