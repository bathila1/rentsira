import type { Category, District, Section } from "@/lib/catalog";
import { formatRs } from "@/lib/listings";
import { categoryDescription, categoryTitle, hubDescription, hubTitle, lowerFirst } from "@/lib/serp";

/**
 * Copy for portal and city pages.
 *
 * Headings mirror how people search ("Car for Rent in Kandy"), and every page
 * gets body text and FAQs built from its own live numbers, so no two pages are
 * near-duplicates of each other.
 */

// Google titles and descriptions: short, fact-line style. Rules live in lib/serp.ts.
const isWedding = (c: Category) => c.slug === "wedding-car-rent";

export function pageTitle(c: Category, d: District | null, minRate: number | null, count = 0) {
  return categoryTitle({ noun: c.noun, place: d ? d.name : "Sri Lanka", minRate, wedding: isWedding(c), count });
}

export function pageDescription(c: Category, d: District | null, count: number, minRate: number | null) {
  return categoryDescription({
    noun: c.noun,
    plural: c.plural,
    place: d ? d.name : "Sri Lanka",
    count,
    minRate,
    kind: c.kind,
    wedding: isWedding(c),
  });
}

/** One short sentence per answer (≤ 140 characters) — easy to scan, easy for Google to quote. */
export function buildFaqs(c: Category, d: District | null, minRate: number | null) {
  const noun = c.noun.toLowerCase();
  const place = d ? d.name : "Sri Lanka";
  const noFee = { q: "Is there a booking fee?", a: "No. You deal with the owner directly and agree the price, dates and deposit. We add nothing on top." };

  if (c.kind === "item") {
    return [
      {
        q: `How much does it cost to rent a ${noun} in ${place}?`,
        a: minRate
          ? `From ${formatRs(minRate)} a day in ${place}. It depends on size, brand and days — ask about weekend rates.`
          : "It depends on size, brand and days. Many owners give cheaper weekend, event or long-term rates.",
      },
      { q: `Can the ${noun} be delivered?`, a: "Often, yes. Each ad says if the owner delivers — confirm the fee and time when you call." },
      { q: "Do I need to pay a deposit?", a: "Most owners ask for a refundable deposit or your NIC at pickup. Agree it before you collect." },
      noFee,
    ];
  }

  if (isWedding(c)) {
    return [
      {
        q: `How much does a wedding car cost in ${place}?`,
        a: minRate
          ? `From ${formatRs(minRate)} per package in ${place}. Most include the chauffeur and decoration — confirm when you call.`
          : "Most packages cover a few hours with chauffeur and decoration. Price depends on the car and hours.",
      },
      { q: "Is decoration included?", a: "Often, yes — ribbons and flowers. Ask the owner what the package covers and if you can pick colours." },
      { q: "How early should I book?", a: "As soon as your date is fixed — popular cars go fast in wedding season. Confirm on WhatsApp." },
      { q: "Do I pay renta.lk?", a: "No. You agree the price with the owner and pay them directly. renta.lk is free for renters." },
    ];
  }

  return [
    {
      q: `How much does it cost to rent a ${noun} in ${place}?`,
      a: minRate
        ? `From ${formatRs(minRate)} a day in ${place}. It depends on model, driver and days — weekly and monthly rates are cheaper.`
        : "It depends on model, year, driver and days. Weekly and monthly rates work out cheaper per day.",
    },
    {
      q: `Can I rent a ${noun} with a driver in ${place}?`,
      a: "Yes. Many owners offer a driver — ideal for weddings, airport runs and long trips. Each ad says which.",
    },
    {
      q: `What documents do I need to rent a ${noun} in Sri Lanka?`,
      a: "To drive yourself: a Sri Lankan licence (visitors: IDP + AA Ceylon permit), NIC or passport, and a refundable deposit.",
    },
    noFee,
  ];
}

// ─── "At a glance" + "How to rent" (short lists, real numbers only) ───

const NO_FEE = "No booking fee or commission";

export function glanceFacts(c: Category, d: District | null, count: number, minRate: number | null, districtCount: number) {
  const place = d ? d.name : "Sri Lanka";
  const wedding = isWedding(c);
  return [
    count > 0 && `${count} ${lowerFirst(count === 1 ? c.noun : c.plural)} for rent in ${place}`,
    minRate && (wedding ? `From ${formatRs(minRate)} per package` : `From ${formatRs(minRate)} a day`),
    wedding
      ? "With a chauffeur — ask what the package includes"
      : c.kind === "item"
        ? "Delivery or pick-up — each ad says which"
        : "With or without a driver — each ad says which",
    !d && districtCount > 1 && `Owners in ${districtCount} districts`,
    NO_FEE,
  ].filter((f): f is string => typeof f === "string");
}

export function rentSteps(c: Category | null) {
  if (c && isWedding(c)) {
    return ["Pick a car and check the package price", "Call or WhatsApp the owner to check your date", "Confirm the package and deposit on WhatsApp"];
  }
  return [
    `Compare ${c ? lowerFirst(c.plural) : "ads"} by price, area and photos`,
    "Call or WhatsApp the owner straight from the ad",
    "Agree the dates, price and deposit with the owner",
  ];
}

export function sectionGlanceFacts(s: Section, count: number, minRate: number | null, districtCount: number) {
  return [
    count > 0 && `${count} ${count === 1 ? "ad" : "ads"} for rent across Sri Lanka`,
    minRate && `From ${formatRs(minRate)} a day`,
    s.examples.replace(/ · /g, ", "),
    districtCount > 1 && `Owners in ${districtCount} districts`,
    NO_FEE,
  ].filter((f): f is string => typeof f === "string");
}

// ─── Section pages (/camping-gear, /vehicles, …) ──────────────

export function sectionTitle(s: Section, minRate: number | null) {
  return hubTitle({ noun: s.noun, minRate });
}

export function sectionDescription(s: Section, count: number) {
  return hubDescription({ examples: s.examples, count });
}
