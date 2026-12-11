import { test } from "node:test";
import assert from "node:assert/strict";
import { checkComment, checkReply, displayName, isValidRating, summarize, COMMENT_MAX } from "./review-rules.ts";

test("ratings 1-5 integers only", () => {
  for (const n of [1, 2, 3, 4, 5]) assert.equal(isValidRating(n), true);
  for (const n of [0, 6, 2.5, "4", null, undefined, NaN]) assert.equal(isValidRating(n), false);
});

test("display name is first name + last initial", () => {
  assert.equal(displayName("Nimal Perera"), "Nimal P.");
  assert.equal(displayName("  nimal   kumara  perera "), "nimal P.");
  assert.equal(displayName("Nimal"), "Nimal");
  assert.equal(displayName(""), "Customer");
  assert.equal(displayName(null), "Customer");
});

test("empty comment is allowed and becomes null", () => {
  assert.deepEqual(checkComment(""), { ok: true, text: null });
  assert.deepEqual(checkComment("   \n "), { ok: true, text: null });
});

test("normal English, Sinhala, Tamil and prices pass", () => {
  for (const s of ["Great car, clean and on time!", "ඉතා හොඳ සේවාවක්", "மிகவும் நல்ல சேவை", "Paid Rs 15,000 for 2 days, worth it", "Good good good", "Nice car.Me and my family loved it"]) {
    const r = checkComment(s);
    assert.equal(r.ok, true, s);
  }
});

test("too long comment is rejected", () => {
  assert.equal(checkComment("a".repeat(COMMENT_MAX + 1)).ok, false);
  assert.equal(checkComment("a".repeat(COMMENT_MAX)).ok, true);
});

test("links are rejected", () => {
  for (const s of ["visit www.cheapcars.lk", "https://x.com/a", "call me at bestrent.com now"]) assert.equal(checkComment(s).ok, false, s);
});

test("phone numbers are rejected", () => {
  for (const s of ["call 0771234567", "077 123 4567 anytime", "+94 77-123-4567"]) assert.equal(checkComment(s).ok, false, s);
});

test("bad words are rejected, including disguised ones", () => {
  for (const s of ["what a fucking mess", "owner is a pakaya", "SH1T service", "huththa", "fuuuck this"]) assert.equal(checkComment(s).ok, false, s);
});

test("tags and control characters are stripped", () => {
  assert.deepEqual(checkComment("<b>Nice</b> car\u0007"), { ok: true, text: "Nice car" });
});

test("reply: empty clears, long rejected, filters apply", () => {
  assert.deepEqual(checkReply(""), { ok: true, text: null });
  assert.equal(checkReply("a".repeat(301)).ok, false);
  assert.equal(checkReply("Thanks! Call 0771234567").ok, false);
  assert.deepEqual(checkReply("Thank you for renting!"), { ok: true, text: "Thank you for renting!" });
});

test("summary", () => {
  assert.deepEqual(summarize([]), { count: 0, average: 0 });
  assert.deepEqual(summarize([5, 4, 4]), { count: 3, average: 4.3 });
  assert.deepEqual(summarize([5]), { count: 1, average: 5 });
});

// Final review fixes
test("ordinary rental words and numbers pass the filter", () => {
  for (const s of [
    "We stayed 3 nights, great overnight trip",
    "Night drive to Kandy was smooth",
    "Paid 15000-18000 per day",
    "Rented 12.12.2026 - 15.12.2026",
    "From 07-12-2026 - 10-12-2026, no issues",
  ]) assert.equal(checkComment(s).ok, true, s);
});

test("disguised slurs and phones are still caught", () => {
  for (const s of ["n1gga", "niiggger", "fuuuck", "Call 077 123 4567", "+94 77 123 4567", "011 234 5678", "77-123-4567"]) assert.equal(checkComment(s).ok, false, s);
});

test("display name never splits an emoji", () => {
  const n = displayName("Nimal \u{1F600}Perera");
  assert.equal(n, "Nimal \u{1F600}.");
  assert.equal(n.isWellFormed(), true);
  assert.equal(displayName("\u{1F600}".repeat(40)).isWellFormed(), true);
});
