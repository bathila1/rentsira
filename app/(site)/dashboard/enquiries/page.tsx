import { requireUser } from "@/lib/server/auth";
import { createUserClient } from "@/lib/server/supabase";
import { toWhatsAppNumber } from "@/lib/listings";
import EnquiryActions from "./EnquiryActions";

type Payload = {
  vehicle?: string;
  pickup_date?: string;
  pickup_time?: string;
  return_date?: string;
  return_time?: string;
  district?: string;
  pickup_location?: string;
  with_driver?: boolean;
  passengers?: number;
  purpose?: string;
  wedding_hours?: number | null;
  decoration?: boolean;
  whatsapp?: string;
  residency?: string;
  licence?: string | null;
  notes?: string;
};

const TONE: Record<string, string> = {
  new: "bg-accent text-white",
  seen: "bg-sunken text-ink-2",
  contacted: "bg-[#e9f8ef] text-[#146c38] dark:bg-[#0f2a1b] dark:text-[#6fdc9c]",
  closed: "bg-sunken text-ink-2",
  spam: "bg-sunken text-ink-2 line-through",
};

export default async function EnquiriesPage() {
  const { user } = await requireUser();
  const supabase = await createUserClient();
  const { data } = await supabase
    .from("enquiries")
    .select("id, ref_code, renter_name, renter_phone, phone_verified, payload, status, created_at")
    .eq("owner_id", user.id)
    .neq("status", "spam")
    .order("created_at", { ascending: false })
    .limit(100);
  const items = data ?? [];

  return (
    <section className="flex flex-col gap-4">
      <h2 className="title-2">Requests <span className="text-ink-2">· {items.length}</span></h2>
      {items.length === 0 && (
        <p className="card px-6 py-10 text-center text-[15px] text-ink-2">
          No requests yet. When a renter sends one from your listing, it appears here and we text you.
        </p>
      )}
      {items.map((e) => {
        const p = e.payload as Payload;
        const wa = toWhatsAppNumber(p.whatsapp || e.renter_phone);
        const msg = encodeURIComponent(`Hi ${e.renter_name}, this is about your renta.lk request ${e.ref_code}${p.vehicle ? ` for the ${p.vehicle}` : ""}.`);
        const rows: [string, string | undefined][] = [
          ["Dates", `${p.pickup_date}${p.pickup_time ? ` ${p.pickup_time}` : ""} → ${p.return_date}${p.return_time ? ` ${p.return_time}` : ""}`],
          ["Pickup", [p.pickup_location, p.district].filter(Boolean).join(", ")],
          ["Driver", p.with_driver ? "With driver" : "Without driver"],
          ["Passengers", p.passengers ? String(p.passengers) : undefined],
          ["Purpose", p.purpose],
          ...(p.purpose === "Wedding" ? ([["Wedding", `${p.wedding_hours ?? "?"} hours${p.decoration ? " · decoration wanted" : ""}`]] as [string, string][]) : []),
          ["Renter", p.residency],
          ...(p.with_driver ? [] : ([["Licence", p.licence ?? undefined]] as [string, string | undefined][])),
          ["Notes", p.notes || undefined],
        ];

        return (
          <article key={e.id} className="card flex flex-col gap-4 p-5">
            <header className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-2">
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${TONE[e.status] ?? ""}`}>{e.status}</span>
                  <span className="text-[12px] text-ink-2">{e.ref_code} · {new Date(e.created_at).toLocaleString("en-LK", { timeZone: "Asia/Colombo", dateStyle: "medium", timeStyle: "short" })}</span>
                </div>
                <h3 className="text-[18px] font-semibold">{e.renter_name}</h3>
                <p className="text-[14px] text-ink-2">{p.vehicle ?? "General request"}</p>
              </div>
              <div className="flex gap-2">
                <a href={`tel:${e.renter_phone}`} className="btn btn-quiet btn-sm">Call {e.renter_phone}</a>
                {wa && <a href={`https://wa.me/${wa}?text=${msg}`} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp btn-sm">WhatsApp</a>}
              </div>
            </header>
            <dl className="grid gap-x-6 gap-y-2 text-[14px] sm:grid-cols-2">
              {rows.filter(([, v]) => v).map(([k, v]) => (
                <div key={k} className="flex gap-2">
                  <dt className="w-24 shrink-0 text-ink-2">{k}</dt>
                  <dd className="min-w-0 whitespace-pre-line break-words">{v}</dd>
                </div>
              ))}
            </dl>
            {e.phone_verified && <p className="text-[12px] text-ink-2">✓ Phone number verified by SMS</p>}
            <EnquiryActions id={e.id} status={e.status} />
          </article>
        );
      })}
    </section>
  );
}
