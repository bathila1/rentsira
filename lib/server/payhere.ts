import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { getSiteSettings } from "@/utils/site-settings.server";
import { SITE_URL } from "@/utils/seo";

/**
 * PayHere hosted checkout (https://support.payhere.lk/api-&-mobile-sdk/checkout-api).
 *
 * The browser only ever posts a form that the server built and signed; card
 * details are typed on PayHere's own page and never reach renta.lk. An order
 * is fulfilled only from PayHere's server-to-server notification, after its
 * signature, merchant, amount and currency all check out — never from the
 * return URL, which anyone can visit.
 */

const md5 = (s: string) => createHash("md5").update(s, "utf8").digest("hex").toUpperCase();

export type PayHereConfig = {
  merchantId: string;
  secret: string;
  mode: "sandbox" | "live";
  checkoutUrl: string;
  apiBase: string;
};

/**
 * `forNotify` skips the admin's on/off switch: a customer who paid just before
 * payments were switched off must still have their notification verified.
 */
export async function getPayHereConfig({ forNotify = false } = {}): Promise<PayHereConfig | null> {
  const settings = await getSiteSettings();
  const merchantId = process.env.PAYHERE_MERCHANT_ID;
  const secret = process.env.PAYHERE_MERCHANT_SECRET;
  if (!merchantId || !secret) return null;
  if (!forNotify && !settings.payments_enabled) return null;
  const live = settings.payhere_mode === "live";
  return {
    merchantId,
    secret,
    mode: live ? "live" : "sandbox",
    checkoutUrl: live ? "https://www.payhere.lk/pay/checkout" : "https://sandbox.payhere.lk/pay/checkout",
    apiBase: live ? "https://www.payhere.lk/merchant/v1" : "https://sandbox.payhere.lk/merchant/v1",
  };
}

/** PayHere wants amounts with exactly two decimals and no thousands separator. */
export const formatAmount = (n: number) => n.toFixed(2);

export function checkoutHash(c: PayHereConfig, orderNo: string, amount: string, currency = "LKR") {
  return md5(c.merchantId + orderNo + amount + currency + md5(c.secret));
}

export function buildCheckout(
  c: PayHereConfig,
  order: { orderNo: string; amount: number; item: string; listingId: string | null },
  customer: { firstName: string; lastName: string; email: string; phone: string; city: string },
) {
  const amount = formatAmount(order.amount);
  return {
    action: c.checkoutUrl,
    fields: {
      merchant_id: c.merchantId,
      return_url: `${SITE_URL}/dashboard/billing/return?order=${encodeURIComponent(order.orderNo)}`,
      cancel_url: `${SITE_URL}/dashboard/billing?cancelled=${encodeURIComponent(order.orderNo)}`,
      notify_url: `${SITE_URL}/api/payhere/notify`,
      order_id: order.orderNo,
      items: order.item.slice(0, 100),
      currency: "LKR",
      amount,
      first_name: customer.firstName.slice(0, 50) || "renta",
      last_name: customer.lastName.slice(0, 50) || "customer",
      email: customer.email,
      phone: customer.phone,
      address: "Sri Lanka",
      city: customer.city || "Colombo",
      country: "Sri Lanka",
      custom_1: order.listingId ?? "",
      hash: checkoutHash(c, order.orderNo, amount),
    } as Record<string, string>,
  };
}

/** Checks the md5sig PayHere attaches to every notification. */
export function verifyNotification(c: PayHereConfig, p: Record<string, string>): boolean {
  const expected = md5(
    (p.merchant_id ?? "") + (p.order_id ?? "") + (p.payhere_amount ?? "") + (p.payhere_currency ?? "") + (p.status_code ?? "") + md5(c.secret),
  );
  const a = Buffer.from(expected);
  const b = Buffer.from((p.md5sig ?? "").toUpperCase());
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Second opinion from PayHere's Merchant API, when PAYHERE_APP_ID and
 * PAYHERE_APP_SECRET are set: confirms the payment exists, was received, and
 * matches the amount. Returns null when the API is not configured or cannot
 * be reached, so a PayHere outage does not block a correctly signed payment.
 */
export async function confirmWithMerchantApi(c: PayHereConfig, orderNo: string, amount: string): Promise<boolean | null> {
  const appId = process.env.PAYHERE_APP_ID;
  const appSecret = process.env.PAYHERE_APP_SECRET;
  if (!appId || !appSecret) return null;
  try {
    const tokenRes = await fetch(`${c.apiBase}/oauth/token`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${appId}:${appSecret}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials",
      cache: "no-store",
    });
    const token = ((await tokenRes.json()) as { access_token?: string }).access_token;
    if (!token) return null;
    const res = await fetch(`${c.apiBase}/payment/search?order_id=${encodeURIComponent(orderNo)}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    const body = (await res.json()) as { status?: number; data?: { status?: string; amount?: number | string; currency?: string }[] };
    if (body.status !== 1 || !Array.isArray(body.data)) return null;
    return body.data.some(
      (p) => p.status === "RECEIVED" && formatAmount(Number(p.amount)) === amount && (p.currency ?? "LKR") === "LKR",
    );
  } catch {
    return null;
  }
}

export function newOrderNo(): string {
  const d = new Date();
  const ymd = `${d.getUTCFullYear() % 100}${String(d.getUTCMonth() + 1).padStart(2, "0")}${String(d.getUTCDate()).padStart(2, "0")}`;
  const rand = Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32]).join("");
  return `RL${ymd}${rand}`;
}
