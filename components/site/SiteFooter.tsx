import Link from "next/link";
import { Logo } from "./SiteHeader";
import { CATEGORIES, DISTRICTS, POPULAR_DISTRICTS } from "@/lib/catalog";
import { settingsData } from "@/settings";

export default function SiteFooter() {
  const cities = DISTRICTS.filter((d) => POPULAR_DISTRICTS.includes(d.slug));

  return (
    <footer className="mt-24 border-t border-line bg-surface-2 pb-28 md:pb-12">
      <div className="wrap grid gap-10 pt-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-3">
          <Logo />
          <p className="max-w-xs text-[14px] leading-relaxed text-ink-2">
            Sri Lanka’s marketplace for renting vehicles — and soon, anything
            else. Deal directly with the owner. No booking fees.
          </p>
        </div>

        <FooterCol title="Rent">
          {CATEGORIES.map((c) => (
            <FooterLink key={c.slug} href={`/${c.slug}`}>
              {c.noun} for rent
            </FooterLink>
          ))}
        </FooterCol>

        <FooterCol title="Popular cities">
          {cities.map((d) => (
            <FooterLink key={d.slug} href={`/car-rent/${d.slug}`}>
              Rent a car in {d.name}
            </FooterLink>
          ))}
        </FooterCol>

        <FooterCol title="renta.lk">
          <FooterLink href="/get-started">List your vehicle</FooterLink>
          <FooterLink href="/contact">Advertise with us</FooterLink>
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
