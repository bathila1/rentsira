import { test } from "node:test";
import assert from "node:assert/strict";
import { TITLE_MAX, DESC_MAX, rs, clip, factLine, adTitle, adDescription, categoryTitle, categoryDescription, hubTitle, hubDescription, businessTitle, businessDescription, mainPrice, rentLabel } from "./serp.ts";

const clean = (s) => {
  assert.equal(/undefined|null|NaN| {2}|· ·|^ | $|· \.|…\.|\.\./.test(s), false, `unclean: "${s}"`);
  return s;
};

test("rs formats rupees", () => {
  assert.equal(rs(3500), "Rs 3,500");
  assert.equal(rs(125000), "Rs 125,000");
});

test("clip cuts at a word and only adds … when it cut", () => {
  assert.equal(clip("Short title", 60), "Short title");
  const c = clip("Senavirathna Electrical and Sound solution best in town", 30);
  assert.ok(c.length <= 30, c);
  assert.ok(c.endsWith("…"), c);
  assert.equal(/\s…$/.test(c), false, c);
});

test("factLine drops lowest-priority facts but keeps the first two", () => {
  const facts = ["Rs 8,500/day", "Peradeniya, Kandy", "With driver", "5 seats", "Hybrid"];
  assert.equal(factLine(facts, "Call now."), "Rs 8,500/day · Peradeniya, Kandy · With driver · 5 seats · Hybrid. Call now.");
  const short = factLine(facts, "Call or WhatsApp the owner — no booking fee.", 70);
  assert.ok(short.length <= 70, short);
  assert.ok(short.startsWith("Rs 8,500/day · Peradeniya, Kandy"), short);
  assert.equal(factLine(["A", null, "", false, undefined, "B"], "Go."), "A · B. Go.");
});

test("vehicle ad: price and place first, under the limits", () => {
  const t = adTitle({ title: "Toyota Allion", district: "Kandy", price: 8500, wedding: false });
  assert.equal(t, "Toyota Allion for Rent in Kandy · Rs 8,500/day");
  const d = clean(adDescription({ kind: "vehicle", wedding: false, price: 8500, town: "Peradeniya", district: "Kandy", driver: "With driver", seats: 5, fuel: "Hybrid" }));
  assert.equal(d, "Rs 8,500/day · Peradeniya, Kandy · With driver · 5 seats · Hybrid. Call or WhatsApp the owner — no booking fee.");
  assert.ok(d.length <= DESC_MAX);
});

test("wedding ad says per package, never /day", () => {
  const t = adTitle({ title: "Toyota Allion", district: "Polonnaruwa", price: 25000, wedding: true });
  assert.equal(t, "Toyota Allion Wedding Car for Rent · Polonnaruwa · Rs 25,000");
  const d = clean(adDescription({ kind: "vehicle", wedding: true, price: 25000, district: "Polonnaruwa", driver: "With chauffeur", seats: 5 }));
  assert.ok(d.startsWith("Rs 25,000 per package · Polonnaruwa · With chauffeur"), d);
  assert.equal(/\/day/.test(t + d), false);
  assert.equal(adTitle({ title: "Wedding Benz", district: "Colombo", price: 30000, wedding: true }), "Wedding Benz for Rent · Colombo · Rs 30,000");
});

test("item ad and missing data read cleanly", () => {
  const d = clean(adDescription({ kind: "item", wedding: false, price: 18000, town: "Okkampitiya", district: "Moneragala", noun: "DJ equipment", delivery: true }));
  assert.equal(d, "Rs 18,000/day · Okkampitiya, Moneragala · DJ equipment · Delivery available. Call or WhatsApp the owner — no booking fee.");
  const bare = clean(adDescription({ kind: "item", wedding: false, price: null, town: null, district: "Galle", noun: "Tent", delivery: false }));
  assert.equal(bare, "Galle · Tent · Pick up. Call or WhatsApp the owner — no booking fee.");
  assert.equal(adTitle({ title: "Tent", district: "Galle", price: null, wedding: false }), "Tent for Rent in Galle");
});

