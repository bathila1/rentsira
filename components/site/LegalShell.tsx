import Link from "next/link";
import { settingsData } from "@/settings";

export const LEGAL_UPDATED = "17 October 2026";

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
      <span className="font-semibold text-ink">renta.lk</span>
      <a href={`mailto:${settingsData.supportMail}`} className="text-accent-ink">{settingsData.supportMail}</a>
      <a href={`tel:${settingsData.SupportWhatsappNumber}`} className="text-ink-2">{settingsData.phone1}</a>
    </div>
  );
}
