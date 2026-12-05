import Image from "next/image";
import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { createServiceClient } from "@/lib/server/supabase";
import { categoryForType, cityPath, getDistrict, listingSlug, slugify } from "@/lib/catalog";
import { clearBoosts, grantBoost, moderateListing } from "../actions";
import { AdminButton, RejectForm } from "../controls";
import Icon from "@/components/site/Icon";

const TABS = [
  { v: "pending_review", label: "Review" },
  { v: "awaiting_owner", label: "Waiting for customer" },
  { v: "active", label: "Live" },
  { v: "paused", label: "Paused" },
  { v: "rejected", label: "Rejected" },
  { v: "all", label: "All" },
];

export default async function AdminListings({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; owner?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const status = TABS.some((t) => t.v === sp.status) ? sp.status! : "all";
  const q = (sp.q ?? "").replace(/[^a-z0-9 ]/gi, " ").trim().slice(0, 40);

  const db = createServiceClient();
  let req = db
    .from("uploaded_rent_vehicles")
    .select("id, make, model, year, type, district, daily_rate, image_urls, status, reject_reason, bumped_until, featured_until, seller_id, manual_seller_name, manual_seller_phone, created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  if (status !== "all") req = req.eq("status", status);
  if (sp.owner && /^[0-9a-f-]{36}$/i.test(sp.owner)) req = req.eq("seller_id", sp.owner);
  if (q) req = req.or(q.split(/\s+/).flatMap((w) => [`make.ilike.%${w}%`, `model.ilike.%${w}%`]).join(","));
  const { data } = await req;
  const rows = data ?? [];

  const ownerIds = [...new Set(rows.map((r) => r.seller_id).filter(Boolean))] as string[];
  const { data: owners } = ownerIds.length
    ? await db.from("profiles").select("id, full_name, phone, phone_verified").in("id", ownerIds)
    : { data: [] };
  const ownerMap = new Map((owners ?? []).map((o) => [o.id, o]));
  const now = new Date();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="title-1">Listings</h1>
        <Link href="/admin/listings/new" className="btn btn-primary btn-sm">
          <Icon name="plus" size={16} stroke={2.4} /> Post for a customer
        </Link>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {TABS.map((t) => (
          <Link key={t.v} href={`/admin/listings?status=${t.v}`} className={`chip ${status === t.v ? "chip-active" : ""}`}>{t.label}</Link>
        ))}
        <form className="ml-auto flex gap-2">
          <input type="hidden" name="status" value={status} />
          <input name="q" defaultValue={q} placeholder="Make or model" className="field h-10 w-48 text-[14px]" />
        </form>
      </div>

      {rows.length === 0 && <p className="card px-6 py-10 text-center text-ink-2">Nothing here.</p>}
      {rows.map((r) => {
        const owner = r.seller_id ? ownerMap.get(r.seller_id) : null;
        const category = categoryForType(r.type);
        const district = r.district ? getDistrict(slugify(r.district)) : null;
        const url = `${district ? cityPath(category, district) : `/${category.slug}/sri-lanka`}/${listingSlug({ make: r.make ?? "", model: r.model ?? "", year: r.year, id: r.id })}`;
        const featured = r.featured_until && new Date(r.featured_until) > now;
        const bumped = r.bumped_until && new Date(r.bumped_until) > now;
        return (
          <article key={r.id} className="card flex flex-col gap-4 p-4 lg:flex-row lg:items-center">
            <div className="flex min-w-0 flex-1 gap-4">
              <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-xl bg-sunken">
                {r.image_urls?.[0] && <Image src={r.image_urls[0]} alt="" fill sizes="112px" className="object-cover" />}
              </div>
              <div className="flex min-w-0 flex-col gap-0.5">
                <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
                  <span className={`rounded-full px-2 py-0.5 ${r.status === "awaiting_owner" ? "bg-[#fff6dd] text-[#7a5a00]" : "bg-sunken"}`}>{r.status === "awaiting_owner" ? "waiting for customer" : r.status}</span>
                  {featured && <span className="rounded-full bg-ink px-2 py-0.5 text-canvas">featured</span>}
                  {bumped && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-accent-ink">bumped</span>}
                </div>
                <span className="truncate text-[16px] font-semibold">{[r.make, r.model, r.year].filter(Boolean).join(" ")}</span>
                <span className="text-[13px] text-ink-2">{r.type} · {r.district} · Rs {Number(r.daily_rate ?? 0).toLocaleString("en-LK")}/day</span>
                <span className="text-[13px] text-ink-2">
                  {owner ? `${owner.full_name ?? "—"} · ${owner.phone ?? "no phone"}${owner.phone_verified ? " ✓" : ""}` : `For customer: ${r.manual_seller_name ?? "—"}${r.manual_seller_phone ? ` · ${r.manual_seller_phone}` : ""}`}
                </span>
                {r.reject_reason && <span className="text-[13px] text-accent-ink">{r.reject_reason}</span>}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {r.status === "active" && <Link href={url} target="_blank" className="btn btn-quiet btn-sm">View ↗</Link>}
              {!r.seller_id && <Link href={`/admin/listings/${r.id}`} className="btn btn-quiet btn-sm">Manage</Link>}
              {r.status !== "active" && r.status !== "awaiting_owner" && <AdminButton tone="primary" label="Approve" action={moderateListing.bind(null, r.id, "approve", "")} />}
              {r.status === "active" && <AdminButton label="Pause" action={moderateListing.bind(null, r.id, "pause", "")} />}
              {r.status !== "rejected" && <RejectForm listingId={r.id} />}
              {r.status === "active" && <AdminButton label="Feature 7d" action={grantBoost.bind(null, r.id, "featured", 168)} />}
              {r.status === "active" && <AdminButton label="Bump 1d" action={grantBoost.bind(null, r.id, "bump", 24)} />}
              {(featured || bumped) && <AdminButton label="Clear boosts" action={clearBoosts.bind(null, r.id)} />}
              <AdminButton tone="danger" label="Delete" confirm="Confirm delete" action={moderateListing.bind(null, r.id, "delete", "")} />
            </div>
          </article>
        );
      })}
    </div>
  );
}
