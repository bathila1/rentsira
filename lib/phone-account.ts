/**
 * Mobile-number accounts.
 *
 * People now sign up and sign in with just their mobile number and a texted
 * code. Supabase still needs an email on every account, so a phone account
 * gets a placeholder nobody sees or uses — 94771234567@phone.renta.lk — and
 * no password. Nothing is ever emailed to it.
 *
 * Safe to import anywhere (no server-only code).
 */
export const PHONE_EMAIL_DOMAIN = "phone.renta.lk";

/** "0771234567" → "94771234567@phone.renta.lk" */
export const phoneEmail = (phone07: string) => `94${phone07.replace(/^0/, "")}@${PHONE_EMAIL_DOMAIN}`;

/** True for the placeholder email of a mobile-number account. */
export const isPhoneEmail = (email: string | null | undefined) =>
  !!email && email.trim().toLowerCase().endsWith(`@${PHONE_EMAIL_DOMAIN}`);

/** "0771234567" → "077 123 4567" */
export const prettyPhone = (p: string) => p.replace(/^(\d{3})(\d{3})(\d{4})$/, "$1 $2 $3");
