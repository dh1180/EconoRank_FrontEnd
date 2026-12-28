export const TOP_ECONOMY_CODES = [
  "USA", "CHN", "DEU", "JPN", "IND", "GBR", "FRA", "ITA", "BRA", "CAN",
  "KOR", "RUS", "AUS", "ESP", "MEX", "IDN", "NLD", "SAU", "TUR", "CHE",
  "TWN", "POL", "SGP", "VNM", "SWE", "BEL", "NOR", "ARG", "THA", "ARE",
] as const;

export const FEATURED_COMPANY_VS_COUNTRY: { symbol: string; country: string }[] = [
  { symbol: "NVDA", country: "DEU" },
  { symbol: "NVDA", country: "JPN" },
  { symbol: "AAPL", country: "FRA" },
  { symbol: "AAPL", country: "GBR" },
  { symbol: "MSFT", country: "GBR" },
  { symbol: "MSFT", country: "ITA" },
  { symbol: "AMZN", country: "CAN" },
  { symbol: "GOOG", country: "BRA" },
  { symbol: "META", country: "AUS" },
  { symbol: "TSM", country: "ESP" },
  { symbol: "AVGO", country: "NLD" },
  { symbol: "TSLA", country: "CHE" },
  { symbol: "BRK-B", country: "SAU" },
  { symbol: "WMT", country: "POL" },
  { symbol: "NVDA", country: "KOR" },
];

export const RIVAL_PRESETS: Record<string, string[]> = {
  USA: ["CHN", "DEU", "JPN", "IND", "GBR", "FRA", "CAN", "MEX"],
  CHN: ["USA", "IND", "JPN", "DEU", "GBR", "RUS", "BRA", "IDN"],
  DEU: ["JPN", "GBR", "FRA", "USA", "IND", "ITA", "ESP", "CHE"],
  JPN: ["DEU", "IND", "CHN", "USA", "GBR", "FRA", "KOR", "CAN"],
  IND: ["CHN", "JPN", "DEU", "GBR", "USA", "IDN", "BRA", "FRA"],
  GBR: ["FRA", "DEU", "IND", "ITA", "CAN", "JPN", "USA", "ESP"],
  FRA: ["GBR", "DEU", "ITA", "ESP", "JPN", "CAN", "USA", "NLD"],
  KOR: ["JPN", "TWN", "ITA", "CAN", "AUS", "ESP", "DEU", "USA"],
  TWN: ["SGP", "KOR", "JPN", "NLD", "CHE", "MYS", "VNM", "POL"],
};

export function rivalCountriesFor(code: string): string[] {
  if (RIVAL_PRESETS[code]) return RIVAL_PRESETS[code];
  return TOP_ECONOMY_CODES.filter((c) => c !== code).slice(0, 8);
}

// A ticker may also be an ISO country code. The resolver checks countries first.
export function companyKey(symbol: string, codes: ReadonlySet<string>) {
  return codes.has(symbol.toUpperCase()) ? `co-${symbol}` : symbol;
}

/** Neither source needs more than its own top N to compute the joint top N. */
export const SCALE_LIMIT = 100;

export function combinedScale<C extends { value: number }, B extends { value: number }>(
  countries: C[], companies: B[],
): (C | B)[] {
  if (!countries.length || companies.length < SCALE_LIMIT) return [];
  return [...countries, ...companies].sort((a, b) => b.value - a.value).slice(0, SCALE_LIMIT);
}

export function canonicalVsSlug(left: string, right: string): string {
  return `${left.toLowerCase()}-vs-${right.toLowerCase()}`;
}

export function parseVsSlug(slug: string): { leftRaw: string; rightRaw: string } | null {
  if (!slug) return null;
  let decoded: string;
  try {
    decoded = decodeURIComponent(slug).trim();
  } catch {
    return null;
  }
  const idx = decoded.toLowerCase().indexOf("-vs-");
  if (idx <= 0 || idx + 4 >= decoded.length) return null;
  const leftRaw = decoded.slice(0, idx).trim();
  const rightRaw = decoded.slice(idx + 4).trim();
  if (
    !/^[A-Za-z0-9.\-^]{1,24}$/.test(leftRaw) ||
    !/^[A-Za-z0-9.\-^]{1,24}$/.test(rightRaw)
  ) {
    return null;
  }
  if (leftRaw.toLowerCase() === rightRaw.toLowerCase()) return null;
  return { leftRaw, rightRaw };
}

/** Curated high-search-intent slugs (~160 slugs × 3 locales = ~480 URLs for Tier-1 sitemap). */
export function buildStagedSeoVsSlugs(): string[] {
  const slugs = new Set<string>();
  const tier1Countries = TOP_ECONOMY_CODES.slice(0, 17); // 17 * 16 / 2 = 136 top country pairs
  for (let i = 0; i < tier1Countries.length; i++) {
    for (let j = i + 1; j < tier1Countries.length; j++) {
      slugs.add(canonicalVsSlug(tier1Countries[i], tier1Countries[j]));
    }
  }
  for (const item of FEATURED_COMPANY_VS_COUNTRY) {
    slugs.add(canonicalVsSlug(item.symbol, item.country));
  }
  return [...slugs];
}
