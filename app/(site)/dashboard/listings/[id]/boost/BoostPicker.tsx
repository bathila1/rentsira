"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Icon from "@/components/site/Icon";
import { Alert, Spinner } from "@/components/site/forms";
import { freeBump } from "../../../actions";
import { startCheckout } from "../../../billing/actions";

type Product = { code: string; kind: string; name: string; description: string; duration_hours: number; price_lkr: number };

export default function BoostPicker({
  listingId,
  kind = "vehicle",
  freeBumps,
  paymentsOpen,
  sandbox,
  products,
  whatsappHref,
}: {
  listingId: string;
  kind?: "vehicle" | "item";
  freeBumps: boolean;
  paymentsOpen: boolean;
  sandbox: boolean;
  products: Product[];
  whatsappHref: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [checkout, setCheckout] = useState<{ action: string; fields: Record<string, string> } | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const bump = (hours: number) =>
    start(async () => {
      setMsg(null);
      const r = await freeBump(listingId, hours, kind);
      if (!r.ok) return setMsg({ tone: "error", text: r.error });
      setMsg({ tone: "success", text: "Done — your listing is boosted." });
      router.refresh();
    });

  const pay = (code: string) =>
    start(async () => {
      setMsg(null);
      const r = await startCheckout(code, listingId);
      if (!r.ok) return setMsg({ tone: "error", text: r.error });
      setCheckout({ action: r.action, fields: r.fields });
      // Submit after React has rendered the hidden fields.
      requestAnimationFrame(() => formRef.current?.submit());
    });

  return (
    <div className="flex flex-col gap-6">
      {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}

      {freeBumps && (
        <section className="card flex flex-col gap-4 p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-[#e9f8ef] px-2.5 py-1 text-[12px] font-semibold text-[#146c38] dark:bg-[#0f2a1b] dark:text-[#6fdc9c]">Free right now</span>
            <h3 className="text-[17px] font-semibold">Bump to the top</h3>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[24, 48, 72].map((h) => (
              <button key={h} type="button" disabled={pending} onClick={() => bump(h)} className="btn btn-quiet h-14 flex-col gap-0 rounded-2xl">
                <span className="text-[16px] font-semibold">{h / 24} day{h > 24 ? "s" : ""}</span>
                <span className="text-[12px] font-normal text-ink-2">Free</span>
              </button>
            ))}
          </div>
          <p className="text-[13px] text-ink-2">One free bump every 6 hours per listing.</p>
        </section>
      )}

      {kind === "item" ? (
        <section className="card flex flex-col gap-2 p-5 sm:p-6">
          <h3 className="text-[17px] font-semibold">Paid boosts for item ads are coming soon</h3>
          <p className="text-[14px] text-ink-2">Use the free bump above for now, or message us to feature your ad.</p>
          <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp btn-sm self-start">WhatsApp us</a>
        </section>
      ) : paymentsOpen ? (
        <section className="flex flex-col gap-3">
          {sandbox && <Alert tone="info">PayHere is in sandbox mode — use PayHere’s test cards. No real money moves.</Alert>}
          <div className="grid gap-3 sm:grid-cols-2">
            {products.map((p) => (
              <button
                key={p.code}
                type="button"
                disabled={pending}
                onClick={() => pay(p.code)}
                className="card group flex flex-col items-start gap-2 p-5 text-left transition hover:-translate-y-0.5 disabled:opacity-60"
              >
                <span className={`rounded-full px-2.5 py-1 text-[12px] font-semibold ${p.kind === "featured" ? "bg-ink text-canvas" : "bg-accent-soft text-accent-ink"}`}>
                  {p.kind === "featured" ? "Featured" : "Bump"}
                </span>
                <span className="text-[17px] font-semibold">{p.name}</span>
                <span className="text-[14px] leading-relaxed text-ink-2">{p.description}</span>
                <span className="mt-2 flex w-full items-center justify-between">
                  <span className="text-[22px] font-bold tracking-[-0.03em]">Rs {p.price_lkr.toLocaleString("en-LK")}</span>
                  <span className="flex items-center gap-1 text-[14px] font-semibold text-accent-ink">
                    {pending ? <Spinner /> : null} Pay <Icon name="arrowRight" size={14} stroke={2.4} />
                  </span>
                </span>
              </button>
            ))}
          </div>
          <p className="flex items-center gap-1.5 text-[12px] text-ink-2">
            <Icon name="shield" size={14} /> Secure payment by PayHere. Your card details never reach renta.lk.
          </p>
          <p className="text-[12px] text-ink-2">
            One-off payment in LKR — nothing renews. Starts as soon as payment is confirmed. By paying you agree to our{" "}
            <Link href="/terms" className="underline underline-offset-2">Terms</Link> and{" "}
            <Link href="/refund-policy" className="underline underline-offset-2">Refund Policy</Link>.
          </p>
        </section>
      ) : (
        !freeBumps && (
          <section className="card flex flex-col gap-3 p-6">
            <h3 className="text-[17px] font-semibold">Paid boosts are coming soon</h3>
            <p className="text-[15px] text-ink-2">Online payments aren’t open yet. Message us and we’ll boost your listing for you.</p>
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp self-start">WhatsApp us</a>
          </section>
        )
      )}

      {checkout && (
        <form ref={formRef} method="post" action={checkout.action} className="hidden">
          {Object.entries(checkout.fields).map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={v} />
          ))}
        </form>
      )}
    </div>
  );
}
