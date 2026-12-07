"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import Icon from "@/components/site/Icon";
import { Alert, Field, Segmented, Spinner, compressImage, revealFirstError, scrollToTop } from "@/components/site/forms";
import FormSteps from "@/components/site/FormSteps";
import LocationPicker from "@/components/site/LocationPicker";
import { DISTRICTS, ITEM_CATEGORIES, SECTIONS } from "@/lib/catalog";
import { fieldErrors, itemBase, itemRuleErrors, itemSchema, stepFieldErrors, type ItemInput } from "@/lib/validation";
import { updateProfile, uploadPhoto } from "../actions";
import { saveItem } from "./actions";
import { useSafeBack } from "@/components/site/history";

const MAX_PHOTOS = 10;
const ITEM_SECTIONS = SECTIONS.filter((s) => s.slug !== "vehicles");

export type ItemFormState = {
  section: string;
  type_slug: string;
  new_type: string;
  title: string;
  description: string;
  district: string;
  town: string;
  price_daily: string;
  price_weekly: string;
  price_event: string;
  quantity: string;
  delivery: boolean;
  image_urls: string[];
  latitude: number | null;
  longitude: number | null;
};

type TypeOption = { slug: string; noun: string; plural: string; section: string };

/** Which fields each step owns, for per-step validation. */
const STEP_FIELDS: (keyof ItemFormState)[][] = [
  ["section", "type_slug", "new_type", "image_urls"],
  ["title", "description", "price_daily", "price_weekly", "price_event", "quantity"],
  ["district", "town", "latitude", "longitude"],
];

/**
 * Post an item ad in three short steps — what, details, where. Built for
 * phones: one screen per step, big targets, nothing optional up front.
 */
