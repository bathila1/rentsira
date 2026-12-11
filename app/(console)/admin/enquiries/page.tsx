import { requireAdmin } from "@/lib/server/auth";
import { createServiceClient } from "@/lib/server/supabase";
import { adminSetEnquiry } from "../actions";
import { AdminButton } from "../controls";

export default async function AdminEnquiries() {
  await requireAdmin();
  const { data } = await createServiceClient()
    .from("enquiries")
    .select("id, ref_code, renter_name, renter_phone, payload, status, owner_id, created_at")
    .order("created_at", { ascending: false })
    .limit(200);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="title-1">Requests</h1>
      <p className="-mt-3 text-[14px] text-ink-2">Requests without an owner came from the general “Request a vehicle” form — forward them to matching owners.</p>
      <div className="card divide-y divide-line overflow-hidden">
        {(data ?? []).length === 0 && <p className="px-5 py-8 text-center text-ink-2">No requests yet.</p>}
        {(data ?? []).map((e) => {
          const p = e.payload as Record<string, string | number | boolean | null>;
          return (
            <div key={e.id} className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-col gap-0.5 text-[14px]">
                <span className="text-[15px] font-semibold">
                  {e.renter_name} · <a href={`tel:${e.renter_phone}`} className="text-accent-ink">{e.renter_phone}</a>
                  {!e.owner_id && <span className="ml-2 rounded bg-accent-soft px-1.5 text-[11px] font-semibold text-accent-ink">GENERAL</span>}
                </span>
                <span className="text-ink-2">
                  {e.ref_code} · {String(p.vehicle ?? p.category ?? "")} · {String(p.pickup_date)} → {String(p.return_date)} · {String(p.district)} · {p.with_driver ? "with driver" : "without driver"} · {String(p.purpose)}
                </span>
                {p.notes && <span className="text-ink-2">“{String(p.notes)}”</span>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-sunken px-2 py-0.5 text-[12px] font-semibold">{e.status}</span>
                {e.status !== "contacted" && <AdminButton label="Contacted" action={adminSetEnquiry.bind(null, e.id, "contacted")} />}
                {e.status !== "closed" && <AdminButton label="Close" action={adminSetEnquiry.bind(null, e.id, "closed")} />}
                {e.status !== "spam" && <AdminButton label="Spam" action={adminSetEnquiry.bind(null, e.id, "spam")} />}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
