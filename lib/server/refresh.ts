import "server-only";
import { revalidatePath, revalidateTag } from "next/cache";
import { PUBLIC_DATA_TAG } from "@/utils/supabase/public";

/**
 * After anything that changes what the public sees (an ad posted, edited,
 * paused, deleted, boosted or moderated): drop the cached public reads and
 * the cached pages, so the change shows on the next visit — not an hour later.
 */
export function refreshPublicData() {
  revalidateTag(PUBLIC_DATA_TAG, { expire: 0 });
  revalidatePath("/", "layout");
}
