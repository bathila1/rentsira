"use server";

import { requireUser } from "@/lib/server/auth";
import { createServiceClient, createUserClient } from "@/lib/server/supabase";
import { rateLimit, tooManyMessage } from "@/lib/server/ratelimit";
import { buildCheckout, getPayHereConfig, newOrderNo } from "@/lib/server/payhere";
import { audit } from "@/lib/server/audit";
import { isPhoneEmail } from "@/lib/phone-account";
import { settingsData } from "@/settings";

type Checkout = { ok: true; action: string; fields: Record<string, string> } | { ok: false; error: string };

/**
 * Creates a pending order and returns a signed PayHere form. The price comes
 * from the products table — the browser only says which product it wants.
 */
export async function startCheckout(productCode: string, listingId: string): Promise<Checkout> {
  const { user, profile } = await requireUser();
  if (!/^[a-z0-9_]{2,40}$/.test(productCode) || !/^[0-9a-f-]{36}$/i.test(listingId)) {
    return { ok: false, error: "Invalid request." };
  }
  const limit = await rateLimit(`checkout:${user.id}`, 20, 60 * 60);
  if (!limit.ok) return { ok: false, error: tooManyMessage(limit.retryAfter) };

  const config = await getPayHereConfig();
  if (!config) return { ok: false, error: "Online payments aren’t open yet." };

  const supabase = await createUserClient();
  const [{ data: product }, { data: listing }] = await Promise.all([
    supabase.from("products").select("id, code, kind, name, duration_hours, price_lkr").eq("code", productCode).eq("active", true).maybeSingle(),
    supabase.from("uploaded_rent_vehicles").select("id, make, model, district, status").eq("id", listingId).eq("seller_id", user.id).maybeSingle(),
  ]);
  if (!product) return { ok: false, error: "That option isn’t available." };
  if (!listing || listing.status !== "active") return { ok: false, error: "Only live listings can be boosted." };

  const orderNo = newOrderNo();
  const amount = Number(product.price_lkr);
  const { error } = await createServiceClient().from("orders").insert({
    order_no: orderNo,
    user_id: user.id,
    product_id: product.id,
    listing_id: listing.id,
    product_snapshot: { code: product.code, kind: product.kind, name: product.name, duration_hours: product.duration_hours, price_lkr: amount },
    amount,
  });
  if (error) return { ok: false, error: "Couldn’t start the payment. Please try again." };
  await audit(user.id, "order.created", "order", orderNo, { product: product.code, listing: listing.id, amount });

  const [firstName, ...rest] = (profile?.full_name ?? "").trim().split(/\s+/);
  const { action, fields } = buildCheckout(
    config,
    { orderNo, amount, item: `${product.name} — ${listing.make} ${listing.model}`, listingId: listing.id },
    {
      firstName: firstName ?? "",
      lastName: rest.join(" "),
      // Mobile-number accounts have a placeholder email: receipts come to us.
      email: !user.email || isPhoneEmail(user.email) ? settingsData.supportMail : user.email,
      phone: profile?.phone ?? "",
      city: listing.district ?? "",
    },
  );
  return { ok: true, action, fields };
}
