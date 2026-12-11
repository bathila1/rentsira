import { test } from "node:test";
import assert from "node:assert/strict";
import { jsonLdHtml } from "./json-ld.ts";

test("JSON-LD cannot close its script tag", () => {
  const data = { name: "</script x", review: "> <img src=x onerror=alert(1) x=", sep: "a\u2028b" };
  const html = jsonLdHtml(data);
  assert.equal(/[<>&\u2028\u2029]/.test(html), false, html);
  assert.deepEqual(JSON.parse(html), data);
});
