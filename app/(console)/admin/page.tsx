import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { createServiceClient } from "@/lib/server/supabase";
import PushToggle from "./PushToggle";

const daysAgo = (n: number) => new Date(Date.now() - n * 864e5).toISOString();

export default async function AdminOverview() {
  await requireAdmin();
  const db = createServiceClient();
  const since7 = daysAgo(7);
  const since30 = daysAgo(30);
  const head = { count: "exact" as const, head: true };

  const [live, review, users, enq7, enqNew, oldBookings, paid30, audit, waiting, pages, errors] = await Promise.all([
    db.from("uploaded_rent_vehicles").select("id", head).eq("status", "active"),
    db.from("uploaded_rent_vehicles").select("id", head).eq("status", "pending_review"),
    db.from("profiles").select("id", head),
    db.from("enquiries").select("id", head).gte("created_at", since7),
    db.from("enquiries").select("id", head).eq("status", "new"),
    db.from("booking_requests").select("id", head).eq("status", "pending"),
    db.from("orders").select("amount").eq("status", "paid").gte("paid_at", since30),
    db.from("audit_log").select("id, action, entity, entity_id, created_at").order("created_at", { ascending: false }).limit(10),
    db.from("uploaded_rent_vehicles").select("id", head).eq("status", "awaiting_owner"),
    db.from("businesses").select("id", head).eq("status", "pending"),
    db.from("error_log").select("id", head).is("resolved_at", null),
  ]);
  const revenue = (paid30.data ?? []).reduce((s, o) => s + Number(o.amount), 0);

  const cards = [
    { label: "Live listings", value: live.count ?? 0, href: "/admin/listings?status=active" },
    { label: "Awaiting review", value: review.count ?? 0, href: "/admin/listings?status=pending_review", alert: (review.count ?? 0) > 0 },
    { label: "Waiting for customer", value: waiting.count ?? 0, href: "/admin/listings?status=awaiting_owner" },
    { label: "Business pages to review", value: pages.count ?? 0, href: "/admin/businesses?status=pending", alert: (pages.count ?? 0) > 0 },
    { label: "Open errors", value: errors.count ?? 0, href: "/admin/errors", alert: (errors.count ?? 0) > 0 },
    { label: "Users", value: users.count ?? 0, href: "/admin/users" },
    { label: "Requests · 7 days", value: enq7.count ?? 0, href: "/admin/enquiries" },
    { label: "Unhandled requests", value: enqNew.count ?? 0, href: "/admin/enquiries", alert: (enqNew.count ?? 0) > 0 },
    { label: "Old bookings pending", value: oldBookings.count ?? 0, href: "/admin/bookings" },
    { label: "Revenue · 30 days", value: `Rs ${revenue.toLocaleString("en-LK")}`, href: "/admin/orders" },
  ];

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="title-1">Overview</h1>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/listings/new" className="btn btn-primary btn-sm">Post for a customer</Link>
          <Link href="/admin/businesses/new" className="btn btn-quiet btn-sm">New business page</Link>
        </div>
      </div>
      <PushToggle />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        {cards.map((c) => (
          <Link key={c.label} href={c.href} className="card flex flex-col gap-1 p-5 transition hover:-translate-y-0.5">
            <span className={`text-[28px] font-bold tracking-[-0.03em] tabular-nums ${c.alert ? "text-accent-ink" : ""}`}>{c.value}</span>
            <span className="text-[13px] text-ink-2">{c.label}</span>
          </Link>
        ))}
      </div>
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="title-2">Recent activity</h2>
          <Link href="/admin/audit" className="text-[14px] font-medium text-accent-ink">Audit log</Link>
        </div>
        <div className="card divide-y divide-line">
          {(audit.data ?? []).length === 0 && <p className="px-5 py-6 text-[14px] text-ink-2">Nothing yet.</p>}
          {(audit.data ?? []).map((a) => (
            <div key={a.id} className="flex items-center justify-between gap-3 px-5 py-3 text-[14px]">
              <span><span className="font-semibold">{a.action}</span> <span className="text-ink-2">{a.entity} {a.entity_id?.slice(0, 12)}</span></span>
              <span className="text-[12px] text-ink-2">{new Date(a.created_at).toLocaleString("en-LK", { timeZone: "Asia/Colombo", dateStyle: "short", timeStyle: "short" })}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
