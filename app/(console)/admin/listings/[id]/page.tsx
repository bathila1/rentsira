import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import Icon from "@/components/site/Icon";
import { requireAdmin } from "@/lib/server/auth";
import { createServiceClient } from "@/lib/server/supabase";
import { confirmMessage, confirmUrl, vehiclePath, waNumber } from "@/lib/server/assisted";
import { toDriverMode } from "@/lib/listings";
import ListingForm from "@/app/(site)/dashboard/ListingForm";
import { confirmForCustomer, moderateListing, resendConfirmation } from "../../actions";
import { AdminButton } from "../../controls";
import CopyLink from "./CopyLink";

const fmt = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("en-LK", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Colombo" }) : null;

/** One ad posted for a customer: where it stands, the link, and editing. */
export default async function AdminAssistedListing({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ sms?: string; edit?: string }>;
}) {
  await requireAdmin();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const db = createServiceClient();
  const [{ data: l }, { data: c }, { data: businesses }] = await Promise.all([
    db.from("uploaded_rent_vehicles").select("*").eq("id", id).maybeSingle(),
    db.from("ad_confirmations").select("*").eq("listing_id", id).maybeSingle(),
    db.from("businesses").select("id, name").in("status", ["active", "pending"]).order("name"),
  ]);
  if (!l) notFound();

  const title = [l.make, l.model, l.year].filter(Boolean).join(" ") || l.type;
  const path = vehiclePath(l);
  const owned = !!l.seller_id;
  const expired = c && !c.confirmed_at && new Date(c.expires_at) < new Date();
  const link = c ? confirmUrl(c.token) : null;
  const wa = c && link ? `https://wa.me/${waNumber(c.phone)}?text=${encodeURIComponent(confirmMessage(c.name, title, c.token))}` : null;

  const state = owned
    ? { tone: "bg-sunken", label: "Moved to the owner’s account", body: "They signed up with this number and now manage the ad themselves." }
    : l.status === "awaiting_owner"
      ? expired
        ? { tone: "bg-accent-soft text-accent-ink", label: "Link expired", body: "Send a new link." }
        : { tone: "bg-[#fff6dd] text-[#7a5a00]", label: `Waiting for ${c?.name ?? "the customer"} to publish`, body: "It goes live as soon as they tap Publish in the link." }
      : l.status === "active"
        ? { tone: "bg-[#e7f6ec] text-[#1d6b3a]", label: "Live", body: c?.confirmed_by === "admin" ? "You published it for the customer." : "The customer published it from the link." }
        : l.status === "rejected" && c?.declined_at
          ? { tone: "bg-accent-soft text-accent-ink", label: "Declined by the customer", body: "They tapped “This isn’t right”. Fix the ad and send a new link." }
          : { tone: "bg-sunken", label: l.status, body: l.reject_reason ?? "" };

  if (sp.edit === "1" && !owned) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
        <div className="flex flex-col gap-1">
          <Link href={`/admin/listings/${id}`} className="text-[13px] text-ink-2 hover:text-ink">← Back</Link>
          <h1 className="title-1">Edit {title}</h1>
        </div>
        <ListingForm
          id={id}
          initial={{
            type: l.type, make: l.make ?? "", model: l.model ?? "", year: l.year ? String(l.year) : "",
            fuel_type: l.fuel_type ?? "", seat_count: l.seat_count ? String(l.seat_count) : "", with_driver: !!l.with_driver, driver_mode: toDriverMode(l.driver_mode, l.with_driver),
            district: l.district ?? "", daily_rate: l.daily_rate ? String(l.daily_rate) : "", weekly_rate: l.weekly_rate ? String(l.weekly_rate) : "",
            monthly_rate: l.monthly_rate ? String(l.monthly_rate) : "", description: l.description ?? "", latitude: l.latitude, longitude: l.longitude,
            image_urls: l.image_urls ?? [],
          }}
          profile={{ name: c?.name ?? l.manual_seller_name ?? "", phone: c?.phone ?? l.manual_seller_phone ?? "" }}
          assisted={{ businesses: businesses ?? [], businessId: l.business_id ?? null }}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
      <div className="flex flex-col gap-1">
        <Link href="/admin/listings?status=awaiting_owner" className="text-[13px] text-ink-2 hover:text-ink">← Vehicle ads</Link>
        <h1 className="title-1">{title}</h1>
      </div>

      {sp.sms === "sent" && c && (
        <p role="status" className="rounded-2xl bg-[#e7f6ec] px-4 py-3 text-[14px] text-[#1d6b3a]">Saved, and the link was texted to {c.phone}.</p>
      )}
      {sp.sms && sp.sms !== "sent" && <p role="alert" className="rounded-2xl bg-accent-soft px-4 py-3 text-[14px] text-accent-ink">{sp.sms}</p>}

      <section className={`flex flex-col gap-1 rounded-[22px] px-5 py-4 ${state.tone}`}>
        <span className="text-[16px] font-semibold">{state.label}</span>
        {state.body && <span className="text-[14px] opacity-90">{state.body}</span>}
      </section>

      {c && !owned && (
        <section className="card flex flex-col gap-4 p-5">
          <div className="flex flex-col gap-0.5">
            <span className="text-[13px] text-ink-2">Customer</span>
            <span className="text-[16px] font-semibold">{c.name} · {c.phone}</span>
          </div>
          <ol className="flex flex-col gap-2 text-[14px]">
            <li className="flex items-center gap-2"><Icon name="check" size={16} stroke={2.4} className="text-[#1d6b3a]" /> Prepared {fmt(c.created_at)}</li>
            <li className="flex items-center gap-2">
              <Icon name={c.sms_sent_at ? "check" : "info"} size={16} stroke={2.4} className={c.sms_sent_at ? "text-[#1d6b3a]" : "text-accent-ink"} />
              {c.sms_sent_at ? `Texted ${fmt(c.sms_sent_at)}` : `Not texted${c.sms_error ? ` (${c.sms_error.replace(/_/g, " ")})` : ""} — send it on WhatsApp`}
            </li>
            <li className="flex items-center gap-2">
              <Icon name={c.confirmed_at ? "check" : "calendar"} size={16} stroke={2.2} className={c.confirmed_at ? "text-[#1d6b3a]" : "text-ink-2"} />
              {c.confirmed_at ? `Published ${fmt(c.confirmed_at)}` : `Link valid until ${fmt(c.expires_at)}`}
            </li>
          </ol>

          {!c.confirmed_at && link && wa && (
            <>
              <div className="flex items-center gap-2 overflow-hidden rounded-2xl bg-sunken px-4 py-3 text-[13px] text-ink-2">
                <Icon name="link" size={16} className="shrink-0" />
                <span className="truncate">{link}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <a href={wa} target="_blank" rel="noopener" className="btn btn-primary btn-sm">
                  <Icon name="chat" size={16} stroke={2} /> Send on WhatsApp
                </a>
                <CopyLink text={link} />
                <AdminButton label="Text a new link" action={resendConfirmation.bind(null, id)} />
                <AdminButton label="They said yes — publish now" confirm="Publish it now?" action={confirmForCustomer.bind(null, id)} />
              </div>
            </>
          )}
        </section>
      )}

      <section className="card flex flex-col gap-4 p-5">
        <div className="flex gap-4">
          <div className="relative h-24 w-32 shrink-0 overflow-hidden rounded-xl bg-sunken">
            {l.image_urls?.[0] && <Image src={l.image_urls[0]} alt="" fill sizes="128px" className="object-cover" />}
          </div>
          <div className="flex min-w-0 flex-col gap-0.5 text-[14px]">
            <span className="text-[16px] font-semibold">{title}</span>
            <span className="text-ink-2">{l.type} · {l.district} · Rs {Number(l.daily_rate ?? 0).toLocaleString("en-LK")}</span>
            <span className="text-ink-2">{(l.image_urls ?? []).length} photos</span>
            {l.business_id && <span className="text-ink-2">On {(businesses ?? []).find((b) => b.id === l.business_id)?.name ?? "a business page"}</span>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {!owned && <Link href={`/admin/listings/${id}?edit=1`} className="btn btn-quiet btn-sm"><Icon name="edit" size={15} /> Edit ad</Link>}
          {l.status === "active" && <Link href={path} target="_blank" className="btn btn-quiet btn-sm">View live ad ↗</Link>}
          {l.status === "active" && <AdminButton label="Pause" action={moderateListing.bind(null, id, "pause", "")} />}
          {l.status === "paused" && <AdminButton tone="primary" label="Put live" action={moderateListing.bind(null, id, "approve", "")} />}
          <AdminButton tone="danger" label="Delete" confirm="Confirm delete" redirectTo="/admin/listings" action={moderateListing.bind(null, id, "delete", "")} />
        </div>
      </section>
    </div>
  );
}
