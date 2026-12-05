import Image from "next/image";
import Link from "next/link";
import Icon from "@/components/site/Icon";
import { requireAdmin } from "@/lib/server/auth";
import { createServiceClient } from "@/lib/server/supabase";
import { moderateBusiness } from "../actions";
import { AdminButton, RejectForm } from "../controls";

const TABS = [
  { v: "pending", label: "Review" },
  { v: "active", label: "Live" },
  { v: "paused", label: "Paused" },
  { v: "rejected", label: "Rejected" },
  { v: "all", label: "All" },
];

/** Business pages: approve owners' pages, make pages for customers, manage them. */
export default async function AdminBusinesses({ searchParams }: { searchParams: Promise<{ status?: string; saved?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const status = TABS.some((t) => t.v === sp.status) ? sp.status! : "all";
  const db = createServiceClient();
  let req = db.from("businesses").select("*").order("status", { ascending: true }).order("created_at", { ascending: false }).limit(200);
  if (status !== "all") req = req.eq("status", status);
  const { data, error } = await req;

  if (error) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="title-1">Business pages</h1>
        <p className="card px-6 py-10 text-center text-ink-2">Run the <b>20261210_welcome_assisted_business.sql</b> migration in Supabase to switch business pages on.</p>
      </div>
    );
  }
  const rows = data ?? [];
  const ownerIds = [...new Set(rows.map((r) => r.owner_id).filter(Boolean))] as string[];
  const [{ data: owners }, { data: counts }] = await Promise.all([
    ownerIds.length ? db.from("profiles").select("id, full_name, phone").in("id", ownerIds) : Promise.resolve({ data: [] as { id: string; full_name: string | null; phone: string | null }[] }),
    rows.length ? db.from("uploaded_rent_vehicles").select("seller_id, business_id").eq("status", "active").or([`business_id.in.(${rows.map((r) => r.id).join(",")})`, ...(ownerIds.length ? [`seller_id.in.(${ownerIds.join(",")})`] : [])].join(",")) : Promise.resolve({ data: [] as { seller_id: string | null; business_id: string | null }[] }),
  ]);
  const ownerMap = new Map((owners ?? []).map((o) => [o.id, o]));
  const adCount = (b: { id: string; owner_id: string | null }) => (counts ?? []).filter((c) => c.business_id === b.id || (b.owner_id && c.seller_id === b.owner_id)).length;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="title-1">Business pages</h1>
        <Link href="/admin/businesses/new" className="btn btn-primary btn-sm"><Icon name="plus" size={16} stroke={2.4} /> New page for a customer</Link>
      </div>
      {sp.saved && <p role="status" className="rounded-2xl bg-[#e7f6ec] px-4 py-3 text-[14px] text-[#1d6b3a]">Saved renta.lk/b/{sp.saved}</p>}
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => <Link key={t.v} href={`/admin/businesses?status=${t.v}`} className={`chip ${status === t.v ? "chip-active" : ""}`}>{t.label}</Link>)}
      </div>

      {rows.length === 0 && <p className="card px-6 py-10 text-center text-ink-2">Nothing here.</p>}
      {rows.map((b) => {
        const owner = b.owner_id ? ownerMap.get(b.owner_id) : null;
        return (
          <article key={b.id} className="card flex flex-col gap-4 p-4 lg:flex-row lg:items-center">
            <div className="flex min-w-0 flex-1 gap-4">
              <div className="relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-ink text-[20px] font-bold text-canvas">
                {b.logo_url ? <Image src={b.logo_url} alt="" fill sizes="64px" className="object-cover" /> : b.name.charAt(0)}
              </div>
              <div className="flex min-w-0 flex-col gap-0.5">
                <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
                  <span className={`rounded-full px-2 py-0.5 ${b.status === "pending" ? "bg-[#fff6dd] text-[#7a5a00]" : b.status === "active" ? "bg-[#e7f6ec] text-[#1d6b3a]" : "bg-sunken"}`}>{b.status === "pending" ? "to review" : b.status}</span>
                  {b.verified && <span className="rounded-full bg-[#e8f1ff] px-2 py-0.5 text-[#1d5fd1]">verified</span>}
                </div>
                <span className="truncate text-[16px] font-semibold">{b.name}</span>
                <span className="text-[13px] text-ink-2">renta.lk/b/{b.slug} · {b.district} · {adCount(b)} live ads</span>
                <span className="text-[13px] text-ink-2">
                  {owner ? `Owner: ${owner.full_name ?? "—"} · ${owner.phone ?? "no phone"}` : `No account yet — moves to whoever verifies ${b.phone}`}
                </span>
                {b.reject_reason && <span className="text-[13px] text-accent-ink">{b.reject_reason}</span>}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {b.status === "active" && <Link href={`/b/${b.slug}`} target="_blank" className="btn btn-quiet btn-sm">View ↗</Link>}
              {b.status !== "active" && <AdminButton tone="primary" label="Approve" action={moderateBusiness.bind(null, b.id, "approve", "")} />}
              <Link href={`/admin/businesses/${b.id}`} className="btn btn-quiet btn-sm">Edit</Link>
              <Link href={`/admin/listings/new?business=${b.id}`} className="btn btn-quiet btn-sm">Post ad for them</Link>
              <AdminButton label={b.verified ? "Remove verified" : "Mark verified"} action={moderateBusiness.bind(null, b.id, b.verified ? "unverify" : "verify", "")} />
              {b.status === "active" && <AdminButton label="Pause" action={moderateBusiness.bind(null, b.id, "pause", "")} />}
              {b.status !== "rejected" && <RejectForm listingId={b.id} kind="business" />}
              <AdminButton tone="danger" label="Delete" confirm="Confirm delete" action={moderateBusiness.bind(null, b.id, "delete", "")} />
            </div>
          </article>
        );
      })}
    </div>
  );
}
