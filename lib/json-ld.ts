/**
 * JSON for a <script type="application/ld+json"> block. Escapes <, >, & and
 * the JS line separators so user text (ad titles, reviews) can never close
 * the script tag. Pure, so `npm test` runs it directly.
 */
export function jsonLdHtml(data: unknown): string {
  return JSON.stringify(data).replace(/[<>&\u2028\u2029]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`);
}
