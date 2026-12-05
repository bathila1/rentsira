import "server-only";
import {
  ALL_CATEGORIES,
  cityPath,
  DISTRICTS,
  getCategory,
  getDistrict,
  getSection,
  parseSearchText,
  type Category,
  type District,
  type Section,
} from "@/lib/catalog";
import { getApprovedItemTypes } from "@/lib/item-types";

export type SearchIntent = {
  category: Category | null;
  section: Section | null;
  district: District | null;
  /** Words left over that might be a make, model or brand. */
  q: string;
  maxDailyRate: number | null;
};

const PRICE = /\b(?:under|below|less than|max|upto|up to|within)\s*(?:rs\.?|lkr)?\s*(\d{2,7})\s*(k)?\b/i;

/**
 * Plain-words search → structured intent.
 *
 * Rules first: the catalogue's own spellings ("bbq machine", "kdh", "tent")
 * and the district/town list catch almost every real query instantly and for
 * free. Only when the rules find nothing do we ask the AI model, and its
 * answer is only accepted if it names a slug we already know — the model can
 * never invent a page.
 */
export async function understand(
  /** districtPicked: the person chose the district in the picker, so it beats a place named in the text. */
  input: { query: string; district?: string; section?: string; districtPicked?: boolean },
  // `ai` may be a function: it is only asked (e.g. a rate-limit check) when
  // the rules found nothing and the model is actually about to be called.
  { ai = true }: { ai?: boolean | (() => Promise<boolean>) } = {},
): Promise<SearchIntent> {
  const approved = await getApprovedItemTypes();
  let text = input.query.replace(/<[^>]*>/g, " ").slice(0, 160);

  let maxDailyRate: number | null = null;
  const price = text.match(PRICE);
  if (price) {
    maxDailyRate = Number(price[1]) * (price[2] ? 1000 : 1);
    text = text.replace(price[0], " ");
  }

  const parsed = parseSearchText(text, approved);
  let category = parsed.category;
  let section = parsed.section ?? (input.section ? getSection(input.section) : null);
  const picked = input.district ? getDistrict(input.district) : null;
  let district = input.districtPicked ? picked : (parsed.district ?? picked);

  // A category from another section than the page we're on still wins: the
  // person typed it explicitly.
  if (!category && !parsed.section && parsed.rest.length >= 3 && (typeof ai === "function" ? await ai() : ai)) {
    const guess = await askModel(text, [...ALL_CATEGORIES, ...approved]);
    if (guess) {
      category = getCategory(guess.category ?? "", approved);
      if (category) section = getSection(category.section);
      if (!district && !input.districtPicked && guess.district) district = getDistrict(guess.district);
    }
  }

  // Leftover words only matter for vehicles (make/model) or as free text when
  // nothing structured was found; "trip next weekend" shouldn't filter tents.
  const q =
    category?.kind === "item" || (!category && section && section.slug !== "vehicles")
      ? ""
      : category || section
        ? keepModelWords(parsed.rest)
        : parsed.rest;

  return { category, section, district, q: q.slice(0, 60), maxDailyRate };
}

/** Vehicle makes/models people type; anything else is noise for filtering. */
const MAKES = /\b(toyota|nissan|honda|suzuki|mitsubishi|mazda|hyundai|kia|bmw|benz|mercedes|audi|lexus|micro|perodua|tata|mahindra|bajaj|tvs|yamaha|isuzu|ford|chevrolet|volkswagen|vw|premio|axio|allion|aqua|prius|vitz|wagon|alto|swift|kdh|hiace|caravan|vezel|grace|fit|leaf|montero|prado|land|cruiser|rosa|coaster|dio|pulsar|ct100|vellfire|alphard|noah|voxy|corolla|civic|raize|yaris|x?trail|every)\b/g;

function keepModelWords(rest: string) {
  return (rest.match(MAKES) ?? []).join(" ");
}

/** The best canonical page for an intent: a real SEO page when possible. */
export function urlFor(intent: SearchIntent): string {
  const { category, section, district, q, maxDailyRate } = intent;
  if (category && !q && !maxDailyRate) {
    return district ? cityPath(category, district) : `/${category.slug}`;
  }
  if (section && !category && !q && !maxDailyRate && !district) {
    return `/${section.slug}`;
  }
  const p = new URLSearchParams();
  if (category) p.set("category", category.slug);
  else if (section) p.set("section", section.slug);
  if (district) p.set("district", district.slug);
  if (q) p.set("q", q);
  if (maxDailyRate) p.set("max", String(maxDailyRate));
  return `/search?${p.toString()}`;
}

// ─── AI fallback ────────────────────────────────────────────

async function askModel(
  text: string,
  categories: readonly Category[],
): Promise<{ category: string | null; district: string | null } | null> {
  const key = process.env.GROQ_API_KEY;
  if (!key) return null;

  const cats = categories.filter((c) => c.slug !== "vehicle-rent").map((c) => `${c.slug} (${c.noun})`).join(", ");
  const dists = DISTRICTS.map((d) => d.slug).join(", ");

  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(6000),
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        temperature: 0,
        max_tokens: 60,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "You map a Sri Lankan rental search to one item category and one district. " +
              `Categories: ${cats}. Districts: ${dists}. ` +
              "Map towns to their district (e.g. negombo→gampaha, ella→badulla, mirissa→matara). " +
              'Reply only with JSON: {"category": slug or null, "district": slug or null}. Use only the slugs given.',
          },
          { role: "user", content: text },
        ],
      }),
    });
    if (!res.ok) return null;
    const body = await res.json();
    const out = JSON.parse(body?.choices?.[0]?.message?.content ?? "{}");
    return {
      category: typeof out.category === "string" ? out.category : null,
      district: typeof out.district === "string" ? out.district : null,
    };
  } catch {
    return null;
  }
}
