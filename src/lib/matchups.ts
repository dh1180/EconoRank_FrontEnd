export const TOP_ECONOMY_CODES = [
  "USA", "CHN", "DEU", "JPN", "IND", "GBR", "FRA", "ITA", "BRA", "CAN",
  "KOR", "RUS", "AUS", "ESP", "MEX", "IDN", "NLD", "SAU", "TUR", "CHE",
  "TWN", "POL", "SGP", "VNM", "SWE", "BEL", "NOR", "ARG", "THA", "ARE",
] as const;

export const FEATURED_COMPANY_VS_COUNTRY: { symbol: string; country: string }[] = [
  { symbol: "NVDA", country: "KOR" },
  { symbol: "NVDA", country: "JPN" },
  { symbol: "NVDA", country: "DEU" },
  { symbol: "AAPL", country: "KOR" },
  { symbol: "AAPL", country: "FRA" },
  { symbol: "AAPL", country: "ITA" },
  { symbol: "MSFT", country: "GBR" },
  { symbol: "MSFT", country: "CAN" },
  { symbol: "AMZN", country: "BRA" },
  { symbol: "GOOG", country: "AUS" },
  { symbol: "TSM", country: "TWN" },
  { symbol: "005930.KS", country: "KOR" },
  { symbol: "005930.KS", country: "VNM" },
  { symbol: "000660.KS", country: "SGP" },
  { symbol: "7203.T", country: "THA" },
];

export const RIVAL_PRESETS: Record<string, string[]> = {
  KOR: ["JPN", "TWN", "DEU", "USA", "CHN", "AUS", "CAN", "ITA"],
  JPN: ["KOR", "DEU", "IND", "CHN", "USA", "GBR", "FRA", "TWN"],
  USA: ["CHN", "DEU", "JPN", "IND", "GBR", "KOR", "CAN", "MEX"],
  CHN: ["USA", "IND", "JPN", "DEU", "KOR", "RUS", "VNM", "IDN"],
  DEU: ["JPN", "GBR", "FRA", "USA", "IND", "ITA", "KOR", "CHE"],
  IND: ["CHN", "JPN", "DEU", "GBR", "USA", "IDN", "BRA", "KOR"],
  TWN: ["KOR", "SGP", "JPN", "CHN", "NLD", "CHE", "MYS", "VNM"],
  GBR: ["FRA", "DEU", "IND", "ITA", "CAN", "JPN", "USA", "ESP"],
  FRA: ["GBR", "DEU", "ITA", "ESP", "JPN", "KOR", "CAN", "BRA"],
};

export function rivalCountriesFor(code: string): string[] {
  if (RIVAL_PRESETS[code]) return RIVAL_PRESETS[code];
  return TOP_ECONOMY_CODES.filter((c) => c !== code).slice(0, 8);
}

export function canonicalVsSlug(left: string, right: string): string {
  return `${left.toLowerCase()}-vs-${right.toLowerCase()}`;
}

export function parseVsSlug(slug: string): { leftRaw: string; rightRaw: string } | null {
  if (!slug) return null;
  const decoded = decodeURIComponent(slug).trim();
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
