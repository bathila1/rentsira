import type { Metadata } from "next";
import Link from "next/link";
import LegalShell, { ContactBlock } from "@/components/site/LegalShell";

export const metadata: Metadata = {
  title: "Refund & Cancellation Policy — renta.lk",
  description:
    "When and how renta.lk refunds payments for bumps, featured listings and sponsored placements paid through PayHere, how to ask, and how long it takes.",
  alternates: { canonical: "/refund-policy" },
};

export default function RefundPolicyPage() {
  return (
    <LegalShell
      title="Refund & Cancellation Policy"
      intro="renta.lk sells digital services that make ads more visible: Bumps, Featured placements and sponsored banner placements. This policy explains when a payment for them is refunded, how to ask, and how long it takes."
    >
      <h2>1. What this policy covers</h2>
      <p>
        This policy covers payments made to renta.lk through PayHere for our
        paid services, described in section 6 of our{" "}
        <Link href="/terms">Terms &amp; Conditions</Link>.
      </p>
      <p>
        It does not cover rentals. renta.lk does not take payment for rentals:
        renters pay owners directly. Rental fees, deposits and cancellations
        between a renter and an owner are agreed between them, and renta.lk
        cannot refund them.
      </p>

      <h2>2. Returns and exchanges</h2>
      <p>
        Our services are digital and start as soon as your payment is
        confirmed, so there is nothing physical to return or ship. If you
        bought the wrong option or paid for the wrong ad, see section 3.
      </p>

      <h2>3. When you get a full refund</h2>
      <ul>
        <li><strong>Not delivered:</strong> you paid, but the service didn’t start within 24 hours and we couldn’t start it after you told us.</li>
        <li><strong>Charged twice</strong> for the same order, or charged more than the price shown — we refund the duplicate payment or the difference.</li>
        <li><strong>Bought by mistake:</strong> you chose the wrong option or the wrong ad and tell us within 24 hours of paying.</li>
        <li><strong>Removed by us before it started</strong>, for a reason that was not a breach of our Terms.</li>
        <li><strong>Our fault:</strong> a fault on our side stopped the service from working for more than half of the paid period.</li>
      </ul>

      <h2>4. When you get a partial refund or extra time</h2>
      <ul>
        <li>If a fault on our side stopped the service for a shorter time, we add the lost time back to your service. If you prefer, we refund the unused part instead.</li>
        <li>If we stop offering a service while you still have paid time left, we refund the unused part.</li>
      </ul>

      <h2>5. When refunds are not given</h2>
      <ul>
        <li>A change of mind more than 24 hours after paying, once the service has started.</li>
        <li>You paused, edited or deleted the ad, or rented out the vehicle or item, while the service was running.</li>
        <li>The ad didn’t get the views, enquiries or rentals you hoped for. Paid services increase visibility but can’t guarantee results.</li>
        <li>We removed the ad, or suspended the account, because it broke our Terms.</li>
        <li>The payment was reversed or charged back through your bank.</li>
      </ul>

      <h2>6. Cancellations</h2>
      <ul>
        <li><strong>Bumps and Featured placements</strong> are one-off payments. They don’t renew, so there is no subscription to cancel and you are never charged again unless you place a new order.</li>
        <li><strong>Sponsored banner placements:</strong> cancel before the agreed start date for a full refund. After it starts, the unused time is not refunded unless we agreed otherwise in writing.</li>
      </ul>

      <h2>7. How to ask for a refund</h2>
      <p>
        Email or WhatsApp us within 7 days of paying (within 24 hours for a
        purchase made by mistake), with:
      </p>
      <ul>
        <li>your order number — it’s on your PayHere receipt and in your dashboard;</li>
        <li>the email address or mobile number of your renta.lk account;</li>
        <li>what went wrong.</li>
      </ul>
      <p>
        We acknowledge every request within 2 business days and tell you our
        decision within 7 business days. If we refuse a refund, we explain why.
      </p>

      <h2>8. How refunds are paid</h2>
      <ul>
        <li>Approved refunds are paid back through PayHere to the card or account you paid with. We start the refund within 3 business days of approving it.</li>
        <li>It usually reaches you within 7–14 business days, depending on your bank or card issuer.</li>
        <li>You get back the full amount you paid for the refunded service. We don’t charge a refund fee.</li>
        <li>We don’t refund in cash or to a different card. If the original payment method can’t receive refunds, we pay you by bank transfer to an account in your name, after confirming it’s you.</li>
      </ul>

      <h2>9. Chargebacks</h2>
      <p>
        Please contact us before disputing a payment with your bank. We can
        usually fix the problem faster. If a payment is charged back, the
        service it paid for may be stopped while the dispute is open.
      </p>

      <h2>10. Contact us</h2>
      <ContactBlock />
    </LegalShell>
  );
}
