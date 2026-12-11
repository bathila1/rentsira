import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import Icon, { WhatsAppIcon } from "@/components/site/Icon";
import ListingCard from "@/components/site/ListingCard";
import ShareButton from "@/components/site/ShareButton";
import JsonLd from "@/components/JsonLd";
import { getBusiness, businessPath } from "@/lib/business";
import { findListings, toWhatsAppNumber, type Listing } from "@/lib/listings";
import { findItems } from "@/lib/items";
import { absoluteUrl, itemListJsonLd } from "@/utils/seo";
import { businessDescription, businessTitle } from "@/lib/serp";

export const revalidate = 3600;
export const dynamicParams = true;
export async function generateStaticParams() {
  return [];
}

type Params = { params: Promise<{ slug: string }> };

async function load(slug: string) {
  const b = await getBusiness(slug);
  if (!b) return null;
  const [vehicles, items] = await Promise.all([
    findListings({ business: { id: b.id, ownerId: b.ownerId }, limit: 60 }),
    b.ownerId ? findItems({ ownerId: b.ownerId, limit: 60 }) : Promise.resolve({ items: [] as Listing[], total: 0 }),
  ]);
  return { b, ads: [...vehicles.items, ...items.items] };
}

/** "Cars, vans & tents" — what this business rents, for titles. */
function whatTheyRent(ads: Listing[]) {
  const names = [...new Set(ads.map((a) => a.category.plural))];
  if (!names.length) return "Rentals";
  if (names.length === 1) return names[0];
  return `${names.slice(0, -1).join(", ")} & ${names[names.length - 1]}`.replace(/^(.)/, (c) => c.toUpperCase());
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const data = await load((await params).slug);
  if (!data) return { title: "Page not found — renta.lk", robots: { index: false } };
  const { b, ads } = data;
  const place = b.district ?? "Sri Lanka";
  const what = whatTheyRent(ads);
  const title = businessTitle({ name: b.name, what, place });
  const description = businessDescription({ count: ads.length, place, what, tagline: b.tagline || b.about || null });
  const image = b.cover || b.logo;
  return {
    title,
    description,
    alternates: { canonical: businessPath(b.slug) },
    openGraph: { title: b.name, description, url: businessPath(b.slug), type: "profile", ...(image ? { images: [{ url: image, alt: b.name }] } : {}) },
    // No ads yet: kept out of Google until the first one (empty pages read as thin).
    robots: ads.length > 0 ? undefined : { index: false, follow: true },
  };
}

const prettyPhone = (p: string) => p.replace(/^(\d{3})(\d{3})(\d{4})$/, "$1 $2 $3");

