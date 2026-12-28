import test from "node:test";
import assert from "node:assert/strict";
import { combinedScale, companyKey, canonicalVsSlug, parseVsSlug } from "../src/lib/matchups.ts";

test("the combined top 100 includes eligible companies below market cap rank 40", () => {
  const companies = Array.from({length: 100}, (_, i) => ({ value: 200 - 2*i, rank: i+1 }));
  const economies = Array.from({length: 120}, (_, i) => ({ value: 199 - 2*i }));
  const result = combinedScale(economies, companies);
  assert.equal(result.length, 100);
  assert.equal(result[98].rank, 50);
  assert.equal(result[99].value, 101);
  assert.deepEqual(combinedScale(economies, companies.slice(0, 40)), []);
  assert.deepEqual(combinedScale([], companies), []);
});

test("an overlapping ticker remains distinct from a country when swapping", () => {
  const ticker = companyKey("ABC", new Set(["ABC"]));
  assert.deepEqual(parseVsSlug(canonicalVsSlug(ticker, "ABC")), { leftRaw: "co-abc", rightRaw: "abc" });
  assert.deepEqual(parseVsSlug(canonicalVsSlug("ABC", ticker)), { leftRaw: "abc", rightRaw: "co-abc" });
  assert.equal(companyKey("BRK-B", new Set()), "BRK-B");
  assert.equal(parseVsSlug("usa-vs-USA"), null);
  assert.equal(parseVsSlug("usa-vs-%"), null);
});
