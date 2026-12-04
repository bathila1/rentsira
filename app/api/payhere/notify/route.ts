import { refreshPublicData } from "@/lib/server/refresh";
import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/server/supabase";
import { confirmWithMerchantApi, formatAmount, getPayHereConfig, verifyNotification } from "@/lib/server/payhere";
import { rateLimit } from "@/lib/server/ratelimit";
import { audit } from "@/lib/server/audit";
import { ipFromHeaders } from "@/lib/server/request";
import { notifyAdmins } from "@/lib/server/notify";

/**
 * PayHere → renta.lk payment notification (server to server).
 *
 * No session and no CSRF token here by design: PayHere calls this directly.
 * It is authenticated by the md5sig signature (keyed with the merchant
 * secret), then every field is checked against the order we created.
 */
export const dynamic = "force-dynamic";

const ok = () => new NextResponse("OK", { status: 200 });

export async function POST(request: Request) {
  const ip = ipFromHeaders(request.headers);
  const limit = await rateLimit(`payhere-notify:${ip}`, 120, 60);
  if (!limit.ok) return new NextResponse("Too many requests", { status: 429 });

  const text = await request.text();
  if (text.length > 10_000) return new NextResponse("Bad request", { status: 400 });
  const p = Object.fromEntries(new URLSearchParams(text)) as Record<string, string>;

  const config = await getPayHereConfig({ forNotify: true });
  if (!config) return new NextResponse("Not configured", { status: 503 });

  // Verify before touching the database, so forged requests cannot even
  // write a log row. 200 so a forger learns nothing.
  if (!verifyNotification(config, p)) {
    console.warn("payhere notify: bad signature from", ip, "order", p.order_id?.slice(0, 40));
    return ok();
  }

  const db = createServiceClient();
  // Keep the raw event for reconciliation and disputes. PayHere sends only a
  // masked card number.
  const { data: event } = await db
    .from("payhere_events")
    .insert({ order_no: p.order_id?.slice(0, 40) ?? null, payload: p, signature_ok: true })
    .select("id")
    .single();
  const finish = async (processed: boolean, error?: string) => {
    if (event) await db.from("payhere_events").update({ processed, error: error ?? null }).eq("id", event.id);
  };
  if (p.merchant_id !== config.merchantId) {
    await finish(false, "wrong_merchant");
    return ok();
  }

  const { data: order } = await db
    .from("orders")
    .select("id, order_no, amount, currency, status, user_id")
    .eq("order_no", p.order_id)
    .maybeSingle();
  if (!order) {
    await finish(false, "unknown_order");
    return ok();
  }

  const expectedAmount = formatAmount(Number(order.amount));
  if (p.payhere_amount !== expectedAmount || p.payhere_currency !== order.currency) {
    await finish(false, "amount_mismatch");
    await audit(null, "payhere.amount_mismatch", "order", order.order_no, { got: p.payhere_amount, expected: expectedAmount });
    return ok();
  }

  const status = Number(p.status_code);

  if (status === 2) {
    const confirmed = await confirmWithMerchantApi(config, order.order_no, expectedAmount);
    if (confirmed === false) {
      await finish(false, "merchant_api_mismatch");
      await audit(null, "payhere.api_mismatch", "order", order.order_no);
      return ok();
    }
    const { data: res, error } = await db.rpc("fulfil_paid_order", {
      p_order_no: order.order_no,
      p_payment_id: (p.payment_id ?? "").slice(0, 40),
      p_method: (p.method ?? "").slice(0, 20),
      p_card_mask: (p.card_no ?? "").slice(-8),
    });
    const r = res as { ok?: boolean; error?: string } | null;
    await finish(!!r?.ok, error?.message ?? r?.error);
    if (r?.ok) {
      await audit(order.user_id, "order.paid", "order", order.order_no, { amount: expectedAmount });
      refreshPublicData(); // the boost shows on public pages right away
      notifyAdmins({ title: "Payment received", body: `Rs ${expectedAmount} · order ${order.order_no}`, url: "/admin/orders" });
    }
    return ok();
  }

  const next = status === 0 ? null : status === -1 ? "cancelled" : status === -2 ? "failed" : status === -3 ? "chargeback" : null;
  if (next === "chargeback") {
    await db.from("orders").update({ status: "chargeback", status_message: p.status_message?.slice(0, 200) ?? null }).eq("id", order.id);
    await audit(null, "order.chargeback", "order", order.order_no);
  } else if (next && order.status === "pending") {
    await db.from("orders").update({ status: next, status_message: p.status_message?.slice(0, 200) ?? null }).eq("id", order.id);
  }
  await finish(true);
  return ok();
}