test("long ad titles stay under 60 and keep the district", () => {
  const t = adTitle({ title: "Senavirathna Electrical & Sound solution", district: "Moneragala", price: 18000, wedding: false });
  assert.ok(t.length <= TITLE_MAX, t);
  assert.ok(t.includes("Moneragala"), t);
  const huge = adTitle({ title: "A".repeat(10) + " very long business name with many many extra words here", district: "Anuradhapura", price: 5000, wedding: false });
  assert.ok(huge.length <= TITLE_MAX, huge);
  assert.ok(huge.endsWith("Anuradhapura"), huge);
});

test("category pages: count, from-price, place; wedding has no /day", () => {
  assert.equal(categoryTitle({ noun: "Car", place: "Colombo", minRate: 3500, wedding: false }), "Car for Rent in Colombo · from Rs 3,500/day");
  assert.equal(categoryTitle({ noun: "Wedding car", place: "Sri Lanka", minRate: 25000, wedding: true }), "Wedding car for Rent in Sri Lanka · from Rs 25,000");
  assert.equal(categoryTitle({ noun: "Car", place: "Colombo", minRate: null, wedding: false }), "Car for Rent in Colombo");
  const d = clean(categoryDescription({ noun: "Car", plural: "Cars", place: "Colombo", count: 16, minRate: 3500, kind: "vehicle", wedding: false }));
  assert.equal(d, "16 cars · from Rs 3,500/day · Colombo · Direct from local owners. Call or WhatsApp owners — no booking fee.");
  assert.equal(categoryDescription({ noun: "Car", plural: "Cars", place: "Kandy", count: 1, minRate: 9000, kind: "vehicle", wedding: false }).startsWith("1 car · "), true);
  const zero = clean(categoryDescription({ noun: "Tent", plural: "Tents", place: "Galle", count: 0, minRate: null, kind: "item", wedding: false }));
  assert.equal(/\b0 /.test(zero), false, zero);
  assert.ok(zero.startsWith("Tents for rent in Galle"), zero);
  assert.equal(/Delivery|driver/i.test(zero), false, zero);
});

test("hub pages", () => {
  assert.equal(hubTitle({ noun: "Camping gear", minRate: 1500 }), "Camping gear for Rent in Sri Lanka · from Rs 1,500/day");
  assert.equal(hubTitle({ noun: "Camping gear", minRate: null }), "Camping gear for Rent in Sri Lanka");
  const d = clean(hubDescription({ examples: "Tents · Sleeping bags · Backpacks", count: 12 }));
  assert.equal(d, "12 ads · Tents · Sleeping bags · Backpacks. Call or WhatsApp owners — no booking fee.");
  const empty = clean(hubDescription({ examples: "Tents · Sleeping bags", count: 0 }));
  assert.equal(empty, "Tents · Sleeping bags. No ads yet — post yours free on renta.lk.");
});

test("business pages", () => {
  assert.equal(businessTitle({ name: "Lanka Tours", what: "Cars & Vans", place: "Kandy" }), "Lanka Tours · Cars & Vans for Rent in Kandy");
  const long = businessTitle({ name: "Senavirathna Electrical & Sound Solution Okkampitiya", what: "DJ equipment & Speakers", place: "Moneragala" });
  assert.ok(long.length <= TITLE_MAX, long);
  assert.ok(long.includes("Moneragala"), long);
  const d = clean(businessDescription({ count: 3, place: "Kandy", what: "Cars & Vans", tagline: "Family-run since 2010, clean cars and friendly drivers for every trip around the hill country and beyond." }));
  assert.ok(d.startsWith("3 ads · Kandy · Cars & Vans"), d);
  assert.ok(d.length <= DESC_MAX, d);
  assert.equal(clean(businessDescription({ count: 1, place: "Galle", what: "Tents", tagline: null })), "1 ad · Galle · Tents. Call or WhatsApp directly — no booking fee.");
});