export default function ItemForm({
  id,
  initial,
  approvedTypes,
  profile,
  other = false,
}: {
  id: string | null;
  initial?: Partial<ItemFormState>;
  approvedTypes: TypeOption[];
  profile: { name: string; phone: string };
  /** "Something else" from the picker: name the item first, then the closest category. */
  other?: boolean;
}) {
  const router = useRouter();
  const back = useSafeBack("/dashboard/listings");
  const [step, setStep] = useState(0);
  const [f, setF] = useState<ItemFormState>({
    section: "", type_slug: "", new_type: "", title: "", description: "", district: "", town: "",
    price_daily: "", price_weekly: "", price_event: "", quantity: "1", delivery: false, image_urls: [],
    latitude: null, longitude: null,
    ...initial,
  });
  const [addingType, setAddingType] = useState(other || !!initial?.new_type);
  const [pickSection, setPickSection] = useState(false);
  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(0);
  const [saving, start] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const set = <K extends keyof ItemFormState>(k: K, v: ItemFormState[K]) => setF((p) => ({ ...p, [k]: v }));
  const input = (k: keyof ItemFormState) => ({
    value: String(f[k] ?? ""),
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => set(k, e.target.value as never),
  });

  const types: TypeOption[] = [
    ...ITEM_CATEGORIES.map((c) => ({ slug: c.slug, noun: c.noun, plural: c.plural, section: c.section })),
    ...approvedTypes,
  ].filter((t) => t.section === f.section);
  const type = types.find((t) => t.slug === f.type_slug);
  const chosen = ITEM_SECTIONS.find((s) => s.slug === f.section);
  const thing = (type?.noun ?? f.new_type ?? "item").toLowerCase() || "item";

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

  function payload(): ItemInput {
    return { ...f, type_slug: addingType ? "" : f.type_slug, new_type: addingType ? f.new_type : "" } as unknown as ItemInput;
  }

  /**
   * Everything this step needs — including rules across fields (a type or a
   * new name; a day or event price) — so Next only moves on when the step is
   * complete and the final submit never sends people back.
   */
  function stepErrors(s: number) {
    return stepFieldErrors(itemBase, itemRuleErrors, payload() as unknown as Record<string, unknown>, STEP_FIELDS[s]);
  }

  function next() {
    const errs = stepErrors(step);
    setErrors(errs);
    if (Object.keys(errs).length) {
      setError("");
      revealFirstError(formRef.current);
      return;
    }
    setError("");
    goTo(step + 1);
  }

  function goTo(s: number) {
    setStep(s);
    scrollToTop();
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (step < 2) return next();
    const check = itemSchema.safeParse(payload());
    if (!check.success) {
      const all = fieldErrors(check.error);
      setErrors(all);
      setError("");
      const bad = STEP_FIELDS.findIndex((fs) => fs.some((k) => all[k]));
      if (bad >= 0) setStep(bad);
      revealFirstError(formRef.current);
      return;
    }
    setErrors({});
    start(async () => {
      // Renters need a number to call. Save it first if the profile lacks one.
      if (!profile.phone || name !== profile.name || phone !== profile.phone) {
        const p = await updateProfile({ full_name: name, phone, phoneWhatsapp: "" });
        if (!p.ok) {
          if (p.fields && Object.keys(p.fields).length) setErrors(p.fields);
          else setError(p.error);
          revealFirstError(formRef.current);
          return;
        }
      }
      const r = await saveItem(id, payload());
      if (!r.ok) {
        if (r.fields && Object.keys(r.fields).length) setErrors(r.fields);
        else setError(r.error);
        revealFirstError(formRef.current);
        return;
      }
      router.push(`/dashboard/listings?posted=${r.data?.pending ? "review" : "live"}`);
      router.refresh();
    });
  }

  return (
    <form ref={formRef} onSubmit={submit} className="flex flex-col gap-6" noValidate>

      <FormSteps
        step={step}
        onGoTo={goTo}
        onBack={() => (step > 0 ? goTo(step - 1) : back())}
        onNext={step < 2 ? () => formRef.current?.requestSubmit() : undefined}
      />

      {error && <Alert>{error}</Alert>}

      {/* ─── Step 1: what ─── */}
      {step === 0 && (
        <>
          <section className="card flex flex-col gap-4 p-5 sm:p-7">
            <h2 className="text-[19px] font-semibold tracking-[-0.015em]">{other ? "Tell us what it is" : "What are you renting out?"}</h2>
            {other && addingType && (
              <Field label="What is it called?" error={errors.new_type || errors.type_slug} hint="We add new items after a quick check — usually within a day.">
                <input {...input("new_type")} autoFocus maxLength={40} placeholder="e.g. Inflatable bouncer" className="field" />
              </Field>
            )}
            {other && (!chosen || pickSection) && (
              <span className="-mb-2 text-[13px] font-medium text-ink-2">Which category is closest?</span>
            )}
            {chosen && !pickSection ? (
              <div className="flex items-center gap-3 rounded-2xl bg-sunken p-3">
                <span
                  className="flex size-10 shrink-0 items-center justify-center rounded-xl"
                  style={{ background: `rgb(${chosen.tint} / 0.14)`, color: `color-mix(in srgb, rgb(${chosen.tint}) 78%, var(--ink))` }}
                >
                  <Icon name={chosen.icon} size={21} stroke={1.9} />
                </span>
                <span className="flex-1 text-[15px] font-semibold">{chosen.name}</span>
                <button type="button" onClick={() => setPickSection(true)} className="text-[14px] font-semibold text-accent-ink hover:underline">
                  Change
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {!other && (
                  <Link href="/dashboard/listings/new" className="flex items-center gap-2.5 rounded-2xl bg-sunken p-3 text-[14px] font-semibold transition hover:ring-1 hover:ring-line-strong">
                    <Icon name="car" size={20} className="text-accent" /> Vehicle
                  </Link>
                )}
                {ITEM_SECTIONS.map((s) => (
                  <button
                    key={s.slug}
                    type="button"
                    aria-pressed={f.section === s.slug}
                    onClick={() => {
                      setF((p) => ({ ...p, section: s.slug, type_slug: p.section === s.slug ? p.type_slug : "" }));
                      setPickSection(false);
                    }}
                    className={`flex items-center gap-2.5 rounded-2xl p-2.5 text-left text-[14px] leading-tight font-semibold transition ${
                      f.section === s.slug ? "bg-accent-soft ring-2 ring-accent" : "bg-sunken hover:ring-1 hover:ring-line-strong"
                    }`}
                  >
                    <span
                      className="flex size-9 shrink-0 items-center justify-center rounded-full"
                      style={{ background: `rgb(${s.tint} / 0.14)`, color: `color-mix(in srgb, rgb(${s.tint}) 78%, var(--ink))` }}
                    >
                      <Icon name={s.icon} size={19} stroke={1.9} />
                    </span>
                    {s.name}
                  </button>
                ))}
              </div>
            )}
            {errors.section && <p role="alert" data-field-error className="text-[13px] font-medium text-accent-ink">{errors.section}</p>}

            {f.section && (
              <div className="flex flex-col gap-3 border-t border-line pt-4">
                <span className="text-[13px] font-medium text-ink-2">Which item?</span>
                <div className="flex flex-wrap gap-2">
                  {types.map((t) => (
                    <button
                      key={t.slug}
                      type="button"
                      aria-pressed={!addingType && f.type_slug === t.slug}
                      onClick={() => {
                        setAddingType(false);
                        set("type_slug", t.slug);
                      }}
                      className={`chip ${!addingType && f.type_slug === t.slug ? "chip-active" : ""}`}
                    >
                      {t.noun}
                    </button>
                  ))}
                  <button
                    type="button"
                    aria-pressed={addingType}
                    onClick={() => setAddingType(true)}
                    className={`chip ${addingType ? "chip-active" : "border-dashed"}`}
                  >
                    <Icon name="plus" size={14} stroke={2.4} /> Something else
                  </button>
                </div>
                {addingType && !other && (
                  <Field label="What is it called?" error={errors.new_type} hint="We’ll add it as a new category after a quick check — usually within a day.">
                    <input {...input("new_type")} autoFocus maxLength={40} placeholder="e.g. Inflatable bouncer" className="field" />
                  </Field>
                )}
                {errors.type_slug && <p role="alert" data-field-error className="text-[13px] font-medium text-accent-ink">{errors.type_slug}</p>}
              </div>
            )}
          </section>

          <section className="card flex flex-col gap-4 p-5 sm:p-7">
            <h2 className="text-[19px] font-semibold tracking-[-0.015em]">Photos</h2>
            <p className="-mt-2 text-[14px] text-ink-2">Clear, bright photos get the most calls. The first one is the cover.</p>
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
              {f.image_urls.map((url, i) => (
                <div key={url} className="relative aspect-square overflow-hidden rounded-2xl bg-sunken">
                  <Image src={url} alt={`Photo ${i + 1}`} fill sizes="160px" className="object-cover" />
                  {i === 0 && <span className="glass absolute top-1.5 left-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold">Cover</span>}
                  <button
                    type="button"
                    aria-label="Remove photo"
                    onClick={() => set("image_urls", f.image_urls.filter((u) => u !== url))}
                    className="glass absolute right-1.5 bottom-1.5 flex size-8 items-center justify-center rounded-full text-accent-ink"
                  >
                    <Icon name="close" size={14} stroke={2.4} />
                  </button>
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
          <h2 className="col-span-2 text-[19px] font-semibold tracking-[-0.015em]">About your {thing}</h2>
          <Field label="Ad title" error={errors.title} className="col-span-2" hint="Say what it is and the size or brand.">
            <input {...input("title")} maxLength={80} placeholder={`e.g. ${type?.noun ?? "Item"} — ${examplesFor(f.section)}`} className="field" />
          </Field>
          <Field label="Per day (Rs)" error={errors.price_daily}>
            <input {...input("price_daily")} inputMode="numeric" placeholder="2500" className="field" />
          </Field>
          <Field label="Per event · optional" error={errors.price_event}>
            <input {...input("price_event")} inputMode="numeric" className="field" />
          </Field>
          <Field label="Per week · optional" error={errors.price_weekly}>
            <input {...input("price_weekly")} inputMode="numeric" className="field" />
          </Field>
          <Field label="How many you have" error={errors.quantity}>
            <input {...input("quantity")} inputMode="numeric" maxLength={3} className="field" />
          </Field>
          <div className="col-span-2 flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-ink-2">Delivery</span>
            <Segmented
              label="Delivery"
              value={f.delivery ? "yes" : "no"}
              onChange={(v) => set("delivery", v === "yes")}
              options={[{ value: "no", label: "Renter picks up" }, { value: "yes", label: "I can deliver" }]}
            />
          </div>
          <Field label="Description (optional)" error={errors.description} className="col-span-2" hint="Condition, what’s included, deposit, delivery charge.">
            <textarea {...input("description")} rows={4} maxLength={1500} className="field h-auto py-3 leading-relaxed" />
          </Field>
        </section>
      )}

      {/* ─── Step 3: where + contact ─── */}
      {step === 2 && (
        <section className="card grid gap-5 p-5 sm:grid-cols-2 sm:p-7">
          <h2 className="text-[19px] font-semibold tracking-[-0.015em] sm:col-span-2">Where, and how renters reach you</h2>
          <Field label="District" error={errors.district}>
            <select {...input("district")} className="field cursor-pointer">
              <option value="">Choose district</option>
              {DISTRICTS.map((d) => <option key={d.slug} value={d.name}>{d.name}</option>)}
            </select>
          </Field>
          <Field label="Town (optional)" error={errors.town}>
            <input {...input("town")} maxLength={40} placeholder="e.g. Nugegoda" className="field" />
          </Field>
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <span className="text-[13px] font-medium text-ink-2">Exact location (optional)</span>
            <LocationPicker
              value={f.latitude != null && f.longitude != null ? { lat: f.latitude, lng: f.longitude } : null}
              onChange={(v) => setF((s) => ({ ...s, latitude: v?.lat ?? null, longitude: v?.lng ?? null }))}
              center={DISTRICTS.find((d) => d.name === f.district) ?? null}
            />
          </div>
          <Field label="Your name" error={errors.full_name}>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className="field" autoComplete="name" />
          </Field>
          <Field label="Mobile number" error={errors.phone} hint="Shown on your ad so renters can call or WhatsApp you.">
            <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="077 123 4567" className="field" autoComplete="tel" />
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
          {step < 2 ? "Next" : id ? "Save changes" : "Post my ad"}
          {step < 2 && <Icon name="chevronRight" size={16} stroke={2.4} />}
        </button>
      </div>
    </form>
  );
}

function examplesFor(section: string) {
  return (
    {
      "camping-gear": "4 person, waterproof",
      "bbq-party": "large charcoal grill",
      "sound-lighting": "PartyBox 310",
      "event-items": "20 x 20 ft",
      "cameras-drones": "Sony A7 III with lens",
      "tools-machinery": "5 kVA petrol",
      electronics: "Full HD, 4000 lumens",
      "sports-outdoor": "21-speed mountain bike",
      "unique-rentals": "iron, 8 x 6 ft, with roof",
    }[section] ?? "size or brand"
  );
}
