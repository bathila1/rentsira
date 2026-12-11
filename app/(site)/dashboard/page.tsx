import Link from "next/link";
import Icon from "@/components/site/Icon";
import { requireUser } from "@/lib/server/auth";
import { createServiceClient, createUserClient } from "@/lib/server/supabase";
import { getAllOwnerAds, isLive } from "@/lib/server/owner";
import ListingRow from "./ListingRow";

export default async function DashboardHome() {
  const { user } = await requireUser();
  const supabase = await createUserClient();
  const [listings, { data: enquiries, count: newCount }, { data: page }] = await Promise.all([
    getAllOwnerAds(user.id),
    supabase
      .from("enquiries")
      .select("id, ref_code, renter_name, payload, status, created_at", { count: "exact" })
      .eq("owner_id", user.id)
      .eq("status", "new")
      .order("created_at", { ascending: false })
      .limit(3),
    // Errors (table not created yet) simply hide the card's status.
    supabase.from("businesses").select("slug, name, status").eq("owner_id", user.id).maybeSingle(),
  ]);

  // Reviews live behind the service role (the public never reads reviewer ids).
  const rdb = createServiceClient();
  const [{ count: reviewTotal }, { count: reviewNew }] = await Promise.all([
    rdb.from("reviews").select("id", { count: "exact", head: true }).eq("owner_id", user.id),
    rdb.from("reviews").select("id", { count: "exact", head: true }).eq("owner_id", user.id).eq("owner_seen", false),
  ]);

  const live = listings.filter((l) => l.status === "active").length;
  const boosted = listings.filter((l) => isLive(l.bumpedUntil) || isLive(l.featuredUntil)).length;

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Live ads" value={live} />
        <Stat label="New requests" value={newCount ?? 0} accent={(newCount ?? 0) > 0} />
        <Stat label="Boosted now" value={boosted} />
      </div>

      <Link href="/dashboard/business" className="card group flex items-center gap-4 p-4 transition hover:-translate-y-0.5 sm:p-5">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-ink text-canvas"><Icon name="store" size={24} stroke={1.8} /></span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-[16px] font-semibold">{page ? page.name : "Get your own business page"}</span>
          <span className="truncate text-[13.5px] text-ink-2">
            {page
              ? page.status === "active" ? `Live · renta.lk/b/${page.slug}` : page.status === "pending" ? "Waiting for approval" : "Needs changes — tap to edit"
              : "All your ads at one link you can share. Free."}
          </span>
        </span>
        <Icon name="chevronRight" size={18} stroke={2.2} className="shrink-0 text-ink-2 transition group-hover:translate-x-0.5" />
      </Link>

      {(reviewTotal ?? 0) > 0 && (
        <Link href="/dashboard/reviews" className="card group flex items-center gap-4 p-4 transition hover:-translate-y-0.5 sm:p-5">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#fff6e0] text-[#c98a0b]">
            <Icon name="star" size={24} stroke={1.8} />
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-[16px] font-semibold">Reviews</span>
            <span className="truncate text-[13.5px] text-ink-2">
              {(reviewNew ?? 0) > 0 ? `${reviewNew} new` : `${reviewTotal} in total`} · Reply to customers
            </span>
          </span>
          {(reviewNew ?? 0) > 0 && <span className="rounded-full bg-accent px-2.5 py-1 text-[12px] font-semibold text-white">{reviewNew}</span>}
          <Icon name="chevronRight" size={18} stroke={2.2} className="shrink-0 text-ink-2 transition group-hover:translate-x-0.5" />
        </Link>
      )}

      {(enquiries?.length ?? 0) > 0 && (
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="title-2">New requests</h2>
            <Link href="/dashboard/enquiries" className="text-[15px] font-medium text-accent-ink hover:underline">See all</Link>
          </div>
          <div className="card divide-y divide-line">
            {enquiries!.map((e) => {
              const p = e.payload as { pickup_date?: string; vehicle?: string };
              return (
                <Link key={e.id} href="/dashboard/enquiries" className="flex items-center justify-between gap-3 px-5 py-4 transition hover:bg-surface-2">
                  <span className="flex flex-col">
                    <span className="text-[16px] font-semibold">{e.renter_name}</span>
                    <span className="text-[13px] text-ink-2">{p.vehicle ?? "General request"} · from {p.pickup_date}</span>
                  </span>
                  <Icon name="chevronRight" size={16} stroke={2.2} className="text-ink-2" />
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="title-2">Your ads</h2>
          <Link href="/get-started" className="btn btn-primary btn-sm">
            <Icon name="plus" size={16} stroke={2.4} /> Post an ad
          </Link>
        </div>
        {listings.length === 0 ? (
          <div className="card flex flex-col items-center gap-3 px-6 py-12 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-accent-soft text-accent-ink"><Icon name="car" size={28} /></span>
            <h3 className="text-[18px] font-semibold">Post your first ad</h3>
            <p className="max-w-sm text-[15px] text-ink-2">A vehicle, a tent, a BBQ machine, a speaker — anything. It takes about two minutes, and renters in your district can call you straight away.</p>
            <Link href="/get-started" className="btn btn-primary mt-2">Post a free ad</Link>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {listings.slice(0, 5).map((l) => <ListingRow key={`${l.kind}-${l.id}`} listing={l} />)}
            {listings.length > 5 && <Link href="/dashboard/listings" className="btn btn-quiet self-center">All {listings.length} ads</Link>}
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  return (
    <div className="card flex flex-col gap-1 p-4 sm:p-5">
      <span className={`text-[28px] font-bold tracking-[-0.03em] tabular-nums sm:text-[34px] ${accent ? "text-accent-ink" : ""}`}>{value}</span>
      <span className="text-[13px] text-ink-2">{label}</span>
    </div>
  );
}
