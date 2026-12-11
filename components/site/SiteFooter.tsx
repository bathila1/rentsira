import Link from "next/link";
import { Logo } from "./SiteHeader";
import { SECTIONS } from "@/lib/catalog";
import { settingsData } from "@/settings";

/** Hand-picked high-volume searches: the footer is on every page. */
const POPULAR: { href: string; label: string }[] = [
  { href: "/car-rent/colombo", label: "Car rent Colombo" },
  { href: "/car-rent/kandy", label: "Car rent Kandy" },
  { href: "/van-rent/gampaha", label: "Van hire Gampaha" },
  { href: "/wedding-car-rent/colombo", label: "Wedding cars Colombo" },
  { href: "/car-rent/kurunegala", label: "Car rent Kurunegala" },
  { href: "/tent-rent/kandy", label: "Tent rent Kandy" },
  { href: "/bbq-machine-rent/colombo", label: "BBQ machine rent Colombo" },
  { href: "/jbl-speaker-rent/colombo", label: "JBL speaker rent" },
  { href: "/projector-rent/colombo", label: "Projector rent Colombo" },
  { href: "/generator-rent/gampaha", label: "Generator hire" },
];

export default function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line bg-surface-2 pb-28 md:pb-12">
      <div className="wrap grid gap-8 pt-10 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-3">
          <Logo />
          <p className="max-w-xs text-[14px] leading-relaxed text-ink-2">
            Sri Lanka’s marketplace for renting anything — vehicles, camping
            gear, party items and more. Deal directly with the owner. No
            booking fees.
          </p>
          {/* Verified on tourist.com — their official badge, as issued. */}
          <a
            href="https://tourist.com/p/91326?s=website"
            target="_blank"
            rel="noopener"
            className="mt-1 inline-flex w-fit rounded-xl transition hover:opacity-90"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- their hosted SVG badge, shown exactly as issued */}
            <img
              src="https://badge.tourist.com/badge/91326.svg?variant=award&theme=light&msg=discount&lang=en&v=2"
              width={132}
              height={156}
              loading="lazy"
              decoding="async"
              alt="Tourist Friendly – up to 15% off with Tourist Card"
              className="h-auto w-[104px] border-0 sm:w-[112px]"
            />
          </a>
        </div>

        <FooterCol title="Rent">
          {SECTIONS.map((s) => (
            <FooterLink key={s.slug} href={`/${s.slug}`}>
              {s.name}
            </FooterLink>
          ))}
        </FooterCol>

        <FooterCol title="Popular">
          {POPULAR.map((p) => (
            <FooterLink key={p.href} href={p.href}>
              {p.label}
            </FooterLink>
          ))}
        </FooterCol>

        <FooterCol title="renta.lk">
          <FooterLink href="/get-started">Post a free ad</FooterLink>
          <FooterLink href="/dashboard">Your ads</FooterLink>
          <FooterLink href="/contact?topic=advertising">Advertise with us</FooterLink>
          <FooterLink href="/contact">Contact</FooterLink>
          <FooterLink href="/terms">Terms &amp; conditions</FooterLink>
          <FooterLink href="/privacy-policy">Privacy policy</FooterLink>
          <FooterLink href="/refund-policy">Refund policy</FooterLink>
        </FooterCol>
      </div>

      <div className="wrap mt-12 flex flex-col gap-2 border-t border-line pt-6 text-[13px] text-ink-2 sm:flex-row sm:justify-between">
        <span>© {new Date().getFullYear()} renta.lk · Sri Lanka</span>
        <a href={`mailto:${settingsData.supportMail}`} className="hover:text-ink">
          {settingsData.supportMail}
        </a>
      </div>
    </footer>
  );
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2.5">
      <h2 className="text-[13px] font-semibold text-ink">{title}</h2>
      <ul className="flex flex-col gap-2">{children}</ul>
    </div>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="text-[14px] text-ink-2 transition hover:text-ink">
        {children}
      </Link>
    </li>
  );
}
