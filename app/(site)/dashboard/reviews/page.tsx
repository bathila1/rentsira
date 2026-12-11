import Link from "next/link";
import { requireUser } from "@/lib/server/auth";
import { createServiceClient } from "@/lib/server/supabase";
import { getListing } from "@/lib/listings";
import { getItem } from "@/lib/items";
import Stars from "@/components/site/reviews/Stars";
import ReplyBox from "./ReplyBox";

type Row = {
  id: string;
  listing_kind: "vehicle" | "item";
  listing_id: string;
  reviewer_name: string;
  rating: number;
  comment: string | null;
  owner_reply: string | null;
  status: string;
  owner_seen: boolean;
  created_at: string;
};

/** Reviews on the signed-in owner's ads, newest first. Opening the page marks them seen. */
export default async function OwnerReviews() {
  const { user } = await requireUser("/dashboard/reviews");
  const db = createServiceClient();
  const { data, error } = await db
    .from("reviews")
    .select("id, listing_kind, listing_id, reviewer_name, rating, comment, owner_reply, status, owner_seen, created_at")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false })
    .limit(200);
  const rows = (data ?? []) as Row[];
  const keys = [...new Set(rows.map((r) => `${r.listing_kind}:${r.listing_id}`))];
  const ads = new Map(
    await Promise.all(
      keys.map(async (k) => {
        const [kind, id] = k.split(":");
        return [k, kind === "vehicle" ? await getListing(id) : await getItem(id)] as const;
      }),
    ),
  );
  if (rows.some((r) => !r.owner_seen)) await db.from("reviews").update({ owner_seen: true }).eq("owner_id", user.id).eq("owner_seen", false);

  return (
    <div className="flex flex-col gap-4">
      <h2 className="title-2">Reviews</h2>
      {error && <p className="card px-5 py-4 text-[14px] text-ink-2">Reviews aren’t available yet.</p>}
      {!error && rows.length === 0 && (
        <p className="card px-5 py-8 text-center text-[15px] text-ink-2">No reviews yet. Happy customers can rate your ads from the ad page.</p>
      )}
      <ul className="flex flex-col gap-3">
        {rows.map((r) => {
          const ad = ads.get(`${r.listing_kind}:${r.listing_id}`);
          return (
            <li key={r.id} className="card flex flex-col gap-2 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  <Stars value={r.rating} size={16} />
                  <span className="text-[15px] font-semibold">{r.reviewer_name}</span>
                  {!r.owner_seen && <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-white">New</span>}
                  {r.status === "hidden" && <span className="rounded-full bg-sunken px-2 py-0.5 text-[11px] font-semibold text-ink-2">Hidden by renta.lk</span>}
                </span>
                <span className="text-[12.5px] text-ink-2">
                  {new Date(r.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Colombo" })}
                </span>
              </div>
              <p className="text-[13px] text-ink-2">
                {ad ? (
                  <Link href={ad.url} className="font-medium text-accent-ink hover:underline">
                    {ad.title}
                  </Link>
                ) : (
                  "Removed ad"
                )}
              </p>
              {r.comment && <p className="text-[15px] leading-relaxed whitespace-pre-line">{r.comment}</p>}
              {r.owner_reply && (
                <div className="rounded-2xl bg-sunken px-4 py-3 text-[14.5px] whitespace-pre-line">
                  <span className="block text-[12.5px] font-semibold text-ink-2">Your reply</span>
                  {r.owner_reply}
                </div>
              )}
              <ReplyBox reviewId={r.id} initial={r.owner_reply} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
