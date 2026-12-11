/**
 * Review rules shared by the server actions and the review sheet. Pure (no
 * imports) so `npm test` runs it directly with Node's TypeScript support.
 */

export const COMMENT_MAX = 500;
export const REPLY_MAX = 300;
export const REPORT_REASONS = ["Fake or spam", "Rude or offensive", "Not about this ad", "Other"] as const;

export function isValidRating(n: unknown): n is number {
  return typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= 5;
}

/** "Nimal Perera" → "Nimal P." — never the full name, never the phone. */
export function displayName(full: string | null | undefined): string {
  const parts = (full ?? "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "Customer";
  // Array.from splits by code point, so an emoji is never cut in half.
  const first = Array.from(parts[0]).slice(0, 30).join("");
  return parts.length > 1 ? `${first} ${Array.from(parts[parts.length - 1])[0].toUpperCase()}.` : first;
}

/** Plain text: tags and control characters removed, at most one blank line. */
function clean(s: string) {
  return s
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u0009\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// Case-sensitive domain part on purpose: "Nice car.Me and family" (missing
// space on a phone keyboard) must not count as a link. No .me / .co for the same reason.
const hasLink = (s: string) =>
  /(https?:\/\/|www\.)/i.test(s) || /\b[a-z0-9-]{2,}\.(com|lk|net|org|info|xyz|io|app|site|online|link|shop)\b/.test(s);

/**
 * A Sri Lankan number once spaces, dashes and brackets between digits are
 * removed: 0XXXXXXXXX, +94XXXXXXXXX or 7XXXXXXXX. Dots aren't joined and the
 * match must stand alone, so dates ("12.12.2026") and price ranges
 * ("15000-18000") aren't mistaken for phones.
 */
function hasPhone(s: string) {
  return /(?<![\d+])(?:\+?94\d{9}|0\d{9}|7\d{8})(?!\d)/.test(s.replace(/(?<=\d)[\s\-()]+(?=[\d+])|(?<=\+)\s+(?=\d)/g, ""));
}

const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", $: "s", "!": "i" };
/** Lower-case, undo common letter swaps, squeeze repeats ("fuuuck" → "fuck"). */
const squeeze = (w: string) => w.toLowerCase().replace(/[013457@$!]/g, (c) => LEET[c]).replace(/(.)\1+/g, "$1");

// Whole words (English + common Singlish). Compared after squeeze().
const BAD_WORDS = new Set(
  [
    "shit", "shitty", "bitch", "bastard", "asshole", "dick", "pussy", "slut", "whore", "fag", "faggot", "retard",
    "pakaya", "paka", "pako", "huththa", "hutta", "huththo", "kariya", "ponnaya", "wesi", "wesige", "wesa", "hukanna", "hukapan", "kimbi",
  ].map(squeeze),
);
// Offensive inside any word; letters may repeat ("fuuuck"). Matched on the
// un-squeezed word so "nights" (one g) isn't read as a slur.
const BAD_ROOTS = [/f+u+c+k/, /m+o+t+h+e+r+f/, /c+u+n+t/, /n+i+g{2,}/];
const unleet = (w: string) => w.toLowerCase().replace(/[013457@$!]/g, (c) => LEET[c]);

function hasBadWord(s: string) {
  const words = s.toLowerCase().split(/[^a-z0-9@$!]+/).filter(Boolean);
  return words.some((w) => BAD_WORDS.has(squeeze(w)) || BAD_ROOTS.some((r) => r.test(unleet(w))));
}

type Check = { ok: true; text: string | null } | { ok: false; error: string };

function check(raw: string, max: number): Check {
  const text = clean(typeof raw === "string" ? raw : "");
  if (!text) return { ok: true, text: null };
  if (text.length > max) return { ok: false, error: `Please keep it under ${max} characters.` };
  if (hasLink(text)) return { ok: false, error: "Please remove the link." };
  if (hasPhone(text)) return { ok: false, error: "Please remove the phone number." };
  if (hasBadWord(text)) return { ok: false, error: "Please remove the offensive words." };
  return { ok: true, text };
}

export const checkComment = (raw: string) => check(raw, COMMENT_MAX);
export const checkReply = (raw: string) => check(raw, REPLY_MAX);

export function summarize(ratings: number[]): { count: number; average: number } {
  if (!ratings.length) return { count: 0, average: 0 };
  const avg = ratings.reduce((a, b) => a + b, 0) / ratings.length;
  return { count: ratings.length, average: Math.round(avg * 10) / 10 };
}