test("audit fixes: count instead of price, and odd capitals kept", () => {
  assert.equal(categoryTitle({ noun: "Cold Sparks", place: "Colombo", minRate: null, wedding: false, count: 1 }), "Cold Sparks for Rent in Colombo · 1 ad");
  assert.equal(categoryTitle({ noun: "Tent", place: "Galle", minRate: null, wedding: false, count: 0 }), "Tent for Rent in Galle");
  const d = categoryDescription({ noun: "Wedding And Events Dj", plural: "Wedding And Events Djs", place: "Ratnapura", count: 1, minRate: 18000, kind: "item", wedding: false });
  assert.ok(d.startsWith("1 Wedding And Events Dj · "), d);
  assert.ok(categoryDescription({ noun: "Wedding car", plural: "Wedding cars", place: "Kandy", count: 2, minRate: null, kind: "vehicle", wedding: true }).startsWith("2 wedding cars · "));
});

test("main price follows the ad page's order: day, week, month, event", () => {
  assert.deepEqual(mainPrice({ dailyRate: null, eventRate: 3500, weeklyRate: 15000, monthlyRate: null, wedding: false }), { amount: 15000, unit: "week" });
  assert.deepEqual(mainPrice({ dailyRate: null, eventRate: 3500, weeklyRate: null, monthlyRate: 40000, wedding: false }), { amount: 40000, unit: "month" });
});

test("main price: single rates and wedding package", () => {
  assert.deepEqual(mainPrice({ dailyRate: 5000, eventRate: 9000, weeklyRate: 30000, monthlyRate: null, wedding: false }), { amount: 5000, unit: "day" });
  assert.deepEqual(mainPrice({ dailyRate: null, eventRate: 70000, weeklyRate: null, monthlyRate: null, wedding: false }), { amount: 70000, unit: "event" });
  assert.deepEqual(mainPrice({ dailyRate: null, eventRate: null, weeklyRate: 15000, monthlyRate: 50000, wedding: false }), { amount: 15000, unit: "week" });
  assert.deepEqual(mainPrice({ dailyRate: null, weeklyRate: null, monthlyRate: 50000, wedding: false }), { amount: 50000, unit: "month" });
  assert.deepEqual(mainPrice({ dailyRate: 25000, weeklyRate: null, monthlyRate: null, wedding: true }), { amount: 25000, unit: "package" });
  assert.equal(mainPrice({ dailyRate: null, eventRate: null, weeklyRate: null, monthlyRate: null, wedding: false }), null);
});

test("event and weekly prices show in Google title and description", () => {
  assert.equal(adTitle({ title: "PA system", district: "Colombo", price: 70000, unit: "event", wedding: false }), "PA system for Rent in Colombo · Rs 70,000/event");
  const d = clean(adDescription({ kind: "item", wedding: false, price: 15000, unit: "week", town: "Bentota", district: "Galle", noun: "Split AC", delivery: true }));
  assert.ok(d.startsWith("Rs 15,000/week · Bentota, Galle · Split AC"), d);
});

test("nouns that already say 'rentals' don't get 'for Rent' again", () => {
  assert.equal(clean(hubTitle({ noun: "Unique rentals", minRate: null })), "Unique rentals in Sri Lanka");
  assert.equal(clean(hubTitle({ noun: "Unique rentals", minRate: 2000 })), "Unique rentals in Sri Lanka · from Rs 2,000/day");
  assert.equal(clean(businessTitle({ name: "AKILA", what: "Rentals", place: "Colombo" })), "AKILA · Rentals in Colombo");
  assert.equal(clean(categoryTitle({ noun: "Party rental", place: "Galle", minRate: null, wedding: false })), "Party rental in Galle");
  assert.equal(hubTitle({ noun: "Camping gear", minRate: null }), "Camping gear for Rent in Sri Lanka");
});

test("rentLabel skips 'for rent' after a name that already says rentals", () => {
  assert.equal(rentLabel("Unique Rentals"), "Unique Rentals");
  assert.equal(rentLabel("Camping Gear"), "Camping Gear for rent");
  assert.equal(rentLabel("Unique Rentals", " across Sri Lanka"), "Unique Rentals across Sri Lanka");
  assert.equal(rentLabel("Camping Gear", " across Sri Lanka"), "Camping Gear for rent across Sri Lanka");
});
