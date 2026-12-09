import "server-only";
import { revalidateTag } from "next/cache";
import { PUBLIC_DATA_TAG } from "@/utils/supabase/public";

/**
 * After anything that changes what the public sees (an ad posted, edited,
 * paused, deleted, boosted or moderated): expire the cached public reads so
 * the very next visit shows the change.
 *
 * { expire: 0 } is affordable because public pages share a few whole-table
 * reads (lib/listings.ts, lib/items.ts, lib/business.ts — "snapshots"), so a
 * refresh costs about six database reads however many pages there are. (Before
 * the snapshots, each page had its own reads — ~1,000 in all — and expiring
 * them all at once sent a burst of reads that used up Supabase's free Disk IO
 * budget during the campaign.) In a Server Action this also refreshes the
 * owner's own screen.
 */
export function refreshPublicData() {
  revalidateTag(PUBLIC_DATA_TAG, { expire: 0 });
}
