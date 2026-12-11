/**
 * Google result titles and descriptions for every public page.
 *
 * Titles fit Google's ~60-character cut; descriptions are a "fact line"
 * (key facts separated by " · ", then one call to action) that fits ~155.
 * Price and place always come first and are never dropped. Pure (no
 * imports) so `npm test` runs it directly with Node's TypeScript support.
 */

export const TITLE_MAX = 60;
export const DESC_MAX = 155;
const SEP = " · ";
const OWNER_CTA = "Call or WhatsApp the owner — no booking fee.";
const OWNERS_CTA = "Call or WhatsApp owners — no booking fee.";
// Pages with no ads yet must not promise stock.
const EMPTY_CTA = "No ads yet — post yours free on renta.lk.";

export const rs = (n: number) => `Rs ${n.toLocaleString("en-LK")}`;

export type PriceUnit = "day" | "event" | "week" | "month" | "package";

/**
 * The ad's headline price, in the same order as the ad page's price tabs:
 * daily, weekly, monthly, then per event. Wedding cars' "daily" rate is
 * really a package. Many event items have no daily price, so never assume it.
 */
export function mainPrice(r: {
  dailyRate: number | null;
  eventRate?: number | null;
  weeklyRate: number | null;
  monthlyRate: number | null;
  wedding: boolean;
}): { amount: number; unit: PriceUnit } | null {
  if (r.dailyRate) return { amount: r.dailyRate, unit: r.wedding ? "package" : "day" };
  if (r.weeklyRate) return { amount: r.weeklyRate, unit: "week" };
  if (r.monthlyRate) return { amount: r.monthlyRate, unit: "month" };
  if (r.eventRate) return { amount: r.eventRate, unit: "event" };
  return null;
}

/** "Rs 70,000/event", "Rs 25,000 per package". */
export const priceText = (amount: number, unit: PriceUnit) => (unit === "package" ? `${rs(amount)} per package` : `${rs(amount)}/${unit}`);

/** "Cars" → "cars"; names with other capitals ("BBQ machines", "Cotton Candy Machines") stay as they are. */
export const lowerFirst = (s: string) => (/^[A-Z][^A-Z]*$/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);

/** Cut at a word boundary; adds "…" only when something was cut. */
export function clip(text: string, max: number): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  let cut = t.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  if (space > max * 0.5) cut = cut.slice(0, space);
  return cut.replace(/[\s·,—&\-–:;]+$/, "") + "…";
}

/**
 * "fact · fact · fact. CTA" — drops facts from the end until it fits, but
 * never the first `keep` (price and place).
 */
export function factLine(facts: (string | null | undefined | false)[], cta: string, max = DESC_MAX, keep = 2): string {
  const list = facts.filter((f): f is string => typeof f === "string" && f.trim() !== "").map((f) => f.trim());
  // No extra full stop after a fact that already ends a sentence ("…", ".").
  const build = () => {
    const body = list.join(SEP);
    return body ? `${body}${/[.…!?]$/.test(body) ? "" : "."} ${cta}` : cta;
  };
  let line = build();
  while (line.length > max && list.length > keep) {
    list.pop();
    line = build();
  }
  return line.length > max ? clip(line, max) : line;
}

/** First candidate that fits, else the last one clipped. */
function firstFit(candidates: string[], max = TITLE_MAX): string {
  return candidates.find((c) => c.length <= max) ?? clip(candidates[candidates.length - 1], max);
}

const place = (town: string | null | undefined, district: string) =>
  town && town.trim() && town.trim().toLowerCase() !== district.toLowerCase() ? `${town.trim()}, ${district}` : district;

export function adTitle(a: { title: string; district: string; price: number | null; unit?: PriceUnit; wedding: boolean }): string {
  const title = a.title.replace(/\s+/g, " ").trim();
  const d = a.district;
  const fitTitle = (room: number) => clip(title, room);
  if (a.wedding) {
    // Keep "for Rent": it's what people type ("wedding car for rent").
    const name = /wedding/i.test(title) ? title : `${title} Wedding Car`;
    const base = `${name} for Rent`;
    return firstFit([
      ...(a.price ? [`${base}${SEP}${d}${SEP}${rs(a.price)}`] : []),
      `${base}${SEP}${d}`,
      `${name}${SEP}${d}`,
      `${fitTitle(TITLE_MAX - SEP.length - d.length)}${SEP}${d}`,
    ]);
  }
  return firstFit([
    ...(a.price ? [`${title} for Rent in ${d}${SEP}${priceText(a.price, a.unit ?? "day")}`] : []),
    `${title} for Rent in ${d}`,
    `${title}${SEP}${d}`,
    `${fitTitle(TITLE_MAX - SEP.length - d.length)}${SEP}${d}`,
  ]);
}

