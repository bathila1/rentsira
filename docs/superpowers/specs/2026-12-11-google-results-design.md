# Google-first pages — design

Date: 2026-12-11 · Status: approved by owner in chat ("yes write the spec and push to production safely")

## Goal

Every public renta.lk page looks attractive and scannable in Google: a short title, a
**fact line** description (key facts separated by " · ", then one call to action), real
rich data (price, breadcrumbs, stars once reviews exist), and on-page content in short
sections and lists instead of long paragraphs.

## Owner decisions

- Description style: **fact line** (not sentences).
- Visible pages change too: **sections + lists** (At a glance, How to rent, one-line FAQ answers).
- Ships as its own commit, built from production (`724b83c`) in a separate worktree, so the
  unfinished reviews work is not pushed.

## Constraints

- Production site with real users: no URL changes, no database changes, no data deleted.
- Only real facts: every number in a title/description/JSON-LD comes from live data and is
  also visible on the page (Google structured-data policy). Never fake ratings.
- Low cost: no new queries; everything uses data the pages already load (cached snapshots).
- No new dependencies. Pure logic is unit-tested with `node --test` (TypeScript stripping).

## 1. Snippet builder — `lib/serp.ts` (new, pure)

- `TITLE_MAX = 60`, `DESC_MAX = 155`.
- `clip(text, max)`: cuts at a word boundary and adds "…" only when it had to cut; never
  leaves a dangling separator.
- `factLine(facts, cta, max)`: joins non-empty facts with " · ", then " " + cta (CTA ends
  with a full stop). If too long, drops facts from the **end** (lowest priority) until it
  fits; the first two facts (price and place) are never dropped. Falls back to `clip`.
- Titles never end in "| renta.lk" (Google shows the site name from `WebSite` JSON-LD).
- No output may contain "undefined", "null", "NaN" or double spaces.

### Per page type

| Page | Title | Description facts (priority order) + CTA |
|---|---|---|
| Vehicle ad | `{title} for Rent in {district} · Rs X/day` | Rs X/day · town, district · driver mode · N seats · fuel. "Call or WhatsApp the owner — no booking fee." |
| Wedding ad | `{title} Wedding Car · {district} · Rs X` | Rs X per package · town, district · chauffeur label · N seats. same CTA |
| Item ad | `{title} for Rent in {district} · Rs X/day` | Rs X/day · town, district · category noun · Delivery available/Pick up. same CTA |
| Category / district | `{Noun} for Rent in {place} · from Rs X/day` (wedding: `from Rs X`) | N {plural} · from Rs X/day · place · driver/chauffeur/delivery hint. "Contact owners directly — no booking fee." |
| Hub (/camping-gear…) | `{Noun} for Rent in Sri Lanka · from Rs X/day` | examples as facts · N ads. same CTA |
| Home, get-started, contact, legal, business | short fixed titles ≤ 60 | fact lines ≤ 155 |

If the ad title is long, the title drops the price first, then clips the ad title — the
district stays. Ads without a price omit the price parts.

## 2. Structured data

- Wedding ads: `Offer.priceSpecification` uses `unitText: "package"` instead of `unitCode: DAY`.
- Hubs keep `ItemList` (already emitted when they have ads); empty hubs list related
  categories on the page instead.
- Home `<h1>` becomes plain "Rent anything in Sri Lanka." — the rotating words render only
  the current word in server HTML so Google no longer reads "vehiclesvehiclestents…".
- Breadcrumbs, Organization, WebSite stay as they are. FAQPage stays (Google only shows FAQ
  rich results for gov/health sites since 2023, but AI answers still use it).
- Star ratings: provided by the separate reviews feature when it ships (not in this commit).

## 3. On-page content (below the ads, never above)

- Category / district pages: the 3 long guide paragraphs become
  - **At a glance**: N ads · from Rs X/day · driver options or delivery · areas with ads · no booking fee.
  - **How to rent** (ordered list, 3 steps): pick and compare → call/WhatsApp owner → agree dates, price, deposit.
- FAQ answers: one short sentence (≤ 140 characters), same questions.
- Hub pages: same At a glance + How to rent; empty hubs also show related categories that
  have ads.
- Ad pages: the existing Specs block stays as the "Key facts" list (price is already in the
  price tabs); no layout change.

## 4. Testing

- `lib/serp.test.mjs`: length limits, fact dropping order, price/place kept, wedding
  "per package", no "undefined", clipping at word boundaries.
- Local audit script over every sitemap URL: title ≤ 60, description ≤ 155, unique titles,
  exactly one `<h1>`, JSON-LD parses.
- Phone-size screenshots: home, category, district, hub (with and without ads), vehicle ad,
  wedding ad, item ad.
- `tsc`, eslint on changed files, `next build`.

## 5. Rollout

- One commit on branch `seo-google` (from `724b83c`), pushed to `renta-v2` and `master`
  (fast-forward). Then: Vercel deploy success, crawl all sitemap URLs on renta.lk (expect
  200), re-run the audit against production.
- Afterwards the uncommitted reviews work in the main folder is rebased onto it (owner's
  data untouched).
- Google updates results on re-crawl (days to weeks); owner can "Request indexing" for key
  pages in Search Console.
