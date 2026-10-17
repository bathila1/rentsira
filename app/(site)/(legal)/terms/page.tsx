import type { Metadata } from "next";
import Link from "next/link";
import LegalShell, { ContactBlock } from "@/components/site/LegalShell";

export const metadata: Metadata = {
  title: "Terms & Conditions — renta.lk",
  description: "The terms for using renta.lk, Sri Lanka’s rental marketplace, as a renter, an owner or an advertiser.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <LegalShell
      title="Terms & Conditions"
      intro="These terms apply to everyone who uses renta.lk — people looking to rent, owners who list, and businesses that advertise. By using the site you agree to them."
    >
      <h2>1. What renta.lk is</h2>
      <p>
        renta.lk is an online marketplace where owners list vehicles and other
        items for rent, and renters find and contact them. renta.lk does not
        own, inspect, insure or operate any listed vehicle or item, and is not a
        party to any rental agreement. Each rental is an agreement between the
        renter and the owner.
      </p>

      <h2>2. Accounts</h2>
      <ul>
        <li>You must be at least 18 years old to create an account.</li>
        <li>Give accurate details, including a phone number you control. We may ask you to verify it.</li>
        <li>You are responsible for keeping your login secure and for everything done through your account.</li>
      </ul>

      <h2>3. Renters</h2>
      <ul>
        <li>Using renta.lk to search and contact owners is free.</li>
        <li>You agree the price, dates, deposit and conditions directly with the owner, and pay the owner directly.</li>
        <li>For self-drive rentals you must hold a licence valid in Sri Lanka and show the owner your licence and NIC or passport at pickup.</li>
        <li>Never send money before you have seen the vehicle and the owner’s identity.</li>
      </ul>

      <h2>4. Owners and listings</h2>
      <ul>
        <li>You must own the vehicle or item, or be authorised to rent it out, and it must be legally roadworthy, registered and insured where the law requires.</li>
        <li>Listings must be accurate: real photos of the actual vehicle, the correct price, and honest descriptions.</li>
        <li>Not allowed: stolen or unregistered vehicles, misleading prices, duplicate listings, and anything illegal.</li>
        <li>We may edit, pause or remove any listing, and suspend any account, that breaks these terms.</li>
      </ul>

      <h2>5. Paid services</h2>
      <p>
        renta.lk charges owners and advertisers for optional services: listing
        boosts (“bumps”), featured placements, owner subscription plans and
        banner advertising. Prices are shown in Sri Lankan Rupees (LKR) before
        you pay. Payments are processed by PayHere; renta.lk never sees or
        stores your card details. A paid service starts once the payment is
        confirmed, and runs for the period stated at purchase. Refunds are
        covered by our <Link href="/refund-policy">Refund Policy</Link>.
      </p>

      <h2>6. Your content</h2>
      <p>
        You keep ownership of the photos and text you upload. You give renta.lk
        permission to display, resize and promote them on the site and in
        marketing for renta.lk while your listing is live.
      </p>

      <h2>7. Acceptable use</h2>
      <p>
        Do not scrape the site, send spam, harass other users, attempt to break
        or bypass the site’s security, or use renta.lk for any unlawful purpose.
      </p>

      <h2>8. Liability</h2>
      <p>
        To the extent the law allows, renta.lk is not liable for the condition,
        safety or legality of any listed vehicle or item, or for any loss,
        damage, injury or dispute arising from a rental between users. Our
        total liability to you for any claim related to paid services is
        limited to the amount you paid us for that service.
      </p>

      <h2>9. Changes</h2>
      <p>
        We may update these terms. The date at the top shows the latest
        version. Continuing to use renta.lk after a change means you accept it.
      </p>

      <h2>10. Governing law</h2>
      <p>These terms are governed by the laws of the Democratic Socialist Republic of Sri Lanka.</p>

      <h2>11. Contact</h2>
      <ContactBlock />
    </LegalShell>
  );
}