export function adDescription(a: {
  kind: "vehicle" | "item";
  wedding: boolean;
  price: number | null;
  unit?: PriceUnit;
  town?: string | null;
  district: string;
  driver?: string | null;
  seats?: number | null;
  fuel?: string | null;
  noun?: string;
  delivery?: boolean;
}): string {
  const price = a.price ? priceText(a.price, a.unit ?? (a.wedding ? "package" : "day")) : null;
  const where = place(a.town, a.district);
  const facts =
    a.kind === "item"
      ? [price, where, a.noun, a.delivery ? "Delivery available" : "Pick up"]
      : [price, where, a.driver, a.seats ? `${a.seats} seats` : null, a.fuel];
  return factLine(facts, OWNER_CTA);
}

/** "Car for Rent in Kandy", but "Unique rentals in Kandy" — never "rentals for Rent". */
export function forRent(noun: string, place: string): string {
  return /rental/i.test(noun) ? `${noun} in ${place}` : `${noun} for Rent in ${place}`;
}

/** "Camping Gear for rent" / "Unique Rentals" — for labels, breadcrumbs and cards. */
export function rentLabel(name: string, tail = ""): string {
  return /rental/i.test(name) ? `${name}${tail}` : `${name} for rent${tail}`;
}

export function categoryTitle(c: { noun: string; place: string; minRate: number | null; wedding: boolean; count?: number }): string {
  const base = forRent(c.noun, c.place);
  // No prices yet? Show how many ads instead (also keeps it different from a single ad's title).
  const extra = c.minRate
    ? `${SEP}from ${rs(c.minRate)}${c.wedding ? "" : "/day"}`
    : c.count
      ? `${SEP}${c.count} ${c.count === 1 ? "ad" : "ads"}`
      : "";
  return firstFit([base + extra, base]);
}

export function categoryDescription(c: {
  noun: string;
  plural: string;
  place: string;
  count: number;
  minRate: number | null;
  kind: "vehicle" | "item";
  wedding: boolean;
}): string {
  // Only facts true for every ad on the page (driver/delivery differ per ad).
  if (c.count === 0) return factLine([`${c.plural} for rent in ${c.place}`, "Direct from local owners"], EMPTY_CTA);
  const from = c.minRate ? `from ${rs(c.minRate)}${c.wedding ? "" : "/day"}` : null;
  return factLine([`${c.count} ${lowerFirst(c.count === 1 ? c.noun : c.plural)}`, from, c.place, "Direct from local owners"], OWNERS_CTA);
}

export function hubTitle(s: { noun: string; minRate: number | null }): string {
  const base = forRent(s.noun, "Sri Lanka");
  return firstFit([s.minRate ? `${base}${SEP}from ${rs(s.minRate)}/day` : base, base]);
}

export function hubDescription(s: { examples: string; count: number }): string {
  const examples = s.examples.split(/\s*·\s*/).filter(Boolean);
  if (s.count === 0) return factLine(examples, EMPTY_CTA);
  return factLine([`${s.count} ${s.count === 1 ? "ad" : "ads"}`, ...examples], OWNERS_CTA);
}

export function businessTitle(b: { name: string; what: string; place: string }): string {
  const name = b.name.replace(/\s+/g, " ").trim();
  return firstFit([
    `${name}${SEP}${forRent(b.what, b.place)}`,
    `${name}${SEP}${b.place}`,
    `${clip(name, TITLE_MAX - SEP.length - b.place.length)}${SEP}${b.place}`,
  ]);
}

export function businessDescription(b: { count: number; place: string; what: string; tagline: string | null }): string {
  const tagline = b.tagline ? clip(b.tagline, 70) : null;
  return factLine([`${b.count} ${b.count === 1 ? "ad" : "ads"}`, b.place, b.what, tagline], "Call or WhatsApp directly — no booking fee.");
}
