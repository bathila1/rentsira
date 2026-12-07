import type { Metadata } from "next";
import Image from "next/image";
import { getListing, formatRs } from "@/lib/listings";
import RequestForm from "./RequestForm";
import { WEDDING } from "@/components/site/wedding/font";

export const metadata: Metadata = {
  title: "Request a vehicle — renta.lk",
  description: "Tell owners what you need and when. Free, and your number is verified so owners know you’re genuine.",
  robots: { index: false, follow: true },
};

export default async function RequestPage({ searchParams }: { searchParams: Promise<{ listing?: string; for?: string }> }) {
  const { listing: id, for: purpose } = await searchParams;
  const listing = id && /^[0-9a-f-]{36}$/i.test(id) ? await getListing(id.toLowerCase()) : null;

  // From a wedding car ad, or "Request a wedding car" on the collection page.
  const wedding = listing ? listing.category.slug === "wedding-car-rent" : purpose === "wedding";

  return (
    <section className={`wrap pt-8 sm:pt-12 ${wedding ? `${WEDDING} pb-10` : ""}`}>
      <div className="mx-auto flex max-w-2xl flex-col gap-6">
        <div className="flex flex-col gap-2">
          <p className="eyebrow">{wedding ? "The Wedding Collection" : "Booking request"}</p>
          <h1 className={wedding ? "wed-title" : "title-1"}>
            {listing ? (wedding ? "Request this wedding car" : "Request this vehicle") : wedding ? "Tell us about your day" : "Tell us what you need"}
          </h1>
          <p className="lede">
            {listing
              ? "The owner gets your request straight away and contacts you to confirm."
              : "We’ll pass your request to owners who match. It’s free."}
          </p>
        </div>

        {listing && (
          <div className="card flex items-center gap-4 p-3">
            <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-sunken">
              {listing.images[0] && <Image src={listing.images[0]} alt="" fill sizes="96px" className="object-cover" />}
            </div>
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-[16px] font-semibold">{listing.title}</span>
              <span className="text-[13px] text-ink-2">
                {listing.districtName} · {formatRs(listing.dailyRate)}{listing.dailyRate ? "/day" : ""}
              </span>
            </div>
          </div>
        )}

        <RequestForm
          listingId={listing?.id ?? null}
          category={listing?.category.slug ?? (wedding ? "wedding-car-rent" : null)}
          defaultDistrict={listing?.district?.name ?? ""}
          wedding={wedding}
          withDriverDefault={listing?.driverMode === "driver"}
        />
      </div>
    </section>
  );
}
