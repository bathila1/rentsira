import type { Metadata } from "next";
import Link from "next/link";
import LegalShell, { BUSINESS, ContactBlock, operatorName } from "@/components/site/LegalShell";

export const metadata: Metadata = {
  title: "Privacy Policy — renta.lk",
  description:
    "What data renta.lk collects · Why · Who sees it · How long it’s kept · Your rights under Sri Lanka’s Personal Data Protection Act.",
  alternates: { canonical: "/privacy-policy" },
};

export default function PrivacyPolicyPage() {
  return (
    <LegalShell
      title="Privacy Policy"
      intro="We collect as little personal data as we can, use it only to run renta.lk, and never sell it. This policy explains what we hold, why, who sees it, how long we keep it and how to use your rights under Sri Lanka’s Personal Data Protection Act, No. 9 of 2022 (as amended)."
    >
      <h2>1. Who is responsible for your data</h2>
      <p>
        {operatorName()} is the controller of the personal data
        described here. For any privacy question or request, contact us at{" "}
        <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a> or using the
        details at the end of this page.
      </p>

      <h2>2. What we collect</h2>
      <h3>When you create an account or post ads</h3>
      <ul>
        <li>Your name, email address, mobile number and WhatsApp number, and whether your number is verified.</li>
        <li>Your password, which is stored only in scrambled (hashed) form. We can’t see it.</li>
        <li>Your ads: photos, descriptions, prices, district and town, and an optional map pin (only an approximate area is shown publicly).</li>
        <li>If you create a business page: its name, logo, cover photo, description, phone numbers, district and address.</li>
      </ul>
      <h3>When you send a request to an owner</h3>
      <ul>
        <li>Your name and mobile number (checked with a one-time code), the ad you’re asking about, and the dates, place and note you enter.</li>
      </ul>
      <h3>When you rate or review an ad</h3>
      <ul>
        <li>Your star rating, your comment (if any), the ad, the date and your account ID. Your name is shown as your first name and last initial (for example “Nimal P.”). Your phone number is never shown.</li>
        <li>If you report a review: the reason, and your account ID — or, if you aren’t signed in, a scrambled (hashed) form of your IP address.</li>
      </ul>
      <h3>When you pay for a service</h3>
      <ul>
        <li>The order: service, ad, amount, date and order number.</li>
        <li>To open PayHere’s checkout we send PayHere your name, email, mobile number and city.</li>
        <li>PayHere sends back the payment result: payment ID, status, payment method and — for cards — the card holder’s name, a masked card number (only the last digits) and expiry date.</li>
        <li>Your full card number, CVV and online-banking details are entered only on PayHere’s page. renta.lk never receives or stores them.</li>
      </ul>
      <h3>When you use the site</h3>
      <ul>
        <li><strong>Searches:</strong> the words you search for and the district. Phone numbers and email addresses are removed automatically, and searches are not linked to your account.</li>
        <li><strong>Security data:</strong> your IP address, used to stop spam and abuse (for example, limiting how many codes can be requested) and checked by Cloudflare Turnstile to tell people from bots. Where we keep it, we keep only a scrambled (hashed) form.</li>
        <li><strong>Error reports:</strong> if a page fails, the page address, the error, your browser type and — if you’re signed in — your account ID, so we can fix it.</li>
        <li><strong>Analytics:</strong> pages viewed, how you arrived, device and browser type and approximate location (city or country), through Google Analytics.</li>
        <li><strong>“Near me”:</strong> if you allow it, your browser shares your location to sort ads by distance. We use it for that search only and don’t store it.</li>
      </ul>
      <p>
        We don’t ask for or store NIC, passport or driving-licence numbers or
        images. Owners check those documents in person at pickup.
      </p>

      <h2>3. Why we use it, and our legal basis</h2>
      <ul>
        <li><strong>To provide renta.lk to you</strong> — your account, your ads, sending your request to an owner, and paid services you order. Basis: performing our agreement with you (our <Link href="/terms">Terms</Link>).</li>
        <li><strong>To keep the site safe</strong> — verifying phone numbers, blocking spam, bots and fraud, and fixing errors. Basis: our legitimate interest in a safe, working marketplace.</li>
        <li><strong>To improve the site</strong> — understanding which pages and searches are used. Basis: our legitimate interest. You can opt out (section 9).</li>
        <li><strong>To keep records and meet legal duties</strong> — payment and tax records, and responding to lawful requests from authorities. Basis: legal obligation.</li>
        <li><strong>To send you messages</strong> — one-time codes, receipts, request alerts and important account or policy notices. These are part of the service. We don’t send marketing messages without your consent; if we ever do, every message will say who it’s from and how to stop them, free of charge.</li>
      </ul>
      <p>
        A mobile number is needed to post ads and send requests, and your name,
        email and mobile number are needed to pay through PayHere. Without them
        we can’t provide those features. You can still browse renta.lk without
        an account.
      </p>
      <p>
        We don’t make decisions about you based solely on automated processing
        that have legal or similarly significant effects. Automatic spam and
        bot checks may stop a request from going through; if that happens to
        you, contact us and a person will look at it.
      </p>

      <h2>4. What is public</h2>
      <p>
        Your ads — including the contact name and phone or WhatsApp number on
        them — and any business page you publish are public, because that’s
        how renters reach you. Nothing else on your account is shown publicly.
      </p>
      <p>
        Reviews are public too: the rating, the comment and the reviewer’s
        first name and last initial, plus any reply from the ad’s owner.
      </p>

      <h2>5. Who we share it with</h2>
      <ul>
        <li><strong>Owners</strong> — when you send a request, the owner of that ad receives it.</li>
        <li><strong>PayHere</strong> — to process your payments.</li>
        <li><strong>Service providers</strong> who run parts of the site for us and may use the data only for that:
          <ul>
            <li>Supabase — database, sign-in and photo storage (servers in India);</li>
            <li>Vercel — website hosting (global network; USA company);</li>
            <li>SMSlenz — SMS one-time codes (Sri Lanka);</li>
            <li>Resend — email delivery (USA);</li>
            <li>Cloudflare — Turnstile bot check (global network);</li>
            <li>Upstash — short-lived counters used to limit abuse;</li>
            <li>Google — Analytics, and the map shown on ad pages (USA);</li>
            <li>Groq — helps understand the words typed into the search box (USA); only the search text is sent, never your account details.</li>
          </ul>
        </li>
        <li><strong>Authorities</strong> — when the law requires it, or to protect people from fraud or harm.</li>
      </ul>
      <p>We never sell or rent out personal data.</p>

      <h2>6. Data stored outside Sri Lanka</h2>
      <p>
        Some of the providers above store or process data outside Sri Lanka,
        mainly in India and the USA. We use established providers that protect
        data with encryption and access controls under their own security and
        data-protection commitments, and we send them only what they need.
        These transfers are needed to provide renta.lk to you, as the Personal
        Data Protection Act allows.
      </p>

      <h2>7. How long we keep it</h2>
      <ul>
        <li><strong>Account, ads and business pages:</strong> while your account is open. When you ask us to close it, we delete or anonymise them within 30 days.</li>
        <li><strong>Requests to owners:</strong> while the owner’s account is open, so both sides can refer back to them. You can ask us to delete yours at any time.</li>
        <li><strong>Reviews and reports:</strong> until you delete the review or your account is closed. Reports are deleted with the review.</li>
        <li><strong>Payment records:</strong> for as long as Sri Lankan tax and accounting law requires.</li>
        <li><strong>Searches:</strong> 6 months.</li>
        <li><strong>One-time codes:</strong> stored only in scrambled form, and they expire after 10 minutes.</li>
        <li><strong>Abuse-prevention counters:</strong> at most 24 hours.</li>
        <li><strong>Error reports:</strong> until the problem is fixed and the report is cleared.</li>
        <li><strong>Analytics:</strong> for the retention period set in Google Analytics, no longer than 14 months.</li>
      </ul>

      <h2>8. Security</h2>
      <p>
        Everything is sent over encrypted connections (HTTPS). Data is stored
        with access controls so that each user can reach only their own private
        data. Passwords and one-time codes are stored only in scrambled form.
        Staff access is limited to what’s needed and is logged. Card details
        never reach us. If a data breach is likely to put you at risk, we will
        notify the Data Protection Authority and the people affected, as
        Sri Lankan law requires.
      </p>

      <h2>9. Cookies and similar technology</h2>
      <ul>
        <li><strong>Essential:</strong> cookies that keep you signed in (they last up to 400 days, renewed when you visit) and the Turnstile bot check. Signing in doesn’t work without them.</li>
        <li><strong>Analytics:</strong> Google Analytics cookies. You can block them in your browser settings, or with Google’s opt-out add-on, without affecting the site.</li>
        <li><strong>Maps:</strong> the Google map on ad pages may set Google’s own cookies.</li>
        <li><strong>On your device only:</strong> a few small settings — such as whether you’ve seen the welcome video, when your sign-in was last refreshed, and how far back the site’s back button should go — are saved in your browser. They are never sent to us.</li>
      </ul>

      <h2>10. Your rights</h2>
      <p>Under the Personal Data Protection Act you can ask us to:</p>
      <ul>
        <li>confirm whether we hold your personal data, and give you a copy of it with the details listed in this policy;</li>
        <li>correct or complete it — you can also edit your profile and ads yourself in your dashboard;</li>
        <li>delete it, including closing your account;</li>
        <li>stop using it, or withdraw consent you’ve given (this doesn’t affect anything done before you withdrew it);</li>
        <li>review a decision made solely by automated means.</li>
      </ul>
      <p>
        Send your request in writing — by email from the address on your
        account, or by WhatsApp from its mobile number — so we can confirm it’s
        you. We may ask for more proof of identity. We reply in writing within
        21 working days, telling you what we did or, if we can’t do what you
        asked, why. We don’t charge for requests. A parent or guardian can
        make requests on behalf of a child.
      </p>
      <p>
        If you’re not satisfied with our reply, you can appeal to, or complain
        to, the Data Protection Authority of Sri Lanka (
        <a href="https://www.dpa.gov.lk" rel="noopener noreferrer" target="_blank">www.dpa.gov.lk</a>).
      </p>

      <h2>11. Children</h2>
      <p>
        renta.lk is for adults. You must be 18 or older to create an account,
        post ads, send requests or pay. We don’t knowingly collect personal
        data from children. If you believe a child has given us their data, contact
        us and we will delete it.
      </p>

      <h2>12. Changes to this policy</h2>
      <p>
        We will post any changes on this page and update the date at the top.
        If a change significantly affects how we use your data, we will also
        tell registered users by email or on the site before it takes effect.
      </p>

      <h2>13. Contact us</h2>
      <ContactBlock />
    </LegalShell>
  );
}
