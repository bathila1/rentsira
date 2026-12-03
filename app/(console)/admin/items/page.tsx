import Image from "next/image";
import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { createServiceClient } from "@/lib/server/supabase";
import { districtFromName, getCategory, getSection, ITEM_CATEGORIES, itemSlug, SECTIONS } from "@/lib/catalog";
import { moderateItem } from "../actions";
import { AdminButton, ItemTypeReview, RejectForm } from "../controls";

const TABS = [
  { v: "pending_review", label: "Review" },
  { v: "active", label: "Live" },
  { v: "paused", label: "Paused" },
  { v: "rejected", label: "Rejected" },
  { v: "all", label: "All" },
];

export default async function AdminItems({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const status = TABS.some((t) => t.v === sp.status) ? sp.status! : "pending_review";
  const q = (sp.q ?? "").replace(/[^a-z0-9 ]/gi, " ").trim().slice(0, 40);
  const db = createServiceClient();

  const [{ data: pendingTypes, error: typesError }, { data: approvedTypes }] = await Promise.all([
    db.from("item_types").select("id, slug, noun, plural, section, suggested_by, created_at").eq("status", "pending").order("created_at"),
    db.from("item_types").select("slug, noun, section").eq("status", "approved"),
  ]);

  let req = db
    .from("item_listings")
    .select("id, owner_id, section, type_slug, pending_type_id, title, district, town, price_daily, price_event, image_urls, status, reject_reason, created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  if (status !== "all") req = req.eq("status", status);
  if (q) req = req.or(q.split(/\s+/).map((w) => `title.ilike.%${w}%`).join(","));
  const { data } = await req;
  const rows = data ?? [];

  const ownerIds = [...new Set([...rows.map((r) => r.owner_id), ...(pendingTypes ?? []).map((t) => t.suggested_by)].filter(Boolean))] as string[];
  const { data: owners } = ownerIds.length
    ? await db.from("profiles").select("id, full_name, phone, phone_verified").in("id", ownerIds)
    : { data: [] };
  const ownerMap = new Map((owners ?? []).map((o) => [o.id, o]));

  const waiting = new Map<string, number>();
  if (pendingTypes?.length) {
    const { data: w } = await db.from("item_listings").select("pending_type_id").in("pending_type_id", pendingTypes.map((t) => t.id));
    for (const r of w ?? []) waiting.set(r.pending_type_id, (waiting.get(r.pending_type_id) ?? 0) + 1);
  }

  const existing = [
    ...ITEM_CATEGORIES.map((c) => ({ slug: c.slug, noun: c.noun, section: c.section })),
    ...(approvedTypes ?? []),
  ].sort((a, b) => a.noun.localeCompare(b.noun));
  const sections = SECTIONS.filter((s) => s.slug !== "vehicles").map((s) => ({ slug: s.slug, name: s.name }));

  return (
    <div className="flex flex-col gap-10">
      {typesError && (
        <p className="card px-6 py-5 text-[14px] text-accent-ink">
          The items tables aren’t in the database yet. Run <code>supabase/migrations/20261203_items.sql</code> in the Supabase SQL editor.
        </p>
      )}

      <section className="flex flex-col gap-4">
        <h1 className="title-1">New item types</h1>
        <p className="-mt-2 text-[14px] text-ink-2">
          Owners suggested these. Approving creates a public page (e.g. <code>/inflatable-bouncer-rent</code>) — merge duplicates
          into an existing type instead, so two pages never compete for the same search.
        </p>
        {(pendingTypes ?? []).length === 0 && <p className="card px-6 py-8 text-center text-ink-2">Nothing to review.</p>}
        {(pendingTypes ?? []).map((t) => (
          <ItemTypeReview
            key={t.id}
            type={{
              id: t.id,
              noun: t.noun,
              plural: t.plural,
              section: t.section,
              waiting: waiting.get(t.id) ?? 0,
              suggestedBy: ownerMap.get(t.suggested_by)?.full_name ?? "an owner",
            }}
            sections={sections}
            existing={existing}
          />
        ))}
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="title-2">Item ads</h2>
        <div className="flex flex-wrap items-center gap-2">
          {TABS.map((t) => (
            <Link key={t.v} href={`/admin/items?status=${t.v}`} className={`chip ${status === t.v ? "chip-active" : ""}`}>{t.label}</Link>
          ))}
          <form className="ml-auto flex gap-2">
            <input type="hidden" name="status" value={status} />
            <input name="q" defaultValue={q} placeholder="Title" className="field h-10 w-48 text-[14px]" />
          </form>
        </div>

        {rows.length === 0 && <p className="card px-6 py-10 text-center text-ink-2">Nothing here.</p>}
        {rows.map((r) => {
          const owner = r.owner_id ? ownerMap.get(r.owner_id) : null;
          const category = getCategory(r.type_slug);
          const district = districtFromName(r.district);
          const url = `/${r.type_slug}/${district?.slug ?? "sri-lanka"}/${itemSlug(r.title ?? "item", r.id)}`;
          const price = r.price_daily ? `Rs ${Number(r.price_daily).toLocaleString("en-LK")}/day` : r.price_event ? `Rs ${Number(r.price_event).toLocaleString("en-LK")}/event` : "no price";
          return (
            <article key={r.id} className="card flex flex-col gap-4 p-4 lg:flex-row lg:items-center">
              <div className="flex min-w-0 flex-1 gap-4">
                <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-xl bg-sunken">
                  {r.image_urls?.[0] && <Image src={r.image_urls[0]} alt="" fill sizes="112px" className="object-cover" />}
                </div>
                <div className="flex min-w-0 flex-col gap-0.5">
                  <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
                    <span className="rounded-full bg-sunken px-2 py-0.5">{r.status}</span>
                    {r.pending_type_id && <span className="rounded-full bg-[#fff6e5] px-2 py-0.5 text-[#8a5a00]">new type pending</span>}
                  </div>
                  <span className="truncate text-[16px] font-semibold">{r.title}</span>
                  <span className="text-[13px] text-ink-2">
                    {getSection(r.section)?.name} · {category?.noun ?? r.type_slug} · {[r.town, r.district].filter(Boolean).join(", ")} · {price}
                  </span>
                  <span className="text-[13px] text-ink-2">
                    {owner ? `${owner.full_name ?? "—"} · ${owner.phone ?? "no phone"}${owner.phone_verified ? " ✓" : ""}` : "—"}
                  </span>
                  {r.reject_reason && <span className="text-[13px] text-accent-ink">{r.reject_reason}</span>}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {r.status === "active" && <Link href={url} target="_blank" className="btn btn-quiet btn-sm">View ↗</Link>}
                {r.status !== "active" && !r.pending_type_id && <AdminButton tone="primary" label="Approve" action={moderateItem.bind(null, r.id, "approve", "")} />}
                {r.status === "active" && <AdminButton label="Pause" action={moderateItem.bind(null, r.id, "pause", "")} />}
                {r.status !== "rejected" && <RejectForm listingId={r.id} kind="item" />}
                <AdminButton tone="danger" label="Delete" confirm="Confirm delete" action={moderateItem.bind(null, r.id, "delete", "")} />
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
