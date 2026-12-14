import test from "node:test";
import assert from "node:assert/strict";
import { isFreshFeed, observationSummary } from "../src/lib/api.ts";

const labels = { statusActual: "실적", statusForecast: "추정·전망" };
const actual = { status: "ACTUAL" };
const estimate = { status: "ESTIMATE_OR_FORECAST" };

test("a mixed year cannot inherit the first economy's status", () => {
  for (const rows of [[actual, estimate], [estimate, actual]]) {
    assert.equal(observationSummary(rows, labels), "실적 · 추정·전망");
  }
  assert.equal(observationSummary([actual, actual], labels), "실적");
  assert.equal(observationSummary([estimate], labels), "추정·전망");
  assert.equal(observationSummary([], labels), "");
});

test("company cache expires at the API interval, from the data timestamp", () => {
  const feed = { updatedAt: "2026-12-14T00:00:00Z", refreshIntervalMinutes: 15 };
  const start = Date.parse(feed.updatedAt);
  assert.equal(isFreshFeed(feed, start + 899999), true);
  assert.equal(isFreshFeed(feed, start + 900000), false);
  assert.equal(isFreshFeed({ ...feed, refreshIntervalMinutes: 1 }, start + 60000), false);
  assert.equal(isFreshFeed({ ...feed, updatedAt: "invalid" }, start), false);
  assert.equal(isFreshFeed(feed, start - 1), false);
});
