import type { Metadata } from "next";
import Link from "next/link";
import LegalShell, { ContactBlock, operatorName } from "@/components/site/LegalShell";

export const metadata: Metadata = {
  title: "Terms & Conditions — renta.lk",
  description:
    "Rules for renters, owners and advertisers on renta.lk · Ads and content · Paid bumps and featured ads · Payments via PayHere.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <LegalShell
      title="Terms & Conditions"
      intro="These terms are the agreement between you and renta.lk. They apply to everyone who uses the site — people looking to rent, owners who list, and anyone who buys a paid service. Please read them before you create an account, post an ad or pay for anything."
    >
      <h2>1. About renta.lk</h2>
      <p>
        {operatorName()} is an online marketplace in Sri Lanka where
        owners list vehicles and other items for rent, and renters find and
        contact them. renta.lk does not own, inspect, insure or operate any
        listed vehicle or item, and is not a party to any rental agreement.
        Each rental is an agreement directly between the renter and the owner.
      </p>
      <p>
        renta.lk does not collect rental payments or deposits. Renters pay
        owners directly. The only payments renta.lk receives are for its own
        optional paid services (section 6).
      </p>
      <p>
        By creating an account, posting an ad, sending a request or paying for
        a service, you accept these terms electronically. Under the Electronic
        Transactions Act, No. 19 of 2006, that acceptance — and our receipts
        and messages to you by email, SMS or on the site — is as valid as a
        signed paper document.
      </p>

      <h2>2. Accounts</h2>
      <ul>
        <li>You must be at least 18 years old to create an account, post an ad, send a request to an owner or buy a service.</li>
        <li>Give accurate details, including a mobile number you control. We verify numbers with a one-time code.</li>
        <li>One person or business per account. Don’t create accounts for other people without their permission.</li>
        <li>Keep your login secure. You are responsible for what is done through your account; tell us straight away if you think someone else has used it.</li>
      </ul>

      <h2>3. Renters</h2>
      <ul>
        <li>Searching renta.lk and contacting owners is free.</li>
        <li>You agree the price, dates, deposit, mileage limits and other conditions directly with the owner, and pay the owner directly.</li>
        <li>For self-drive vehicles you must hold a driving licence valid in Sri Lanka for that class of vehicle. Visitors need an International Driving Permit endorsed for use in Sri Lanka, or a temporary Sri Lankan licence. Show the owner your licence and NIC or passport at pickup.</li>
        <li>Inspect the vehicle or item and confirm the owner’s identity before you pay anything. Never send money in advance to someone you haven’t met.</li>
        <li>Use what you rent lawfully and return it as agreed.</li>
      </ul>

      <h2>4. Owners and listings</h2>
      <ul>
        <li>You must own the vehicle or item, or be authorised by its owner to rent it out.</li>
        <li>Vehicles must be legally registered with a valid revenue licence, roadworthy, and covered by insurance that applies to rental or hire use, plus any permit or licence the law requires for renting it out. Items must be safe and in working order.</li>
        <li>Ads must be accurate: real photos of the actual vehicle or item, the real price in Sri Lankan Rupees (LKR), honest descriptions, and correct location and contact details.</li>
        <li>Not allowed: stolen, unregistered or unsafe vehicles or items; anything illegal to rent or own; misleading prices or “bait” ads; duplicate ads for the same vehicle or item; and ads for anything other than rentals.</li>
        <li>You are responsible for your rental agreements with renters, for your own taxes, and for following the law that applies to your rental business.</li>
        <li>We may check, reformat, pause or remove any ad, limit how many ads an account can post, and suspend any account that breaks these terms or that we reasonably believe is being used for fraud.</li>
      </ul>

      <h2>5. Free features</h2>
      <p>
        Creating an account, posting ads (up to the limit shown in your
        dashboard), business pages and renter requests are free. Some free
        features, such as free bumps, have limits on how often they can be
        used.
      </p>

      <h2>6. Paid services</h2>
      <h3>6.1 What we sell</h3>
      <p>Owners can pay to make their ads more visible:</p>
      <ul>
        <li><strong>Bump</strong> (1, 3 or 7 days): your ad is shown above regular ads in its category and city pages for the period bought.</li>
        <li><strong>Featured</strong> (7 or 30 days): your ad is pinned with a “Featured” badge on its category and city pages for the period bought.</li>
        <li><strong>Sponsored banner placements</strong>: a banner on the site for an agreed period. The price, placement and dates are agreed in writing before you pay.</li>
      </ul>
      <p>
        Paid services make an ad more visible. They don’t guarantee views,
        enquiries or rentals.
      </p>

      <h3>6.2 Prices and your order</h3>
      <ul>
        <li>Prices are shown in Sri Lankan Rupees (LKR) next to each option before you pay, and are the total amount you pay. If a tax ever applies, it will be shown before you pay.</li>
        <li>Before you pay, you see a summary of your order: the service, its duration, the ad it applies to and the total.</li>
        <li>The price shown when you place the order is the price you pay. We may change prices for future orders; that never affects a service you have already paid for.</li>
      </ul>

      <h3>6.3 Payment</h3>
      <p>
        Payments are processed by PayHere (payhere.lk), a Sri Lankan payment
        gateway. You pay on PayHere’s secure checkout page using any method it
        offers there, such as Visa, Mastercard, American Express, mobile wallets
        or internet banking. Your card or bank details are entered on PayHere’s
        page and never reach renta.lk. We receive only the payment result and
        the details PayHere returns to us (see our{" "}
        <Link href="/privacy-policy">Privacy Policy</Link>). PayHere’s own terms
        also apply to the payment.
      </p>

      <h3>6.4 Delivery of the service</h3>
      <ul>
        <li>All our paid services are digital. Nothing is shipped.</li>
        <li>A Bump or Featured placement starts automatically as soon as PayHere confirms your payment, usually within a few minutes. It runs for the period you bought, counted from that moment, and you can see it in your dashboard.</li>
        <li>If your service hasn’t started within 24 hours of a successful payment, contact us. We will start it straight away or refund you in full.</li>
        <li>Your receipt is emailed to you by PayHere, and the order is listed in your dashboard.</li>
        <li>Bumps and Featured placements are one-off purchases. They don’t renew automatically, so you are never charged again unless you place a new order.</li>
      </ul>

      <h3>6.5 While a paid service runs</h3>
      <ul>
        <li>The paid period keeps running if you pause, edit or delete the ad, or once the vehicle or item is rented out.</li>
        <li>If we remove an ad because it breaks these terms, any paid time left is lost and is not refunded.</li>
        <li>If a payment is reversed or charged back through your bank, we may stop the service it paid for.</li>
      </ul>

      <h3>6.6 Refunds and cancellations</h3>
      <p>
        When you can get a refund, and how, is set out in our{" "}
        <Link href="/refund-policy">Refund &amp; Cancellation Policy</Link>,
        which is part of these terms.
      </p>

      <h2>7. Your content</h2>
      <p>
        You keep ownership of the photos and text you upload, and you confirm
        you have the right to use them. You give renta.lk permission to show,
        resize and crop them on the site, in search results and link previews,
        and to use them to promote your ad and renta.lk (for example on our
        social media pages) while your ad is live. We may remove content that
        breaks these terms or the law.
      </p>

      <h3>7.1 Ratings and reviews</h3>
      <p>
        If you’re signed in with a verified mobile number you can rate an ad
        and leave a short review. Reviews must be honest and about your own
        experience with that ad. Don’t include abuse, threats, false
        statements of fact, other people’s personal details, phone numbers or
        links. You can post one review per ad and edit or delete it at any time.
      </p>
      <p>
        The ad’s owner may post one public reply. renta.lk doesn’t check
        whether a rental took place and isn’t responsible for what reviewers
        or owners write, but we may hide or remove a review that breaks these
        terms or the law, and we act promptly on complaints, including under
        the Online Safety Act, No. 9 of 2024. To complain about a review, tap
        “Report” on it or contact us.
      </p>
      <p>
        By posting a review you allow renta.lk to show it on the site and in
        search results (for example, star ratings in Google).
      </p>

      <h2>8. Acceptable use</h2>
      <p>You must not:</p>
      <ul>
        <li>post false, misleading, offensive or unlawful content, including anything prohibited by the Online Safety Act, No. 9 of 2024;</li>
        <li>use renta.lk to defraud, harass, spam or threaten anyone, or contact users for anything other than a rental;</li>
        <li>copy or scrape the site, its listings or its users’ contact details in bulk;</li>
        <li>try to break, overload or get around the site’s security, or access accounts or data that aren’t yours — which is also an offence under the Computer Crimes Act, No. 24 of 2007.</li>
      </ul>
      <p>
        We may remove content, suspend accounts and, where required by law,
        report matters and share information with the authorities.
      </p>

      <h2>9. Safety</h2>
      <p>
        We check phone numbers and review ads, but we cannot guarantee who
        every user is or the condition of every vehicle or item. Meet in a
        safe place, check documents, and agree everything in writing — a
        WhatsApp message is fine. If something looks wrong, use the Report
        button on the ad or contact us.
      </p>

      <h2>10. Our responsibility to you</h2>
      <ul>
        <li>renta.lk is provided “as is”. We work to keep it available and accurate, but it may sometimes be unavailable for maintenance or because of problems outside our control.</li>
        <li>We are not responsible for the condition, safety, legality or availability of any listed vehicle or item, or for any loss, damage, injury or dispute arising from a rental between users.</li>
        <li>For paid services, our total liability for any claim is limited to the amount you paid us for that service.</li>
        <li>Nothing in these terms limits any right you have under Sri Lankan law that cannot be limited, including under the Consumer Affairs Authority Act, No. 9 of 2003, or our liability for fraud.</li>
      </ul>

      <h2>11. Closing your account</h2>
      <p>
        You can ask us to close your account at any time (section 14). We may
        suspend or close accounts that break these terms. When an account is
        closed, its ads come down. Records we must keep by law, such as payment
        records, are kept as explained in our{" "}
        <Link href="/privacy-policy">Privacy Policy</Link>.
      </p>

      <h2>12. Privacy</h2>
      <p>
        How we collect and use personal data is explained in our{" "}
        <Link href="/privacy-policy">Privacy Policy</Link>.
      </p>

      <h2>13. Changes to these terms</h2>
      <p>
        We may update these terms as the site and the law change. The date at
        the top shows the latest version. For important changes we will also
        tell registered users by email or on the site before they take effect.
        If you keep using renta.lk after a change, you accept the new terms. A
        service you have already paid for continues under the terms that
        applied when you bought it.
      </p>

      <h2>14. Complaints and disputes</h2>
      <ul>
        <li>If you have a problem with renta.lk or a paid service, contact us first using the details below. We will acknowledge your complaint within 2 business days and aim to resolve it within 14 days.</li>
        <li>Disputes about a rental are between the renter and the owner. We can’t decide them, but we will act on reports of fraud or rule-breaking and cooperate with the police and other authorities.</li>
        <li>You may also contact the Consumer Affairs Authority of Sri Lanka.</li>
      </ul>

      <h2>15. Governing law</h2>
      <p>
        These terms are governed by the laws of the Democratic Socialist
        Republic of Sri Lanka, and the courts of Sri Lanka have jurisdiction
        over any dispute about them.
      </p>

      <h2>16. Contact us</h2>
      <ContactBlock />
    </LegalShell>
  );
}
