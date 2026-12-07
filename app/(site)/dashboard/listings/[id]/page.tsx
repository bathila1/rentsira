import { toDriverMode } from "@/lib/listings";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/server/auth";
import { createUserClient } from "@/lib/server/supabase";
import ListingForm from "../../ListingForm";

export default async function EditListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { user, profile } = await requireUser();
  const supabase = await createUserClient();
  const { data: v } = await supabase
    .from("uploaded_rent_vehicles")
    // "*": driver_mode only exists after 20261211_driver_both.sql.
    .select("*")
    .eq("id", id)
    .eq("seller_id", user.id)
    .maybeSingle();
  if (!v) notFound();

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <h2 className="title-2">Edit {v.make} {v.model}</h2>
      <ListingForm
        id={id}
        profile={{ name: profile?.full_name ?? "", phone: profile?.phone ?? "" }}
        initial={{
          type: v.type,
          make: v.make ?? "",
          model: v.model ?? "",
          year: v.year ? String(v.year) : "",
          fuel_type: v.fuel_type ?? "",
          seat_count: v.seat_count ? String(v.seat_count) : "",
          with_driver: !!v.with_driver,
          driver_mode: toDriverMode(v.driver_mode, v.with_driver),
          district: v.district ?? "",
          daily_rate: v.daily_rate ? String(v.daily_rate) : "",
          weekly_rate: v.weekly_rate ? String(v.weekly_rate) : "",
          monthly_rate: v.monthly_rate ? String(v.monthly_rate) : "",
          description: v.description ?? "",
          latitude: v.latitude,
          longitude: v.longitude,
          image_urls: v.image_urls ?? [],
        }}
      />
    </div>
  );
}