export default async function BusinessPage({ params }: Params) {
  const data = await load((await params).slug);
  if (!data) notFound();
  const { b, ads } = data;
  const url = absoluteUrl(businessPath(b.slug));
  const wa = toWhatsAppNumber(b.whatsapp);
  const waText = encodeURIComponent(`Hi ${b.name}! I found you on renta.lk (${url}).`);
  const since = new Date(b.createdAt).toLocaleDateString("en-LK", { month: "long", year: "numeric" });
  const groups = [...new Set(ads.map((a) => a.category.slug))].map((slug) => {
    const list = ads.filter((a) => a.category.slug === slug);
    return { slug, name: list[0].category.plural, icon: list[0].category.icon, list };
  });
  const initials = b.name.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");

  return (
    <div className="pb-6">
      {/* ─── Cover ─── */}
      <div className="relative h-[200px] overflow-hidden bg-[radial-gradient(120%_120%_at_80%_0%,#3b1d2a_0%,#111827_55%,#0b0f19_100%)] sm:h-[320px] lg:h-[380px]">
        {b.cover && <Image src={b.cover} alt={`${b.name}`} fill priority sizes="100vw" className="object-cover [animation:biz-zoom_14s_ease-out_both]" />}
        <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgb(0_0_0/0)_45%,rgb(0_0_0/0.35)_100%)]" />
      </div>

      {/* ─── Header card ─── */}
      <section className="wrap relative -mt-12 sm:-mt-20">
        <div className="card flex flex-col gap-5 p-5 [animation:card-in_.5s_cubic-bezier(.2,.7,.2,1)_both] sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-6">
            <div className="relative -mt-14 flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-[28px] bg-ink text-[30px] font-bold tracking-[-0.03em] text-canvas shadow-[var(--shadow-float)] ring-4 ring-surface sm:-mt-24 sm:size-32 sm:text-[40px]">
              {b.logo ? <Image src={b.logo} alt={`${b.name} logo`} fill sizes="128px" className="object-cover" /> : initials}
            </div>
            <div className="flex min-w-0 flex-col gap-1.5">
              <h1 className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[28px] leading-[1.08] font-bold tracking-[-0.035em] sm:text-[42px]">
                {b.name}
                {b.verified && (
                  <span title="Verified by renta.lk" className="inline-flex items-center gap-1 rounded-full bg-[#e8f1ff] px-2.5 py-1 text-[12px] font-semibold tracking-normal text-[#1d5fd1]">
                    <Icon name="check" size={13} stroke={2.8} /> Verified
                  </span>
                )}
              </h1>
              {b.tagline && <p className="text-[16px] text-ink-2 sm:text-[18px]">{b.tagline}</p>}
            </div>
          </div>

          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[14px] text-ink-2">
            {b.district && <li className="flex items-center gap-1.5"><Icon name="pin" size={16} /> {b.district}</li>}
            {ads.length > 0 && <li className="flex items-center gap-1.5"><Icon name="list" size={16} /> {ads.length} ad{ads.length === 1 ? "" : "s"}</li>}
            <li className="flex items-center gap-1.5"><Icon name="calendar" size={16} /> On renta.lk since {since}</li>
          </ul>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            {b.phone && (
              <a href={`tel:${b.phone}`} className="btn btn-primary">
                <Icon name="phone" size={18} stroke={2} /> Call
              </a>
            )}
            {wa && (
              <a href={`https://wa.me/${wa}?text=${waText}`} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
                <WhatsAppIcon size={18} /> WhatsApp
              </a>
            )}
            <ShareButton url={url} title={b.name} className="btn btn-quiet col-span-2 sm:col-span-1" />
          </div>
        </div>
      </section>

      {/* ─── Ads ─── */}
      <section className="wrap mt-10 sm:mt-14" aria-label={`Rentals from ${b.name}`}>
        <div className="flex flex-col gap-3">
          <h2 className="title-2">Available to rent</h2>
          {groups.length > 1 && (
            <div className="rail rail-wrap" role="list">
              {groups.map((g) => (
                <a key={g.slug} role="listitem" href={`#${g.slug}`} className="chip">
                  <Icon name={g.icon} size={16} /> {g.name} <span className="text-ink-2">{g.list.length}</span>
                </a>
              ))}
            </div>
          )}
        </div>

        {ads.length === 0 ? (
          <p className="card mt-5 px-6 py-12 text-center text-[15px] text-ink-2">New ads are on the way. Call or WhatsApp {b.name} to ask what’s available.</p>
        ) : (
          groups.map((g) => (
            <div key={g.slug} id={g.slug} className="mt-6 scroll-mt-24">
              {groups.length > 1 && <h3 className="mb-4 text-[17px] font-semibold">{g.name}</h3>}
              <div className="grid grid-cols-1 gap-x-5 gap-y-9 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {g.list.map((l, i) => <ListingCard key={`${l.kind}-${l.id}`} listing={l} priority={i < 2} />)}
              </div>
            </div>
          ))
        )}
      </section>

      {/* ─── About ─── */}
      {(b.about || b.address) && (
        <section className="wrap mt-14">
          <div className="card grid gap-6 p-6 sm:p-8 lg:grid-cols-[1.4fr_1fr]">
            {b.about && (
              <div className="flex flex-col gap-3">
                <h2 className="title-2">About {b.name}</h2>
                <p className="text-[16px] leading-relaxed whitespace-pre-line text-ink-2">{b.about}</p>
              </div>
            )}
            <dl className="flex flex-col gap-4 text-[15px]">
              {b.address && <div><dt className="text-[13px] text-ink-2">Address</dt><dd className="font-medium">{b.address}</dd></div>}
              {b.phone && <div><dt className="text-[13px] text-ink-2">Phone</dt><dd><a href={`tel:${b.phone}`} className="font-medium text-accent-ink">{prettyPhone(b.phone)}</a></dd></div>}
              {b.district && <div><dt className="text-[13px] text-ink-2">District</dt><dd className="font-medium">{b.district}</dd></div>}
            </dl>
          </div>
        </section>
      )}

      {/* ─── Get one ─── */}
      <section className="wrap mt-14">
        <div className="relative isolate flex flex-col items-start gap-4 overflow-hidden rounded-[28px] bg-ink px-6 py-8 text-canvas sm:flex-row sm:items-center sm:justify-between sm:px-10 sm:py-10">
          <div aria-hidden="true" className="absolute -top-20 -right-16 -z-10 size-64 rounded-full bg-accent/40 blur-3xl" />
          <div className="flex flex-col gap-1.5">
            <h2 className="text-[24px] font-bold tracking-[-0.03em] sm:text-[30px]">Need a page like this?</h2>
            <p className="max-w-md text-[15px] text-canvas/70">Your own page with all your ads, your logo and one link to share. Free for every owner.</p>
          </div>
          <Link href="/dashboard/business" className="btn shrink-0 bg-canvas text-ink hover:bg-white">
            Create your page <Icon name="arrowRight" size={16} stroke={2.2} />
          </Link>
        </div>
      </section>

      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": ads.length && ads.every((a) => a.kind === "vehicle") ? "AutoRental" : "LocalBusiness",
            name: b.name,
            url,
            ...(b.logo ? { logo: b.logo } : {}),
            ...(b.cover || b.logo ? { image: b.cover || b.logo } : {}),
            ...(b.tagline || b.about ? { description: (b.tagline || b.about).slice(0, 300) } : {}),
            ...(b.phone ? { telephone: `+94${b.phone.replace(/^0/, "")}` } : {}),
            address: { "@type": "PostalAddress", ...(b.address ? { streetAddress: b.address } : {}), ...(b.district ? { addressRegion: b.district } : {}), addressCountry: "LK" },
          },
          ...(ads.length ? [itemListJsonLd(ads)] : []),
        ]}
      />
    </div>
  );
}
