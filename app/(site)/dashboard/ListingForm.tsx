"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import Icon from "@/components/site/Icon";
import FormSteps from "@/components/site/FormSteps";
import LocationPicker from "@/components/site/LocationPicker";
import { Alert, Field, Segmented, Spinner, compressImage, revealFirstError, scrollToTop } from "@/components/site/forms";
import { DISTRICTS } from "@/lib/catalog";
import { FUEL_TYPES, VEHICLE_TYPES, listingSchema, fieldErrors, type ListingInput } from "@/lib/validation";
import { saveListing, updateProfile, uploadPhoto } from "./actions";
import { saveAssistedListing } from "@/app/(console)/admin/actions";
import { WEDDING } from "@/components/site/wedding/font";
import { RingsMark } from "@/components/site/wedding/Art";
import { useSafeBack } from "@/components/site/history";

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

/** Fields each step owns, so validation only nags about the current step. */
const STEP_FIELDS: (keyof FormState)[][] = [
  ["type", "image_urls"],
  ["make", "model", "year", "seat_count", "fuel_type", "with_driver", "daily_rate", "weekly_rate", "monthly_rate"],
  ["district", "description", "latitude", "longitude"],
];

/**
 * Post or edit a vehicle in the same three steps as every other ad:
 * what (type + photos) → details (vehicle + rates) → where (district + contact).
 */
