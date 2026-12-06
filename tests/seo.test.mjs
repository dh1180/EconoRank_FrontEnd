import test from "node:test";
import assert from "node:assert/strict";
import {
  buildAlternates,
  buildPageMetadata,
  serializeJsonLd,
  SEO_LOCALES,
} from "../src/lib/seo.ts";

test("buildAlternates emits canonical, x-default, and all popular locales", () => {
  const alt = buildAlternates("ko", "/companies");
  assert.equal(alt.canonical, "/ko/companies");
  assert.equal(alt.languages?.["x-default"], "/en/companies");
  assert.equal(alt.languages?.ko, "/ko/companies");
  assert.equal(alt.languages?.ja, "/ja/companies");
  assert.ok(SEO_LOCALES.length >= 10);
});

test("buildPageMetadata creates OpenGraph and Twitter cards with EconoRank branding", () => {
  const meta = buildPageMetadata({
    lang: "ko",
    path: "/countries/KOR",
    title: "대한민국 (KOR) · 국가 경제 현황",
    description: "대한민국 GDP 및 1인당 GDP 추이",
  });
  assert.equal(meta.openGraph?.siteName, "EconoRank");
  assert.ok(Array.isArray(meta.openGraph?.images) && meta.openGraph.images.length > 0);
  assert.equal(meta.twitter?.card, "summary_large_image");
  assert.equal(meta.alternates?.canonical, "/ko/countries/KOR");
});

test("serializeJsonLd escapes closing script angle brackets safely", () => {
  const out = serializeJsonLd({ name: "</script><script>alert(1)</script>" });
  assert.ok(!out.includes("</script>"));
  assert.ok(out.includes("\\u003c/script>"));
});

import {
  parseVsSlug,
  canonicalVsSlug,
  buildStagedSeoVsSlugs,
} from "../src/lib/matchups.ts";

test("parseVsSlug handles country-vs-country and company-vs-country tickers", () => {
  assert.deepEqual(parseVsSlug("kor-vs-jpn"), { leftRaw: "kor", rightRaw: "jpn" });
  assert.deepEqual(parseVsSlug("005930.KS-vs-KOR"), {
    leftRaw: "005930.KS",
    rightRaw: "KOR",
  });
  assert.equal(parseVsSlug("kor-vs-kor"), null);
  assert.equal(canonicalVsSlug("NVDA", "KOR"), "nvda-vs-kor");
  const staged = buildStagedSeoVsSlugs();
  assert.ok(staged.includes("usa-vs-chn"));
  assert.ok(staged.includes("jpn-vs-kor") || staged.includes("kor-vs-jpn"));
  assert.ok(staged.includes("nvda-vs-deu"));
});
