import Link from "next/link";
import Icon from "@/components/site/Icon";
import BusinessForm from "@/components/site/BusinessForm";
import { requireUser } from "@/lib/server/auth";
import { createUserClient } from "@/lib/server/supabase";
import { absoluteUrl } from "@/utils/seo";
import CopyLink from "@/app/(console)/admin/listings/[id]/CopyLink";

/** The owner's own page on renta.lk: build it, see where it stands, share it. */
export default async function MyBusinessPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const { user, profile } = await requireUser("/dashboard/business");
  const sp = await searchParams;
  const supabase = await createUserClient();
  const { data: b, error } = await supabase.from("businesses").select("*").eq("owner_id", user.id).maybeSingle();

  if (error) {
    return <p className="card px-6 py-10 text-center text-ink-2">Business pages are coming soon.</p>;
  }

  const url = b ? absoluteUrl(`/b/${b.slug}`) : "";
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      {!b && (
        <section className="flex flex-col gap-2">
          <span className="eyebrow">Your own page</span>
          <h2 className="title-1">A page for your rental business</h2>
          <p className="text-[15px] text-ink-2">
            All your ads in one place, with your logo, cover photo and contact buttons — at a short link you can share on
            Facebook, WhatsApp and your business card. Google finds it too. Free.
          </p>
        </section>
      )}

      {sp.saved && b?.status === "pending" && (
        <p role="status" className="rounded-2xl bg-[#e7f6ec] px-4 py-3 text-[14px] text-[#1d6b3a]">Sent! We’ll review your page shortly — usually within a day.</p>
      )}
      {sp.saved && b?.status === "active" && <p role="status" className="rounded-2xl bg-[#e7f6ec] px-4 py-3 text-[14px] text-[#1d6b3a]">Saved. Your page is updated.</p>}

      {b && (
        <section className="card flex flex-col gap-3 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-1 text-[12px] font-semibold ${
                b.status === "active" ? "bg-[#e7f6ec] text-[#1d6b3a]" : b.status === "rejected" ? "bg-accent-soft text-accent-ink" : "bg-[#fff6dd] text-[#7a5a00]"
              }`}
            >
              {b.status === "active" ? "Live" : b.status === "pending" ? "Waiting for approval" : b.status === "paused" ? "Paused by renta.lk" : "Needs changes"}
            </span>
            {b.verified && <span className="inline-flex items-center gap-1 rounded-full bg-sunken px-2.5 py-1 text-[12px] font-semibold"><Icon name="shield" size={13} stroke={2.2} /> Verified</span>}
          </div>
          {b.status === "rejected" && b.reject_reason && <p className="text-[14px] text-accent-ink">{b.reject_reason} Edit the page below and save to send it again.</p>}
          <div className="flex items-center gap-2 overflow-hidden rounded-2xl bg-sunken px-4 py-3 text-[14px]">
            <Icon name="link" size={16} className="shrink-0 text-ink-2" />
            <span className="truncate">{url.replace(/^https?:\/\//, "")}</span>
          </div>
          {b.status === "active" && (
            <div className="flex flex-wrap gap-2">
              <Link href={`/b/${b.slug}`} className="btn btn-primary btn-sm">View my page</Link>
              <CopyLink text={url} />
              <a href={`https://wa.me/?text=${encodeURIComponent(`${b.name} on renta.lk: ${url}`)}`} target="_blank" rel="noopener" className="btn btn-quiet btn-sm">
                <Icon name="chat" size={15} /> Share on WhatsApp
              </a>
            </div>
          )}
        </section>
      )}

      <BusinessForm
        initial={
          b
            ? {
                name: b.name, slug: b.slug, tagline: b.tagline ?? "", about: b.about ?? "", logo_url: b.logo_url ?? "",
                cover_url: b.cover_url ?? "", phone: b.phone ?? "", whatsapp: b.whatsapp ?? "", district: b.district ?? "", address: b.address ?? "",
              }
            : { name: profile?.full_name ?? "", phone: profile?.phone ?? "" }
        }
      />
      {!b && <p className="text-center text-[13px] text-ink-2">Your ads appear on the page automatically.</p>}
    </div>
  );
}