export default function ListingForm({
  id,
  initial,
  profile = { name: "", phone: "" },
  assisted,
}: {
  id: string | null;
  initial?: Partial<FormState>;
  /** The owner's contact — or, in admin mode, the customer's. */
  profile?: { name: string; phone: string };
  /** Admin posting for a customer: the customer confirms by a texted link. */
  assisted?: { businesses: { id: string; name: string }[]; businessId?: string | null };
}) {
  const router = useRouter();
  const back = useSafeBack(assisted ? "/admin/listings" : "/dashboard/listings");
  const [step, setStep] = useState(0);
  const [f, setF] = useState<FormState>({
    type: "Car", make: "", model: "", year: "", fuel_type: "Petrol", seat_count: "5",
    with_driver: false, district: "", daily_rate: "", weekly_rate: "", monthly_rate: "",
    description: "", latitude: null, longitude: null, image_urls: [], ...initial,
  });
  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone);
  const [businessId, setBusinessId] = useState(assisted?.businessId ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(0);
  const [saving, start] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  // Wedding cars get the gold Wedding Collection look while you post them.
  const wedding = f.type === "Wedding Hire";
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setF((p) => ({ ...p, [k]: v }));
  const input = (k: keyof FormState) => ({
    value: String(f[k] ?? ""),
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => set(k, e.target.value as never),
  });

  async function addPhotos(files: FileList | null) {
    if (!files) return;
    const picked = Array.from(files).slice(0, MAX_PHOTOS - f.image_urls.length);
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

  const payload = () => ({ ...f }) as unknown as ListingInput;

  function goTo(s: number) {
    setStep(s);
    scrollToTop();
  }

  function next() {
    const check = listingSchema.safeParse(payload());
    const all = check.success ? {} : fieldErrors(check.error);
    const mine = Object.fromEntries(Object.entries(all).filter(([k]) => STEP_FIELDS[step].includes(k as keyof FormState)));
    setErrors(mine);
    if (Object.keys(mine).length) {
      setError("Check the highlighted fields.");
      revealFirstError(formRef.current);
      return;
    }
    setError("");
    goTo(step + 1);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (step < 2) return next();
    const check = listingSchema.safeParse(payload());
    if (!check.success) {
      const all = fieldErrors(check.error);
      setErrors(all);
      setError("Check the highlighted fields.");
      const bad = STEP_FIELDS.findIndex((fs) => fs.some((k) => all[k]));
      if (bad >= 0) setStep(bad);
      revealFirstError(formRef.current);
      return;
    }
    setErrors({});
    start(async () => {
      if (assisted) {
        const r = await saveAssistedListing(id, payload(), { name, phone }, businessId || null);
        if (!r.ok) {
          setError(r.error);
          if (r.fields) setErrors(r.fields);
          revealFirstError(formRef.current);
          return;
        }
        router.push(`/admin/listings/${r.id}${r.smsError ? `?sms=${encodeURIComponent(r.smsError)}` : id ? "" : "?sms=sent"}`);
        router.refresh();
        return;
      }
      // Renters need a number to call: save it first if it's new or changed.
      if (!profile.phone || name !== profile.name || phone !== profile.phone) {
        const p = await updateProfile({ full_name: name, phone, phoneWhatsapp: "" });
        if (!p.ok) {
          setError(p.error);
          if (p.fields) setErrors(p.fields);
          revealFirstError(formRef.current);
          return;
        }
      }
      const r = await saveListing(id, payload());
      if (!r.ok) {
        setError(r.error);
        if (r.fields) setErrors(r.fields);
        revealFirstError(formRef.current);
        return;
      }
      router.push(`/dashboard/listings?posted=${r.data?.pending ? "review" : "live"}`);
      router.refresh();
    });
  }

  return (
    <form ref={formRef} onSubmit={submit} className={`flex flex-col gap-6 ${wedding ? WEDDING : ""}`} noValidate>
      <FormSteps
        step={step}
        onGoTo={goTo}
        onBack={() => (step > 0 ? goTo(step - 1) : back())}
        onNext={step < 2 ? () => formRef.current?.requestSubmit() : undefined}
      />
      {wedding && (
        <div className="wed-night wed-sheen flex items-center gap-4 overflow-hidden rounded-[24px] px-5 py-4 [animation:card-in_.35s_ease-out] sm:px-6">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[rgb(214_180_106/0.16)] text-[#e9d39a]">
            <RingsMark size={22} />
          </span>
          <span className="relative z-[2] flex flex-col">
            <span className="font-wed text-[22px] leading-tight text-[#f6efe0]">The Wedding Collection</span>
            <span className="text-[13px] leading-snug text-[#e9e0cc]/70">Your ad gets the gold wedding look, and couples browsing wedding cars find it.</span>
          </span>
        </div>
      )}
      {error && <Alert>{error}</Alert>}

      {/* ─── Step 1: what ─── */}
      {step === 0 && (
        <>
          <section className="card flex flex-col gap-4 p-5 sm:p-7">
            <h2 className="text-[19px] font-semibold tracking-[-0.015em]">What kind of vehicle?</h2>
            <div role="radiogroup" aria-label="Vehicle type" className="flex flex-wrap gap-2">
              {VEHICLE_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  role="radio"
                  aria-checked={f.type === t}
                  onClick={() => setF((p) => ({ ...p, type: t, ...(t === "Wedding Hire" ? { with_driver: true } : {}) }))}
                  className={`chip ${f.type === t ? "chip-active" : ""}`}
                >
                  {TYPE_LABEL[t]}
                </button>
              ))}
            </div>
          </section>

          <section className="card flex flex-col gap-4 p-5 sm:p-7">
            <h2 className="text-[19px] font-semibold tracking-[-0.015em]">Photos</h2>
            <p className="-mt-2 text-[14px] text-ink-2">Bright photos of the whole vehicle get the most calls. The first is the cover.</p>
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
              {f.image_urls.map((url, i) => (
                <div key={url} className="relative aspect-square overflow-hidden rounded-2xl bg-sunken">
                  <Image src={url} alt={`Photo ${i + 1}`} fill sizes="160px" className="object-cover" />
                  {i === 0 && <span className="glass absolute top-1.5 left-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold">Cover</span>}
                  <div className="absolute inset-x-1.5 bottom-1.5 flex justify-between gap-1">
                    <span className="flex gap-1">
                      <button type="button" aria-label="Move left" onClick={() => move(i, -1)} className="glass flex size-7 items-center justify-center rounded-full"><Icon name="chevronLeft" size={13} stroke={2.4} /></button>
                      <button type="button" aria-label="Move right" onClick={() => move(i, 1)} className="glass flex size-7 items-center justify-center rounded-full"><Icon name="chevronRight" size={13} stroke={2.4} /></button>
                    </span>
                    <button type="button" aria-label="Remove photo" onClick={() => set("image_urls", f.image_urls.filter((u) => u !== url))} className="glass flex size-7 items-center justify-center rounded-full text-accent-ink"><Icon name="close" size={13} stroke={2.4} /></button>
                  </div>
                </div>
              ))}
              {Array.from({ length: uploading }).map((_, i) => (
                <div key={`u${i}`} className="flex aspect-square items-center justify-center rounded-2xl bg-sunken text-ink-2"><Spinner /></div>
              ))}
              {f.image_urls.length + uploading < MAX_PHOTOS && (
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  className="flex aspect-square flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-line-strong text-ink-2 transition hover:border-accent hover:text-accent-ink"
                >
                  <Icon name="camera" size={24} stroke={1.8} />
                  <span className="text-[12px] font-medium">Add photos</span>
                </button>
              )}
            </div>
            <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => addPhotos(e.target.files)} />
            {errors.image_urls && <p role="alert" data-field-error className="text-[13px] font-medium text-accent-ink">{errors.image_urls}</p>}
          </section>
        </>
      )}

      {/* ─── Step 2: details ─── */}
      {step === 1 && (
        <section className="card grid grid-cols-2 gap-x-3 gap-y-5 p-5 sm:gap-x-5 sm:p-7">
          <h2 className="col-span-2 text-[19px] font-semibold tracking-[-0.015em]">About the {TYPE_LABEL[f.type].toLowerCase()}</h2>
          <Field label="Make" error={errors.make}><input {...input("make")} placeholder="Toyota" maxLength={40} className="field" /></Field>
          <Field label="Model" error={errors.model}><input {...input("model")} placeholder="Premio" maxLength={40} className="field" /></Field>
          <Field label="Year" error={errors.year}><input {...input("year")} inputMode="numeric" placeholder="2018" maxLength={4} className="field" /></Field>
          <Field label="Seats" error={errors.seat_count}><input {...input("seat_count")} inputMode="numeric" maxLength={2} className="field" /></Field>
          <div className="col-span-2 flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-ink-2">Fuel</span>
            <Segmented
              label="Fuel"
              value={f.fuel_type}
              onChange={(v) => set("fuel_type", v)}
              options={FUEL_TYPES.map((t) => ({ value: t, label: t }))}
            />
          </div>
          <div className="col-span-2 flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-ink-2">Driver</span>
            <Segmented
              label="Driver"
              value={f.with_driver ? "yes" : "no"}
              onChange={(v) => set("with_driver", v === "yes")}
              options={[{ value: "no", label: "Self-drive" }, { value: "yes", label: "With driver" }]}
            />
          </div>
          <Field label={wedding ? "Wedding package (Rs)" : "Per day (Rs)"} error={errors.daily_rate}><input {...input("daily_rate")} inputMode="numeric" placeholder={wedding ? "25000" : "8500"} className="field" /></Field>
          {!wedding && (
            <>
              <Field label="Per week · optional" error={errors.weekly_rate}><input {...input("weekly_rate")} inputMode="numeric" className="field" /></Field>
              <Field label="Per month · optional" error={errors.monthly_rate}><input {...input("monthly_rate")} inputMode="numeric" className="field" /></Field>
            </>
          )}
        </section>
      )}

      {/* ─── Step 3: where + contact ─── */}
      {step === 2 && (
        <section className="card grid gap-5 p-5 sm:grid-cols-2 sm:p-7">
          <h2 className="text-[19px] font-semibold tracking-[-0.015em] sm:col-span-2">{assisted ? "Where, and the customer" : "Where, and how renters reach you"}</h2>
          <Field label="District" error={errors.district}>
            <select {...input("district")} className="field cursor-pointer">
              <option value="">Choose district</option>
              {DISTRICTS.map((d) => <option key={d.slug} value={d.name}>{d.name}</option>)}
            </select>
          </Field>
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <span className="text-[13px] font-medium text-ink-2">Exact location (optional)</span>
            <LocationPicker
              value={f.latitude != null && f.longitude != null ? { lat: f.latitude, lng: f.longitude } : null}
              onChange={(v) => setF((s) => ({ ...s, latitude: v?.lat ?? null, longitude: v?.lng ?? null }))}
              center={DISTRICTS.find((d) => d.name === f.district) ?? null}
            />
          </div>
          <Field label={assisted ? "Customer’s name" : "Your name"} error={errors.full_name}>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className="field" autoComplete="name" />
          </Field>
          <Field label={assisted ? "Customer’s mobile" : "Mobile number"} error={errors.phone} hint={assisted ? "Shown on the ad. We text them a link to check and publish it." : "Shown on your ad for calls and WhatsApp."}>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="077 123 4567" className="field" autoComplete="tel" />
          </Field>
          {assisted && (
            <Field label="Business page (optional)" hint="Show this ad on a business’s page too." className="sm:col-span-2">
              <select value={businessId} onChange={(e) => setBusinessId(e.target.value)} className="field cursor-pointer">
                <option value="">None</option>
                {assisted.businesses.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </Field>
          )}
          <Field label="Description (optional)" error={errors.description} className="sm:col-span-2" hint={wedding ? "Decorations, chauffeur, hours included, extra-hour rate and advance." : "Mileage limit, extra-km rate, deposit, what’s included."}>
            <textarea {...input("description")} rows={4} maxLength={2000} className="field h-auto py-3 leading-relaxed" />
          </Field>
        </section>
      )}

      <div className="sticky bottom-0 z-30 -mx-5 flex items-center justify-between gap-3 border-t border-line-strong bg-surface px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-6px_24px_rgba(0,0,0,0.08)] sm:bottom-4 sm:mx-0 sm:rounded-2xl sm:border sm:pb-3">
        {step > 0 ? (
          <button type="button" onClick={() => goTo(step - 1)} className="btn btn-quiet">
            <Icon name="chevronLeft" size={16} stroke={2.4} /> Back
          </button>
        ) : (
          <button type="button" onClick={back} className="btn btn-quiet">Cancel</button>
        )}
        <button type="submit" disabled={saving || uploading > 0} className="btn btn-primary flex-1 sm:flex-none">
          {saving && <Spinner />}
          {step < 2 ? "Next" : id ? "Save changes" : assisted ? "Send to customer" : "Post my ad"}
          {step < 2 && <Icon name="chevronRight" size={16} stroke={2.4} />}
        </button>
      </div>
    </form>
  );
}
