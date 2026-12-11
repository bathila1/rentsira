import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { createServiceClient } from "@/lib/server/supabase";
import { getListing } from "@/lib/listings";
import { getItem } from "@/lib/items";
import Stars from "@/components/site/reviews/Stars";
import { AdminButton } from "../controls";
import { deleteReview, setReviewStatus } from "./actions";

type Row = {
  id: string;
  listing_kind: "vehicle" | "item";
  listing_id: string;
  reviewer_name: string;
  rating: number;
  comment: string | null;
  owner_reply: string | null;
  status: string;
  report_count: number;
  created_at: string;
};

/** All reviews, most-reported first. Reports never hide anything automatically. */
export default async function AdminReviews() {
  await requireAdmin();
  const { data, error } = await createServiceClient()
    .from("reviews")
    .select("id, listing_kind, listing_id, reviewer_name, rating, comment, owner_reply, status, report_count, created_at")
    .order("report_count", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(300);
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

  return (
    <div className="flex flex-col gap-6">
      <h1 className="title-1">Reviews</h1>
      {error && <p className="card px-5 py-4 text-[14px] text-accent-ink">Couldn’t load reviews: {error.message}</p>}
      <div className="card divide-y divide-line overflow-hidden">
        {!error && rows.length === 0 && <p className="px-5 py-8 text-center text-[14px] text-ink-2">No reviews yet.</p>}
        {rows.map((r) => {
          const ad = ads.get(`${r.listing_kind}:${r.listing_id}`);
          return (
            <article key={r.id} className="flex flex-col gap-1.5 px-5 py-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  <Stars value={r.rating} size={15} />
                  <span className="text-[15px] font-semibold">{r.reviewer_name}</span>
                  {r.report_count > 0 && <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-white">{r.report_count} reports</span>}
                  {r.status === "hidden" && <span className="rounded-full bg-sunken px-2 py-0.5 text-[11px] font-semibold text-ink-2">Hidden</span>}
                </span>
                <span className="text-[12px] text-ink-2">
                  {new Date(r.created_at).toLocaleString("en-LK", { timeZone: "Asia/Colombo", dateStyle: "medium", timeStyle: "short" })}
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
              {r.comment && <p className="text-[14.5px] whitespace-pre-line">{r.comment}</p>}
              {r.owner_reply && <p className="rounded-xl bg-sunken px-3 py-2 text-[13.5px] whitespace-pre-line">Owner: {r.owner_reply}</p>}
              <div className="mt-1 flex flex-wrap gap-2">
                {r.status === "visible" ? (
                  <AdminButton action={setReviewStatus.bind(null, r.id, "hidden")} label="Hide" />
                ) : (
                  <AdminButton action={setReviewStatus.bind(null, r.id, "visible")} label="Show again" />
                )}
                <AdminButton action={deleteReview.bind(null, r.id)} label="Delete" tone="danger" confirm="Delete for good?" />
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
