import Link from "next/link";
import Icon from "@/components/site/Icon";
import { requireUser } from "@/lib/server/auth";
import { createUserClient } from "@/lib/server/supabase";
import RefreshSoon from "./RefreshSoon";

/**
 * Where PayHere sends the customer back. This page only READS the order —
 * fulfilment happens in the notify webhook, so visiting this URL by hand
 * cannot activate anything.
 */
export default async function PaymentReturnPage({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const { user } = await requireUser();
  const { order } = await searchParams;
  const orderNo = /^RL[0-9A-Z]{6,20}$/.test(order ?? "") ? order! : null;

  const supabase = await createUserClient();
  const { data: o } = orderNo
    ? await supabase.from("orders").select("order_no, status, product_snapshot, amount").eq("order_no", orderNo).eq("user_id", user.id).maybeSingle()
    : { data: null };

  const name = (o?.product_snapshot as { name?: string } | undefined)?.name ?? "Your boost";

  return (
    <section className="card mx-auto flex max-w-lg flex-col items-center gap-4 px-6 py-12 text-center">
      {o?.status === "paid" ? (
        <>
          <span className="flex size-16 items-center justify-center rounded-full bg-[#e9f8ef] text-[#146c38]"><Icon name="check" size={32} stroke={2.6} /></span>
          <h2 className="title-2">Payment received</h2>
          <p className="text-[15px] text-ink-2">{name} is active now. Order {o.order_no} · Rs {Number(o.amount).toLocaleString("en-LK")}</p>
        </>
      ) : o?.status === "pending" ? (
        <>
          <span className="flex size-16 items-center justify-center rounded-full bg-sunken text-ink-2"><Icon name="info" size={30} /></span>
          <h2 className="title-2">Confirming your payment…</h2>
          <p className="text-[15px] text-ink-2">This usually takes a few seconds. The page will update by itself.</p>
          <RefreshSoon />
        </>
      ) : (
        <>
          <span className="flex size-16 items-center justify-center rounded-full bg-accent-soft text-accent-ink"><Icon name="info" size={30} /></span>
          <h2 className="title-2">Payment not completed</h2>
          <p className="text-[15px] text-ink-2">No money was taken for this order. You can try again from your listings.</p>
        </>
      )}
      <Link href="/dashboard/listings" className="btn btn-primary mt-2">Back to listings</Link>
    </section>
  );
}
