"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import Icon from "@/components/site/Icon";
import { Alert, Field, Segmented, Spinner, compressImage } from "@/components/site/forms";
import { DISTRICTS } from "@/lib/catalog";
import { FUEL_TYPES, VEHICLE_TYPES, listingSchema, fieldErrors, type ListingInput } from "@/lib/validation";
import { saveListing, uploadPhoto } from "./actions";

const TYPE_LABEL: Record<(typeof VEHICLE_TYPES)[number], string> = {
  Car: "Car", Van: "Van", "Wedding Hire": "Wedding car", Bus: "Bus", Bike: "Bike",
  "3wheel": "Tuk-tuk", Lorry: "Lorry", Truck: "Truck", Trailer: "Trailer", Other: "Other",
};

const MAX_PHOTOS = 10;

type FormState = {
  type: (typeof VEHICLE_TYPES)[number];
  make: string; model: string; year: string;
  fuel_type: (typeof FUEL_TYPES)[number];
  seat_count: string; with_driver: boolean; district: string;
  daily_rate: string; weekly_rate: string; monthly_rate: string;
  description: string; latitude: number | null; longitude: number | null;
  image_urls: string[];
};

export default function ListingForm({ id, initial }: { id: string | null; initial?: Partial<FormState> }) {
  const router = useRouter();
  const [f, setF] = useState<FormState>({
    type: "Car", make: "", model: "", year: "", fuel_type: "Petrol", seat_count: "5",
    with_driver: false, district: "", daily_rate: "", weekly_rate: "", monthly_rate: "",
    description: "", latitude: null, longitude: null, image_urls: [], ...initial,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(0);
  const [saving, start] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setF((p) => ({ ...p, [k]: v }));
  const input = (k: keyof FormState) => ({
    value: String(f[k] ?? ""),
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => set(k, e.target.value as never),
  });

  async function addPhotos(files: FileList | null) {
    if (!files) return;
    const room = MAX_PHOTOS - f.image_urls.length;
    const picked = Array.from(files).slice(0, room);
    setError("");
    for (const file of picked) {
      setUploading((n) => n + 1);
      try {
        const blob = await compressImage(file);
        const fd = new FormData();
        fd.append("file", new File([blob], "photo.jpg", { type: "image/jpeg" }));
        const r = await uploadPhoto(fd);
        if (r.ok && r.data) setF((p) => ({ ...p, image_urls: [...p.image_urls, r.data!.url].slice(0, MAX_PHOTOS) }));
        else if (!r.ok) setError(r.error);
      } catch {
        setError("One of the photos couldn’t be read. Try a different one.");
      } finally {
        setUploading((n) => n - 1);
      }
    }
    if (fileInput.current) fileInput.current.value = "";
  }

  const move = (i: number, d: -1 | 1) =>
    setF((p) => {
      const arr = [...p.image_urls];
      const j = i + d;
      if (j < 0 || j >= arr.length) return p;
      [arr[i], arr[j]] = [arr[j], arr[i]];
      return { ...p, image_urls: arr };
    });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const payload: ListingInput = {
      ...f,
      year: f.year, seat_count: f.seat_count, daily_rate: f.daily_rate,
      weekly_rate: f.weekly_rate, monthly_rate: f.monthly_rate,
    } as unknown as ListingInput;
    const check = listingSchema.safeParse(payload);
    if (!check.success) {
      setErrors(fieldErrors(check.error));
      setError("Check the highlighted fields.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setErrors({});
    start(async () => {
      const r = await saveListing(id, payload);
      if (!r.ok) {
        setError(r.error);
        if (r.fields) setErrors(r.fields);
        return;
      }
      router.push("/dashboard/listings");
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-8" noValidate>
      {error && <Alert>{error}</Alert>}

      <section className="card flex flex-col gap-5 p-5 sm:p-7">
        <h2 className="text-[19px] font-semibold tracking-[-0.015em]">Photos</h2>
        <p className="-mt-3 text-[14px] text-ink-2">Bright, clear photos of the whole vehicle get the most calls. The first photo is the cover.</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {f.image_urls.map((url, i) => (
            <div key={url} className="group relative aspect-[4/3] overflow-hidden rounded-2xl bg-sunken">
              <Image src={url} alt={`Photo ${i + 1}`} fill sizes="200px" className="object-cover" />
              {i === 0 && <span className="glass absolute top-2 left-2 rounded-full px-2 py-0.5 text-[11px] font-semibold">Cover</span>}
              <div className="absolute inset-x-2 bottom-2 flex justify-between gap-1">
                <span className="flex gap-1">
                  <button type="button" aria-label="Move left" onClick={() => move(i, -1)} className="glass flex size-8 items-center justify-center rounded-full"><Icon name="chevronLeft" size={14} stroke={2.4} /></button>
                  <button type="button" aria-label="Move right" onClick={() => move(i, 1)} className="glass flex size-8 items-center justify-center rounded-full"><Icon name="chevronRight" size={14} stroke={2.4} /></button>
                </span>
                <button type="button" aria-label="Remove photo" onClick={() => set("image_urls", f.image_urls.filter((u) => u !== url))} className="glass flex size-8 items-center justify-center rounded-full text-accent-ink"><Icon name="close" size={14} stroke={2.4} /></button>
              </div>
            </div>
          ))}
          {Array.from({ length: uploading }).map((_, i) => (
            <div key={`u${i}`} className="flex aspect-[4/3] items-center justify-center rounded-2xl bg-sunken text-ink-2"><Spinner /></div>
          ))}
          {f.image_urls.length + uploading < MAX_PHOTOS && (
            <button type="button" onClick={() => fileInput.current?.click()} className="flex aspect-[4/3] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-line-strong text-ink-2 transition hover:border-accent hover:text-accent-ink">
              <Icon name="plus" size={24} stroke={2} />
              <span className="text-[13px] font-medium">Add photos</span>
            </button>
          )}
        </div>
        <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => addPhotos(e.target.files)} />
        {errors.image_urls && <p role="alert" className="text-[13px] font-medium text-accent-ink">{errors.image_urls}</p>}
      </section>

      <section className="card grid gap-5 p-5 sm:grid-cols-2 sm:p-7">
        <h2 className="text-[19px] font-semibold tracking-[-0.015em] sm:col-span-2">The vehicle</h2>
        <Field label="Type" error={errors.type}>
          <select {...input("type")} className="field cursor-pointer">
            {VEHICLE_TYPES.map((t) => <option key={t} value={t}>{TYPE_LABEL[t]}</option>)}
          </select>
        </Field>
        <Field label="District" error={errors.district}>
          <select {...input("district")} className="field cursor-pointer">
            <option value="">Choose district</option>
            {DISTRICTS.map((d) => <option key={d.slug} value={d.name}>{d.name}</option>)}
          </select>
        </Field>
        <Field label="Make" error={errors.make}><input {...input("make")} placeholder="Toyota" maxLength={40} className="field" /></Field>
        <Field label="Model" error={errors.model}><input {...input("model")} placeholder="Premio" maxLength={40} className="field" /></Field>
        <Field label="Year" error={errors.year}><input {...input("year")} inputMode="numeric" placeholder="2018" maxLength={4} className="field" /></Field>
        <Field label="Seats" error={errors.seat_count}><input {...input("seat_count")} inputMode="numeric" maxLength={2} className="field" /></Field>
        <Field label="Fuel" error={errors.fuel_type}>
          <select {...input("fuel_type")} className="field cursor-pointer">
            {FUEL_TYPES.map((t) => <option key={t}>{t}</option>)}
          </select>
        </Field>
        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] font-medium text-ink-2">Driver</span>
          <Segmented
            label="Driver"
            value={f.with_driver ? "yes" : "no"}
            onChange={(v) => set("with_driver", v === "yes")}
            options={[{ value: "no", label: "Self-drive" }, { value: "yes", label: "With driver" }]}
          />
        </div>
      </section>

      <section className="card grid gap-5 p-5 sm:grid-cols-3 sm:p-7">
        <h2 className="text-[19px] font-semibold tracking-[-0.015em] sm:col-span-3">Rates (LKR)</h2>
        <Field label="Per day" error={errors.daily_rate}><input {...input("daily_rate")} inputMode="numeric" placeholder="8500" className="field" /></Field>
        <Field label="Per week (optional)" error={errors.weekly_rate}><input {...input("weekly_rate")} inputMode="numeric" className="field" /></Field>
        <Field label="Per month (optional)" error={errors.monthly_rate}><input {...input("monthly_rate")} inputMode="numeric" className="field" /></Field>
      </section>

      <section className="card flex flex-col gap-5 p-5 sm:p-7">
        <h2 className="text-[19px] font-semibold tracking-[-0.015em]">Details</h2>
        <Field label="Description" error={errors.description} hint="Mileage limits, extra-km rate, deposit, what’s included.">
          <textarea {...input("description")} rows={5} maxLength={2000} className="field h-auto py-3 leading-relaxed" />
        </Field>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() =>
              navigator.geolocation?.getCurrentPosition(
                (p) => setF((s) => ({ ...s, latitude: +p.coords.latitude.toFixed(4), longitude: +p.coords.longitude.toFixed(4) })),
                () => setError("Couldn’t get your location — that’s fine, it’s optional."),
              )
            }
            className="btn btn-quiet btn-sm"
          >
            <Icon name="pin" size={16} stroke={2} /> {f.latitude ? "Location added" : "Add approximate location"}
          </button>
          {f.latitude && (
            <button type="button" onClick={() => setF((s) => ({ ...s, latitude: null, longitude: null }))} className="text-[13px] text-ink-2 underline">Remove</button>
          )}
          <span className="text-[12px] text-ink-2">Shown as an area on a map, rounded to about 100 m.</span>
        </div>
      </section>

      <div className="glass sticky bottom-20 z-30 -mx-5 flex items-center justify-end gap-3 border-t border-line px-5 py-3 sm:bottom-0 sm:mx-0 sm:rounded-2xl sm:border">
        <button type="button" onClick={() => router.back()} className="btn btn-quiet">Cancel</button>
        <button type="submit" disabled={saving || uploading > 0} className="btn btn-primary">
          {saving && <Spinner />} {id ? "Save changes" : "Publish listing"}
        </button>
      </div>
    </form>
  );
}
