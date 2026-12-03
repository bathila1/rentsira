import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/server/auth";
import { createUserClient } from "@/lib/server/supabase";
import { getSiteSettings } from "@/utils/site-settings.server";
import { getPayHereConfig } from "@/lib/server/payhere";
import { timeLeft } from "@/lib/server/owner";
import { settingsData } from "@/settings";
import BoostPicker from "./BoostPicker";

export default async function BoostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { user } = await requireUser();
  const supabase = await createUserClient();

  const [{ data: vehicle }, { data: item }, { data: products }, settings, payhere] = await Promise.all([
    supabase.from("uploaded_rent_vehicles").select("id, make, model, year, status, bumped_until, featured_until").eq("id", id).eq("seller_id", user.id).maybeSingle(),
    // Item ads boost through the same page.
    supabase.from("item_listings").select("id, title, status, bumped_until, featured_until").eq("id", id).eq("owner_id", user.id).maybeSingle(),
    supabase.from("products").select("code, kind, name, description, duration_hours, price_lkr").eq("active", true).order("sort"),
    getSiteSettings(),
    getPayHereConfig(),
  ]);
  const kind = vehicle ? "vehicle" : "item";
  const listing = vehicle ?? item;
  if (!listing) notFound();

  const title = vehicle ? [vehicle.make, vehicle.model, vehicle.year].filter(Boolean).join(" ") : (item?.title ?? "your ad");
  const bumped = timeLeft(listing.bumped_until);
  const featured = timeLeft(listing.featured_until);
  const wa = settingsData.SupportWhatsappNumber.replace(/\D/g, "");

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <Link href="/dashboard/listings" className="text-[14px] text-ink-2 hover:text-ink">← Listings</Link>
        <h2 className="title-2">Boost {title}</h2>
        <p className="text-[15px] text-ink-2">
          {featured ? `Featured — ${featured}. ` : ""}
          {bumped ? `Boosted — ${bumped}. ` : ""}
          {!featured && !bumped && "Boosted listings appear above regular ones on every page they’re listed on."}
        </p>
      </div>

      {listing.status !== "active" ? (
        <p className="card p-6 text-[15px] text-ink-2">Only live listings can be boosted.</p>
      ) : (
        <BoostPicker
          listingId={listing.id}
          kind={kind}
          freeBumps={settings.free_bump_enabled}
          paymentsOpen={!!payhere}
          sandbox={payhere?.mode === "sandbox"}
          products={(products ?? []).map((p) => ({ ...p, price_lkr: Number(p.price_lkr) }))}
          whatsappHref={`https://wa.me/${wa}?text=${encodeURIComponent(`Hi! I'd like to boost my listing "${title}" on renta.lk.`)}`}
        />
      )}
    </div>
  );
}
