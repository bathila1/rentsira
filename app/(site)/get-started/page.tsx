import type { Metadata } from "next";
import Link from "next/link";
import Icon from "@/components/site/Icon";
import { Faq } from "@/components/site/Blocks";
import { createPublicClient } from "@/utils/supabase/public";

export const revalidate = 600;

export const metadata: Metadata = {
  title: "List Your Vehicle for Rent — Free | renta.lk",
  description:
    "Rent out your car, van or wedding car on renta.lk. Free to list, renters call you directly, and you can boost your listing to the top any time.",
  alternates: { canonical: "/get-started" },
};

type Product = { code: string; kind: string; name: string; description: string; price_lkr: number };

export default async function GetStartedPage() {
  const { data } = await createPublicClient()
    .from("products")
    .select("code, kind, name, description, price_lkr")
    .eq("active", true)
    .order("sort");
  const products = (data ?? []) as Product[];

  return (
    <>
      <section className="wrap pt-12 sm:pt-20">
        <div className="flex max-w-3xl flex-col gap-5">
          <p className="eyebrow">For owners</p>
          <h1 className="display">
            Your vehicle.
            <br />
            <span className="text-ink-2">Earning on its days off.</span>
          </h1>
          <p className="lede max-w-xl">
            List it free on Sri Lanka’s rental marketplace. Renters searching your
            city call and WhatsApp you directly — you set the price and the rules.
          </p>
          <div className="mt-2 flex flex-wrap gap-3">
            <Link href="/register" className="btn btn-primary">Create a free account</Link>
            <Link href="/dashboard/listings/new" className="btn btn-quiet">I have an account</Link>
          </div>
        </div>
      </section>

      <section className="wrap mt-16">
        <ol className="grid gap-4 sm:grid-cols-3">
          {[
            { icon: "user", t: "Create your account", b: "Sign up and verify your mobile number with a one-time code." },
            { icon: "car", t: "Add your vehicle", b: "Photos, rates and district. Takes about three minutes." },
            { icon: "phone", t: "Take the calls", b: "Renters contact you directly. No commission, ever." },
          ].map((s, i) => (
            <li key={s.t} className="card flex flex-col gap-3 p-6">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-accent-soft text-accent-ink">
                <Icon name={s.icon} size={22} stroke={2} />
              </span>
              <h2 className="text-[18px] font-semibold tracking-[-0.015em]">
                <span className="text-ink-2">{i + 1}. </span>{s.t}
              </h2>
              <p className="text-[15px] leading-relaxed text-ink-2">{s.b}</p>
            </li>
          ))}
        </ol>
      </section>

      {products.length > 0 && (
        <section className="wrap mt-20">
          <div className="flex max-w-2xl flex-col gap-3">
            <p className="eyebrow">Get seen first</p>
            <h2 className="title-1">Listing is free. Boosting is optional.</h2>
            <p className="lede">Push your listing above the rest when you want more calls.</p>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => (
              <div key={p.code} className="card flex flex-col gap-2 p-6">
                <span className={`self-start rounded-full px-2.5 py-1 text-[12px] font-semibold ${p.kind === "featured" ? "bg-ink text-canvas" : "bg-accent-soft text-accent-ink"}`}>
                  {p.kind === "featured" ? "Featured" : "Bump"}
                </span>
                <h3 className="mt-1 text-[18px] font-semibold tracking-[-0.015em]">{p.name}</h3>
                <p className="text-[15px] leading-relaxed text-ink-2">{p.description}</p>
                <p className="mt-auto pt-3 text-[26px] font-bold tracking-[-0.03em]">
                  Rs {Number(p.price_lkr).toLocaleString("en-LK")}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-[13px] text-ink-2">Prices in LKR. Payments by PayHere. See our <Link href="/refund-policy" className="underline">refund policy</Link>.</p>
        </section>
      )}

      <section className="wrap mt-20 grid gap-10 lg:grid-cols-[1fr_1.3fr]">
        <h2 className="title-2">Questions owners ask</h2>
        <Faq
          items={[
            { q: "Does renta.lk take a commission?", a: "No. Renters pay you directly. renta.lk only charges if you choose to boost or feature a listing." },
            { q: "Who sees my phone number?", a: "Your number is shown on your listings so renters can call you. Nothing else on your account is public." },
            { q: "Why do I need to verify my number?", a: "It keeps fake listings off the site. Listings from verified owners go live straight away; unverified ones wait for a quick review." },
            { q: "Can I pause a listing?", a: "Yes — pause it from your dashboard when the vehicle is booked, and switch it back on in one tap." },
          ]}
        />
      </section>
    </>
  );
}
