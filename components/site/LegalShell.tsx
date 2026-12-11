import Link from "next/link";
import { settingsData } from "@/settings";

export const LEGAL_UPDATED = "11 December 2026";

/**
 * Who runs renta.lk — shown on Terms, Privacy and Refund (PayHere's partner
 * banks check for the registered business name, phone, email and postal
 * address). A line is only shown once its value is filled in.
 */
export const BUSINESS = {
  tradingName: "renta.lk",
  /** Registered business name, exactly as on the business registration (or the owner's full name for a sole proprietor). */
  legalName: "Bathi Solutions" as string | null,
  /** Business registration number (Business Names Statute, North Western Province; registered 22 Sep 2026). */
  registrationNo: "42/2724 (North Western Province)" as string | null,
  /** Postal address of the business, as on the registration certificate. */
  address: "19/3, Ilukpitiya Waththa Road, Aswedduma, Kurunegala, Sri Lanka" as string | null,
  email: settingsData.supportMail,
  phone: settingsData.phone1,
  phoneHref: settingsData.SupportWhatsappNumber,
};

/** "renta.lk" or "renta.lk (operated by <legal name>)" — for the opening line of each policy. */
export function operatorName() {
  return BUSINESS.legalName ? `${BUSINESS.tradingName} (operated by ${BUSINESS.legalName})` : BUSINESS.tradingName;
}

/** Shared frame for Terms, Privacy and Refund — the pages PayHere's banks review. */
export default function LegalShell({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  return (
    <article className="wrap max-w-3xl pt-10 sm:pt-16">
      <p className="eyebrow">Legal</p>
      <h1 className="title-1 mt-3">{title}</h1>
      <p className="mt-3 text-[14px] text-ink-2">Last updated {LEGAL_UPDATED}</p>
      <p className="lede mt-6">{intro}</p>
      <div className="prose-legal mt-4">{children}</div>
      <nav aria-label="Other policies" className="mt-14 flex flex-wrap gap-2 border-t border-line pt-6">
        <Link href="/terms" className="chip">Terms &amp; conditions</Link>
        <Link href="/privacy-policy" className="chip">Privacy policy</Link>
        <Link href="/refund-policy" className="chip">Refund policy</Link>
      </nav>
    </article>
  );
}

export function ContactBlock() {
  return (
    <div className="card mt-4 flex flex-col gap-1 p-5 text-[15px]">
      <span className="font-semibold text-ink">{BUSINESS.legalName ?? BUSINESS.tradingName}</span>
      {BUSINESS.legalName && <span className="text-ink-2">Trading as {BUSINESS.tradingName}</span>}
      {BUSINESS.registrationNo && <span className="text-ink-2">Business registration no. {BUSINESS.registrationNo}</span>}
      {BUSINESS.address && <span className="text-ink-2">{BUSINESS.address}</span>}
      <a href={`mailto:${BUSINESS.email}`} className="text-accent-ink">{BUSINESS.email}</a>
      <a href={`tel:${BUSINESS.phoneHref}`} className="text-ink-2">{BUSINESS.phone} (call or WhatsApp)</a>
    </div>
  );
}
