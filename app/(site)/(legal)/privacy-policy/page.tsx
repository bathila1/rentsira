import type { Metadata } from "next";
import LegalShell, { ContactBlock } from "@/components/site/LegalShell";

export const metadata: Metadata = {
  title: "Privacy Policy — renta.lk",
  description: "What personal data renta.lk collects, why, who it is shared with, and your rights under Sri Lanka’s Personal Data Protection Act.",
  alternates: { canonical: "/privacy-policy" },
};

export default function PrivacyPolicyPage() {
  return (
    <LegalShell
      title="Privacy Policy"
      intro="We collect as little personal data as we can, use it only to run renta.lk, and never sell it. This policy explains what we hold and why, in line with Sri Lanka’s Personal Data Protection Act No. 9 of 2022."
    >
      <h2>1. What we collect</h2>
      <ul>
        <li><strong>Owners:</strong> your name, email, phone and WhatsApp numbers, and your listings (photos, description, prices, district and optional map location).</li>
        <li><strong>Renters who send a request:</strong> your name, phone number, the dates and place you need, and any note you add.</li>
        <li><strong>Payments:</strong> order details and the payment status PayHere returns. Card details are entered on PayHere’s secure page; renta.lk never receives or stores them.</li>
        <li><strong>Usage:</strong> pages viewed, searches, and technical data such as IP address and browser, used for security and to improve the site.</li>
      </ul>
      <p>
        We do not ask for or store NIC, passport or driving licence numbers or
        images. Owners check those documents in person at pickup.
      </p>

      <h2>2. Why we use it</h2>
      <ul>
        <li>To show listings and let renters contact owners.</li>
        <li>To pass a renter’s request to the owner they asked about.</li>
        <li>To verify phone numbers and keep fraud and spam off the site.</li>
        <li>To process payments for paid services and send receipts.</li>
        <li>To answer support requests and send service messages.</li>
      </ul>

      <h2>3. What is public</h2>
      <p>
        If you list, your listing and the contact name and phone numbers on it
        are public — that is how renters reach you. Nothing else on your
        account is shown publicly.
      </p>

      <h2>4. Who we share it with</h2>
      <ul>
        <li><strong>Owners</strong> — only the request you send to them.</li>
        <li><strong>PayHere</strong> — to process payments.</li>
        <li><strong>Service providers</strong> that run the site for us: hosting, database, SMS and email delivery, analytics. They may only use the data to provide their service.</li>
        <li><strong>Authorities</strong> — when the law requires it.</li>
      </ul>
      <p>We never sell personal data.</p>

      <h2>5. How long we keep it</h2>
      <p>
        Account data stays while your account is open. Renter requests are
        anonymised after 12 months. Payment records are kept for as long as tax
        law requires.
      </p>

      <h2>6. Security</h2>
      <p>
        Data is encrypted in transit (HTTPS) and stored with access controls
        that let each user see only their own private data. Staff access is
        limited and logged.
      </p>

      <h2>7. Cookies</h2>
      <p>
        We use essential cookies to keep you signed in, and analytics cookies
        to understand how the site is used. You can block cookies in your
        browser; signing in will not work without the essential ones.
      </p>

      <h2>8. Your rights</h2>
      <p>
        You can ask to see the personal data we hold about you, correct it, or
        delete your account and data. Email us from the address on your
        account and we will respond within 14 days.
      </p>

      <h2>9. Changes</h2>
      <p>We will post any changes on this page and update the date above.</p>

      <h2>10. Contact</h2>
      <ContactBlock />
    </LegalShell>
  );
}
