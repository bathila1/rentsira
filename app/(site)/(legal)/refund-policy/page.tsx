import type { Metadata } from "next";
import LegalShell, { ContactBlock } from "@/components/site/LegalShell";

export const metadata: Metadata = {
  title: "Refund & Return Policy — renta.lk",
  description: "When and how renta.lk refunds payments for bumps, featured listings, subscriptions and banner ads.",
  alternates: { canonical: "/refund-policy" },
};

export default function RefundPolicyPage() {
  return (
    <LegalShell
      title="Refund & Return Policy"
      intro="renta.lk sells digital services to owners and advertisers: listing bumps, featured placements, subscription plans and banner ads. This policy explains when those payments are refunded."
    >
      <h2>1. What this policy covers</h2>
      <p>
        This policy covers payments made to renta.lk through PayHere. renta.lk
        does not take payment for rentals: renters pay owners directly, so
        deposits, rental fees and cancellations between a renter and an owner
        are agreed between them and are not refundable by renta.lk.
      </p>

      <h2>2. When you get a full refund</h2>
      <ul>
        <li>You were charged but the service was never activated.</li>
        <li>You were charged more than once for the same purchase.</li>
        <li>A technical fault on our side stopped the service from running for most of the paid period.</li>
        <li>We removed your listing or ad for a reason that was not a breach of our Terms before the service started.</li>
      </ul>

      <h2>3. When refunds are not given</h2>
      <ul>
        <li>Once a bump, featured placement, plan or banner campaign has started, the time already used is not refunded.</li>
        <li>Services stopped because a listing or ad broke our Terms & Conditions.</li>
        <li>A change of mind after the service has started.</li>
      </ul>
      <p>
        If you cancel a subscription plan or banner campaign before it starts,
        you get a full refund. Plans do not renew automatically, so nothing is
        charged after your paid period ends.
      </p>

      <h2>4. How to ask for a refund</h2>
      <p>
        Email us within 7 days of the payment with your order number (from your
        receipt) and the reason. We reply within 3 business days.
      </p>

      <h2>5. How refunds are paid</h2>
      <p>
        Approved refunds go back to the card or account you paid with, through
        PayHere. They usually reach you within 5–10 business days, depending on
        your bank. We do not refund in cash.
      </p>

      <h2>6. Returns</h2>
      <p>
        renta.lk sells digital services only, so there are no physical goods to
        return.
      </p>

      <h2>7. Contact</h2>
      <ContactBlock />
    </LegalShell>
  );
}
