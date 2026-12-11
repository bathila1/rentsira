"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import Icon from "./Icon";
import { Alert, Field, Spinner, compressImage, revealFirstError } from "./forms";
import { DISTRICTS } from "@/lib/catalog";
import { businessSchema, businessSlug, fieldErrors, type BusinessInput } from "@/lib/validation";
import { uploadPhoto } from "@/app/(site)/dashboard/actions";
import { saveMyBusiness } from "@/app/(site)/dashboard/business/actions";
import { adminSaveBusiness } from "@/app/(console)/admin/actions";
import { useSafeBack } from "./history";

type State = { [K in keyof BusinessInput]: string };

const EMPTY: State = { name: "", slug: "", tagline: "", about: "", logo_url: "", cover_url: "", phone: "", whatsapp: "", district: "", address: "" };

/**
 * Build or edit a business page: cover, logo, name, the web address, what
 * they do, and how renters reach them. Owners save their own page; admins
 * (`admin`) save any page, or make one for a customer.
 */
export default function BusinessForm({ initial, admin }: { initial?: Partial<State>; admin?: { id: string | null } }) {
  const router = useRouter();
  const back = useSafeBack(admin ? "/admin/businesses" : "/dashboard");
  const [f, setF] = useState<State>({ ...EMPTY, ...initial });
  const [slugTouched, setSlugTouched] = useState(!!initial?.slug);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState<"" | "logo_url" | "cover_url">("");
  const [saving, start] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const logoInput = useRef<HTMLInputElement>(null);
  const coverInput = useRef<HTMLInputElement>(null);

  const set = (k: keyof State, v: string) => setF((p) => ({ ...p, [k]: v }));
  const bind = (k: keyof State) => ({ value: f[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => set(k, e.target.value) });

  async function upload(k: "logo_url" | "cover_url", file: File | undefined) {
    if (!file) return;
    setError("");
    setUploading(k);
    try {
      const blob = await compressImage(file);
      const fd = new FormData();
      fd.append("file", new File([blob], "photo.jpg", { type: "image/jpeg" }));
      const r = await uploadPhoto(fd);
      if (r.ok && r.data) set(k, r.data.url);
      else if (!r.ok) setError(r.error);
    } catch {
      setError("That photo couldn’t be read. Try a different one.");
    } finally {
      setUploading("");
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const check = businessSchema.safeParse(f);
    if (!check.success) {
      setErrors(fieldErrors(check.error));
      setError("");
      revealFirstError(formRef.current);
      return;
    }
    setErrors({});
    start(async () => {
      setError("");
      const r = admin ? await adminSaveBusiness(admin.id, f) : await saveMyBusiness(f);
      if (!r.ok) {
        if (r.fields && Object.keys(r.fields).length) setErrors(r.fields);
        else setError(r.error);
        revealFirstError(formRef.current);
        return;
      }
      router.push(admin ? `/admin/businesses?saved=${r.slug}` : `/dashboard/business?saved=1`);
      router.refresh();
    });
  }

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="flex flex-col gap-5">
      {error && <Alert>{error}</Alert>}

      {/* Cover + logo, laid out like the page itself */}
      <section className="card overflow-hidden">
        <button
          type="button"
          onClick={() => coverInput.current?.click()}
          className="group relative flex aspect-[16/7] w-full items-center justify-center overflow-hidden bg-[linear-gradient(135deg,#1f2937,#0b0f19)] text-white/80"
        >
          {f.cover_url && <Image src={f.cover_url} alt="Cover photo" fill sizes="768px" className="object-cover" />}
          <span className="glass relative z-[1] inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-semibold text-ink">
            {uploading === "cover_url" ? <Spinner /> : <Icon name="camera" size={16} />} {f.cover_url ? "Change cover" : "Add a cover photo"}
          </span>
        </button>
        <div className="flex items-end gap-4 px-5 pb-5">
          <button
            type="button"
            onClick={() => logoInput.current?.click()}
            aria-label={f.logo_url ? "Change logo" : "Add logo"}
            className="relative -mt-10 flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-[26px] bg-surface text-ink-2 shadow-[var(--shadow-float)] ring-4 ring-surface"
          >
            {f.logo_url ? <Image src={f.logo_url} alt="Logo" fill sizes="96px" className="object-cover" /> : uploading === "logo_url" ? <Spinner /> : <Icon name="store" size={30} stroke={1.7} />}
          </button>
          <p className="pb-1 text-[13px] text-ink-2">Logo (square) and a wide cover photo — your best vehicle or shop front.</p>
        </div>
        <input ref={coverInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => upload("cover_url", e.target.files?.[0])} />
        <input ref={logoInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => upload("logo_url", e.target.files?.[0])} />
      </section>

      <section className="card grid grid-cols-[minmax(0,1fr)] gap-5 p-5 sm:grid-cols-2 sm:p-7">
        <Field label="Business name" error={errors.name} className="sm:col-span-2">
          <input
            value={f.name}
            onChange={(e) => {
              const name = e.target.value;
              setF((p) => ({ ...p, name, ...(slugTouched ? {} : { slug: businessSlug(name) }) }));
            }}
            placeholder="Rent a Car (Pvt) Ltd"
            maxLength={80}
            className="field"
          />
        </Field>
        <Field label="Page address" error={errors.slug} className="sm:col-span-2" hint="Letters, numbers and dashes. Share this link anywhere.">
          <div className="flex items-center overflow-hidden rounded-[14px] ring-1 ring-line-strong focus-within:ring-2 focus-within:ring-accent">
            <span className="shrink-0 bg-sunken px-3 py-3 text-[15px] text-ink-2">renta.lk/b/</span>
            <input
              value={f.slug}
              onChange={(e) => {
                setSlugTouched(true);
                set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-").slice(0, 60));
              }}
              className="min-w-0 flex-1 bg-surface px-3 py-3 text-[15px] outline-none"
              autoCapitalize="none"
              spellCheck={false}
            />
          </div>
        </Field>
        <Field label="Tagline (optional)" error={errors.tagline} className="sm:col-span-2">
          <input {...bind("tagline")} placeholder="Cars with or without a driver across Colombo" maxLength={120} className="field" />
        </Field>
        <Field label="About (optional)" error={errors.about} className="sm:col-span-2" hint="Who you are, what you rent, areas you deliver to, how long you’ve been renting.">
          <textarea {...bind("about")} rows={5} maxLength={2000} className="field h-auto py-3 leading-relaxed" />
        </Field>
        <Field label="Phone" error={errors.phone} hint={admin ? "The owner takes over the page when they sign up with this number." : undefined}>
          <input {...bind("phone")} inputMode="tel" placeholder="077 123 4567" className="field" autoComplete="tel" />
        </Field>
        <Field label="WhatsApp (if different)" error={errors.whatsapp}>
          <input {...bind("whatsapp")} inputMode="tel" placeholder="077 123 4567" className="field" />
        </Field>
        <Field label="District" error={errors.district}>
          <select {...bind("district")} className="field cursor-pointer">
            <option value="">Choose district</option>
            {DISTRICTS.map((d) => <option key={d.slug} value={d.name}>{d.name}</option>)}
          </select>
        </Field>
        <Field label="Address (optional)" error={errors.address}>
          <input {...bind("address")} placeholder="No. 12, Galle Road, Colombo 03" maxLength={200} className="field" />
        </Field>
      </section>

      <div className="sticky bottom-0 z-30 -mx-5 flex justify-end gap-3 border-t border-line-strong bg-surface px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-6px_24px_rgba(0,0,0,0.08)] sm:bottom-4 sm:mx-0 sm:rounded-2xl sm:border sm:pb-3">
        <button type="button" onClick={back} className="btn btn-quiet">Cancel</button>
        <button type="submit" disabled={saving || !!uploading} className="btn btn-primary flex-1 sm:flex-none">
          {saving && <Spinner />} {admin ? "Save page" : initial?.slug ? "Save changes" : "Send for approval"}
        </button>
      </div>
    </form>
  );
}
