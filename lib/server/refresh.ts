import "server-only";
import { revalidateTag } from "next/cache";
import { PUBLIC_DATA_TAG } from "@/utils/supabase/public";

/**
 * After anything that changes what the public sees (an ad posted, edited,
 * paused, deleted, boosted or moderated): mark the cached public reads as
 * stale so pages pick up the change on their next visit.
 *
 * "max" = stale-while-revalidate: visitors keep getting the cached page while
 * one background refresh fetches the new data. (It used to expire everything
 * at once and purge every page, so each owner action sent a burst of database
 * reads from visitors and crawlers together — which used up Supabase's free
 * Disk IO budget during the campaign.) Pages that read this data are
 * invalidated through the tag; the dashboard and admin are always fresh.
 */
export function refreshPublicData() {
  revalidateTag(PUBLIC_DATA_TAG, "max");
}
