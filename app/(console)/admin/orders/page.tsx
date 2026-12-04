import { requireAdmin } from "@/lib/server/auth";
import { createServiceClient } from "@/lib/server/supabase";
import { markRefunded } from "../actions";
import { AdminButton } from "../controls";

export default async function AdminOrders() {
  await requireAdmin();
  const db = createServiceClient();
  const [{ data: orders }, { data: events }] = await Promise.all([
    db.from("orders").select("order_no, user_id, product_snapshot, amount, status, payhere_payment_id, method, created_at, paid_at").order("created_at", { ascending: false }).limit(200),
    db.from("payhere_events").select("id, received_at, order_no, signature_ok, processed, error").order("received_at", { ascending: false }).limit(30),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <h1 className="title-1">Orders</h1>
      <p className="-mt-5 text-[14px] text-ink-2">To refund, first refund the payment in the PayHere merchant portal, then mark it here.</p>
      <div className="card divide-y divide-line overflow-hidden">
        {(orders ?? []).length === 0 && <p className="px-5 py-8 text-center text-ink-2">No orders yet.</p>}
        {(orders ?? []).map((o) => (
          <div key={o.order_no} className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-col gap-0.5 text-[14px]">
              <span className="text-[15px] font-semibold">{(o.product_snapshot as { name?: string }).name} · Rs {Number(o.amount).toLocaleString("en-LK")}</span>
              <span className="text-ink-2">
                {o.order_no} · {new Date(o.created_at).toLocaleString("en-LK", { timeZone: "Asia/Colombo", dateStyle: "short", timeStyle: "short" })}
                {o.payhere_payment_id ? ` · PayHere ${o.payhere_payment_id}` : ""}{o.method ? ` · ${o.method}` : ""}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-sunken px-2 py-0.5 text-[12px] font-semibold">{o.status}</span>
              {o.status === "paid" && (
                <>
                  <AdminButton label="Mark refunded" confirm="Confirm refunded" action={markRefunded.bind(null, o.order_no, false)} />
                  <AdminButton tone="danger" label="Refund + remove boost" confirm="Confirm" action={markRefunded.bind(null, o.order_no, true)} />
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="title-2">PayHere notifications</h2>
        <div className="card divide-y divide-line overflow-hidden text-[13px]">
          {(events ?? []).length === 0 && <p className="px-5 py-6 text-ink-2">None received yet.</p>}
          {(events ?? []).map((e) => (
            <div key={e.id} className="flex flex-wrap justify-between gap-2 px-5 py-2.5">
              <span>{e.order_no ?? "—"} · {e.signature_ok ? "signature ✓" : <strong className="text-accent-ink">bad signature</strong>} · {e.processed ? "processed" : e.error ?? "not processed"}</span>
              <span className="text-ink-2">{new Date(e.received_at).toLocaleString("en-LK", { timeZone: "Asia/Colombo", dateStyle: "short", timeStyle: "medium" })}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
