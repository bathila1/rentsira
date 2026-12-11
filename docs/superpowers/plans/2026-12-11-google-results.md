# Google-first pages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Short, fact-line Google titles/descriptions on every public page, correct rich data, and sectioned on-page copy.

**Architecture:** One pure module `lib/serp.ts` builds every title and description under fixed length limits; pages call it from `generateMetadata`/`metadata`. A small server component renders "At a glance" + "How to rent" lists. No new queries, no URL or DB changes.

**Tech Stack:** Next.js 16 App Router, TypeScript, Node 24 `node --test` (native TS stripping), Tailwind v4.

**Spec:** `docs/superpowers/specs/2026-12-11-google-results-design.md`

## Global Constraints

- Title ≤ 60 characters, description ≤ 155. No "| renta.lk" suffix. Never "undefined"/"null"/"NaN"/double spaces.
- Fact separator " · ". Price and place are the first two facts and are never dropped.
- Wedding prices are "per package" / "from Rs X" — never "/day".
- Only real facts from data the page already loads; visible on the page too.
- No URL changes, no DB changes, no new dependencies. Work only in worktree `sira-seo` (branch `seo-google` from `724b83c`).
- Push only after all checks pass: `git push origin seo-google:renta-v2 && git push origin seo-google:master`. Commit ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. Ads with no price, no town, no seats/fuel → description still reads cleanly (no dangling " · ", no "Rs null").
2. Very long ad titles (80+ chars, e.g. business-style names) → title ≤ 60, keeps district, cut at a word.
3. Ad titles that already say "wedding" → no "Wedding Car Wedding Car".
4. Categories/hubs with 0 ads → no "0 cars", still a useful description.
5. Home heading: server HTML must not contain the run-together rotating words; no hydration mismatch.

---

### Task 1: `lib/serp.ts` snippet builder

**Files:** Create `lib/serp.ts`, `lib/serp.test.mjs`; Modify `package.json` (`test` script adds `lib/serp.test.mjs` if present in this branch; else creates the script).

**Produces:**
- `TITLE_MAX = 60`, `DESC_MAX = 155`, `rs(n: number): string` ("Rs 3,500").
- `clip(text: string, max: number): string`
- `factLine(facts: (string | null | undefined | false)[], cta: string, max?: number, keep?: number): string`
- `adTitle(a: { title: string; district: string; price: number | null; wedding: boolean }): string`
- `adDescription(a: { kind: "vehicle" | "item"; wedding: boolean; price: number | null; town?: string | null; district: string; driver?: string | null; seats?: number | null; fuel?: string | null; noun?: string; delivery?: boolean }): string`
- `categoryTitle(c: { noun: string; place: string; minRate: number | null; wedding: boolean }): string`
- `categoryDescription(c: { noun: string; plural: string; place: string; count: number; minRate: number | null; kind: "vehicle" | "item"; wedding: boolean }): string`
- `hubTitle(s: { noun: string; minRate: number | null }): string`
- `hubDescription(s: { examples: string; count: number }): string`

Steps: write tests (limits, fact order/dropping, wedding wording, no-price, 0-count, long title, "wedding" in title, no "undefined") → run, see fail (module missing) → implement → run, pass.

### Task 2: Ad pages

**Files:** Modify `app/(site)/[category]/[district]/[listing]/page.tsx` (generateMetadata), `utils/seo.ts` (`listingJsonLd`: wedding → `priceSpecification.unitText: "package"`, no `unitCode`).
Consumes Task 1 `adTitle`, `adDescription`; driver text from `driverLabel(l.driverMode, wedding)`.

### Task 3: Category, district and hub metadata + FAQ answers

**Files:** Modify `lib/content.ts` (`pageTitle`, `pageDescription`, `sectionTitle`, `sectionDescription` delegate to serp; every FAQ answer ≤ 140 chars).
Test: `lib/content` imports server code, so FAQ length is checked by the Task 6 audit, not unit tests.

### Task 4: On-page sections

**Files:** Create `components/site/Glance.tsx` (server: `facts: string[]`, `steps: string[]`, `title?`), Modify `components/site/CatalogPage.tsx` (replace intro + guide paragraphs with Glance; keep FAQ), `components/site/SectionPage.tsx` (Glance before Questions; empty hub shows related sections with ads).
Facts built from values the pages already have (count, minRate, place, districts with ads).

### Task 5: Home, static and business pages

**Files:** Modify `app/(site)/page.tsx` (metadata; visible headline becomes `aria-hidden` `<p>`, `<h1 className="sr-only">`), `components/site/RotatingWord.tsx` (server/first render shows only the first word; other words mount after hydration), `app/(site)/layout.tsx` (default title), `app/(site)/get-started/page.tsx`, `app/(site)/b/[slug]/page.tsx`, legal pages if over limits.

### Task 6: Verification

- `npm test`, `npx tsc --noEmit`, eslint on changed files, `npx next build`.
- Audit script over every local sitemap URL: title ≤ 60, description ≤ 155, unique titles, one `<h1>`, JSON-LD parses, no "undefined".
- Phone screenshots: home, category, district, hub (ads / empty), vehicle ad, wedding ad, item ad.

### Task 7: Ship

Final whole-branch review (fresh reviewer). Commit, push to both branches, wait for Vercel success, crawl renta.lk sitemap (200s), re-run audit on production. Then bring the main folder's uncommitted reviews work onto the new commit.
