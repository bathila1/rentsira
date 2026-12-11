import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import Icon, { WhatsAppIcon } from "@/components/site/Icon";
import ContactForm from "@/components/site/ContactForm";
import { BUSINESS } from "@/components/site/LegalShell";
import { settingsData } from "@/settings";

export const metadata: Metadata = {
  title: "Contact renta.lk — WhatsApp, call or email",
  description: "Questions about your ad, advertising on renta.lk or a problem with the site? WhatsApp, call or email the renta.lk team. We reply within 24 hours.",
  alternates: { canonical: "/contact" },
};

const WAYS = [
  {
    title: "WhatsApp",
    value: "Chat with us",
    sub: "Fastest reply",
    href: `https://wa.me/${settingsData.SupportWhatsappNumber.replace(/\D/g, "")}`,
    icon: <WhatsAppIcon size={22} />,
    tone: "bg-[#e9f8ef] text-[#1faa53]",
  },
  {
    title: "Call",
    value: settingsData.phone1,
    sub: "Mon–Fri, 9am–6pm",
    href: `tel:+${settingsData.phone2}`,
    icon: <Icon name="phone" size={22} stroke={2} />,
    tone: "bg-accent-soft text-accent",
  },
  {
    title: "Email",
    value: settingsData.supportMail,
    sub: "Reply within 24 hours",
    href: `mailto:${settingsData.supportMail}`,
    icon: <Icon name="mail" size={22} stroke={2} />,
    tone: "bg-sunken text-ink",
  },
];

export default function ContactPage() {
  return (
    <section className="wrap pt-8 pb-16 sm:pt-12">
      <div className="mx-auto flex max-w-2xl flex-col gap-8">
        <div className="flex flex-col gap-2">
          <p className="eyebrow">Contact</p>
          <h1 className="title-1">How can we help?</h1>
          <p className="lede">Questions about your ad, advertising, or a problem with the site — we reply within 24 hours.</p>
        </div>

        {/* Most callers want an owner, not us: send them to the ads first. */}
        <div className="flex flex-col gap-3 rounded-[22px] bg-accent-soft p-4 sm:flex-row sm:items-center sm:p-5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface text-accent">
            <Icon name="info" size={20} stroke={2} />
          </span>
          <p className="flex-1 text-[15px] leading-snug text-ink">
            <strong className="font-semibold">Want to rent something?</strong> Call or WhatsApp the owner straight from their ad —
            renta.lk doesn’t rent anything itself.
          </p>
          <Link href="/search" className="btn btn-primary btn-sm shrink-0">
            <Icon name="search" size={16} stroke={2.2} /> Find a rental
          </Link>
        </div>

        <ul className="grid gap-3 sm:grid-cols-3">
          {WAYS.map((w) => (
            <li key={w.title}>
              <a
                href={w.href}
                target={w.href.startsWith("http") ? "_blank" : undefined}
                rel={w.href.startsWith("http") ? "noopener noreferrer" : undefined}
                className="card flex h-full items-center gap-3 p-4 transition hover:-translate-y-0.5 sm:flex-col sm:items-start sm:gap-2"
              >
                <span className={`flex size-11 shrink-0 items-center justify-center rounded-full ${w.tone}`}>{w.icon}</span>
                <span className="flex min-w-0 flex-col">
                  <span className="text-[16px] font-semibold">{w.title}</span>
                  <span className="truncate text-[14px] text-ink">{w.value}</span>
                  <span className="text-[12.5px] text-ink-2">{w.sub}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>

        <div className="flex flex-col gap-3">
          <h2 className="title-2">Send a message</h2>
          <Suspense>
            <ContactForm />
          </Suspense>
        </div>

        {(BUSINESS.legalName || BUSINESS.address) && (
          <div className="card flex flex-col gap-1 p-5 text-[14px] text-ink-2">
            <p className="text-[12px] font-semibold tracking-[0.08em] uppercase">Business details</p>
            <p className="text-[16px] font-semibold text-ink">{BUSINESS.legalName ?? BUSINESS.tradingName}</p>
            {BUSINESS.legalName && <p>Trading as {BUSINESS.tradingName}</p>}
            {BUSINESS.registrationNo && <p>Business registration no. {BUSINESS.registrationNo}</p>}
            {BUSINESS.address && <p>{BUSINESS.address}</p>}
          </div>
        )}
      </div>
    </section>
  );
}
