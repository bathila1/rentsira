import Link from "next/link";
import { requireUser } from "@/lib/server/auth";
import { createUserClient } from "@/lib/server/supabase";
import { Alert } from "@/components/site/forms";

const TONE: Record<string, string> = {
  paid: "bg-[#e9f8ef] text-[#146c38] dark:bg-[#0f2a1b] dark:text-[#6fdc9c]",
  pending: "bg-[#fff6e5] text-[#8a5a00] dark:bg-[#2a2010] dark:text-[#f0c060]",
  refunded: "bg-sunken text-ink-2",
  failed: "bg-accent-soft text-accent-ink",
  cancelled: "bg-sunken text-ink-2",
  chargeback: "bg-accent-soft text-accent-ink",
};

export default async function BillingPage({ searchParams }: { searchParams: Promise<{ cancelled?: string }> }) {
  const { user } = await requireUser();
  const { cancelled } = await searchParams;
  const supabase = await createUserClient();
  const { data } = await supabase
    .from("orders")
    .select("order_no, product_snapshot, amount, status, created_at, paid_at, card_mask")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(100);
  const orders = data ?? [];

  return (
    <section className="flex flex-col gap-4">
      <h2 className="title-2">Billing</h2>
      {cancelled && <Alert tone="info">Payment cancelled. You haven’t been charged.</Alert>}
      {orders.length === 0 ? (
        <p className="card px-6 py-10 text-center text-[15px] text-ink-2">No payments yet. Boost a listing from the Listings tab.</p>
      ) : (
        <div className="card divide-y divide-line overflow-hidden">
          {orders.map((o) => {
            const p = o.product_snapshot as { name?: string };
            return (
              <div key={o.order_no} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div className="flex flex-col">
                  <span className="text-[15px] font-semibold">{p.name ?? "Boost"}</span>
                  <span className="text-[12px] text-ink-2">
                    {o.order_no} · {new Date(o.created_at).toLocaleDateString("en-LK", { timeZone: "Asia/Colombo", dateStyle: "medium" })}
                    {o.card_mask ? ` · card ••${o.card_mask.slice(-4)}` : ""}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[15px] font-semibold tabular-nums">Rs {Number(o.amount).toLocaleString("en-LK")}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${TONE[o.status] ?? ""}`}>{o.status}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <p className="text-[13px] text-ink-2">Questions about a payment? See the <Link href="/refund-policy" className="underline">refund policy</Link> or contact us with the order number.</p>
    </section>
  );
}
