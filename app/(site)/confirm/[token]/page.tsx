import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Icon from "@/components/site/Icon";
import { createServiceClient } from "@/lib/server/supabase";
import { vehiclePath } from "@/lib/server/assisted";
import { formatRs } from "@/lib/listings";
import ConfirmButtons from "./ConfirmButtons";

export const metadata: Metadata = { title: "Check your ad — renta.lk", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/**
 * Where the customer lands from the text we sent: their ad as renters will
 * see it, and one button to publish it. Opening the page changes nothing.
 */
export default async function ConfirmAdPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const valid = /^[A-Za-z0-9_-]{24,64}$/.test(token);
  const { data: c } = valid
    ? await createServiceClient()
        .from("ad_confirmations")
        .select("name, phone, expires_at, confirmed_at, listing:uploaded_rent_vehicles(id, make, model, year, type, district, daily_rate, image_urls, description, with_driver, seat_count, fuel_type, status)")
        .eq("token", token)
        .maybeSingle()
    : { data: null };
  const l = c ? (Array.isArray(c.listing) ? c.listing[0] : c.listing) : null;

  if (!c || !l) return <Message title="This link doesn’t work" body="It may have been replaced by a newer one. Check your latest text from renta.lk, or WhatsApp us." />;
  if (c.confirmed_at || l.status === "active") {
    return (
      <Message title="Your ad is already live" body="Thanks for confirming.">
        <Link href={vehiclePath(l)} className="btn btn-primary">See your ad</Link>
      </Message>
    );
  }
  if (new Date(c.expires_at) < new Date()) return <Message title="This link has expired" body="WhatsApp us and we’ll send you a new one." />;

  const title = [l.make, l.model, l.year].filter(Boolean).join(" ") || l.type;
  const photos: string[] = l.image_urls ?? [];
  const facts = [l.district, l.seat_count ? `${l.seat_count} seats` : null, l.fuel_type, l.with_driver ? "With driver" : "Self-drive"].filter(Boolean);

  return (
    <section className="wrap flex max-w-xl flex-col gap-5 py-6 sm:py-12">
      <div className="flex flex-col gap-1.5">
        <span className="eyebrow">Hi {c.name?.split(" ")[0] ?? "there"}</span>
        <h1 className="title-1">Your ad is ready</h1>
        <p className="text-[15px] text-ink-2">Check the details, then publish it. It’s free.</p>
      </div>

      <article className="card overflow-hidden">
        {photos.length > 0 && (
          <div className="grid grid-cols-3 gap-1">
            {photos.slice(0, 3).map((src, i) => (
              <div key={src} className={`relative bg-sunken ${i === 0 ? "col-span-3 aspect-[16/10]" : "aspect-[4/3]"}`}>
                <Image src={src} alt={`${title} photo ${i + 1}`} fill sizes={i === 0 ? "600px" : "200px"} className="object-cover" priority={i === 0} />
              </div>
            ))}
          </div>
        )}
        <div className="flex flex-col gap-2 p-5">
          <h2 className="text-[20px] font-semibold tracking-[-0.02em]">{title}</h2>
          <p className="text-[14px] text-ink-2">{facts.join(" · ")}</p>
          <p className="text-[18px] font-semibold">{formatRs(l.daily_rate)}<span className="text-[14px] font-normal text-ink-2"> /day</span></p>
          {l.description && <p className="line-clamp-4 text-[14.5px] leading-relaxed text-ink-2">{l.description}</p>}
          <p className="mt-1 flex items-center gap-3 rounded-2xl bg-sunken px-4 py-3">
            <Icon name="phone" size={18} className="shrink-0 text-ink-2" />
            <span className="flex flex-col">
              <span className="text-[12.5px] text-ink-2">Renters will call and WhatsApp you on</span>
              <span className="text-[16px] font-semibold tracking-[0.01em]">{prettyPhone(c.phone)}</span>
            </span>
          </p>
        </div>
      </article>

      <ConfirmButtons token={token} phone={prettyPhone(c.phone)} />
    </section>
  );
}

const prettyPhone = (p: string) => p.replace(/^(\d{3})(\d{3})(\d{4})$/, "$1 $2 $3");

function Message({ title, body, children }: { title: string; body: string; children?: React.ReactNode }) {
  return (
    <section className="wrap flex max-w-md flex-col items-center gap-3 py-16 text-center">
      <h1 className="title-2">{title}</h1>
      <p className="text-[15px] text-ink-2">{body}</p>
      {children}
    </section>
  );
}
