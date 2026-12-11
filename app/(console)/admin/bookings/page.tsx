import { requireAdmin } from "@/lib/server/auth";
import { createServiceClient } from "@/lib/server/supabase";
import { setBookingStatus } from "../actions";
import { AdminButton } from "../controls";

/** Requests sent through the v1 /book form, kept so none are lost. */
export default async function AdminBookings() {
  await requireAdmin();
  const { data } = await createServiceClient()
    .from("booking_requests")
    .select("id, renter_name, renter_phone, vehicle_type, pickup_district, pickup_date, with_driver, seat_count, notes, status, created_at")
    .order("created_at", { ascending: false })
    .limit(200);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="title-1">Old bookings</h1>
      <p className="-mt-3 text-[14px] text-ink-2">From the previous booking form. New requests appear under Requests.</p>
      <div className="card divide-y divide-line overflow-hidden">
        {(data ?? []).length === 0 && <p className="px-5 py-8 text-center text-ink-2">None.</p>}
        {(data ?? []).map((b) => (
          <div key={b.id} className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-col gap-0.5 text-[14px]">
              <span className="text-[15px] font-semibold">{b.renter_name} · <a href={`tel:${b.renter_phone}`} className="text-accent-ink">{b.renter_phone}</a></span>
              <span className="text-ink-2">
                {b.vehicle_type} · {b.pickup_district} · {b.pickup_date} · {b.with_driver ? "with driver" : "without driver"}{b.seat_count ? ` · ${b.seat_count} seats` : ""}
              </span>
              {b.notes && <span className="text-ink-2">“{b.notes}”</span>}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-sunken px-2 py-0.5 text-[12px] font-semibold">{b.status}</span>
              {(["confirmed", "completed", "rejected"] as const).filter((s) => s !== b.status).map((s) => (
                <AdminButton key={s} label={s[0].toUpperCase() + s.slice(1)} action={setBookingStatus.bind(null, String(b.id), s)} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
