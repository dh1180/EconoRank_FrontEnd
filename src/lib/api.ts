export type Country = { code: string; name: string; region: string };
export type Observation = Country & {
  indicator: string;
  year: number;
  value: number;
  unit: string;
  sourceUrl: string;
  retrievedAt: string;
  provider: "imf";
  source: string;
  publishedAt: string;
  edition: string;
  status: "ACTUAL" | "ESTIMATE_OR_FORECAST";
};
export type Ranking = Observation & { rank: number };
export type RankingPage = {
  items: Ranking[];
  page: number;
  size: number;
  total: number;
  indicator: string;
  year: number;
  source: string;
  provider: "imf";
};
export type Company = {
  rank: number;
  name: string;
  symbol: string;
  marketCap: number;
  priceUsd: number;
  country: string;
  countryCode: string;
  exchange: string;
  region?: string;
};
export type ExchangeSummary = {
  code: string;
  count: number;
  totalMarketCap: number;
};
export type CompanyFeed = {
  items: Company[];
  total: number;
  exchangeTotal?: number;
  exchanges?: ExchangeSummary[];
  regions?: ExchangeSummary[];
  updatedAt: string;
  refreshIntervalMinutes: number;
  source: string;
  sourceUrl: string;
};
export const metrics = [
  "gdp",
  "gdppc",
  "ppp",
  "ppppc",
  "growth",
  "inflation",
  "debt",
  "unemployment",
  "pop",
] as const;
export type Metric = (typeof metrics)[number];
export const coreMetrics = ["gdp", "gdppc", "ppp", "ppppc", "pop"] as const;
export const rateMetrics = ["growth", "inflation", "debt", "unemployment"] as const;
export function isRateMetric(m: Metric): boolean {
  return m === "growth" || m === "inflation" || m === "debt" || m === "unemployment";
}
export function metricUnit(m: Metric): string {
  if (m === "ppp" || m === "ppppc") return "Int$";
  if (m === "gdp" || m === "gdppc") return "US$";
  if (m === "debt") return "% of GDP";
  if (m === "growth" || m === "inflation" || m === "unemployment") return "%";
  return "";
}
export function isFreshFeed(
  feed: Pick<CompanyFeed, "updatedAt" | "refreshIntervalMinutes">,
  now = Date.now(),
) {
  const age = now - Date.parse(feed.updatedAt);
  return age >= 0 && age < feed.refreshIntervalMinutes * 60_000;
}

export function observationSummary(rows: { status: string }[], labels: {
  statusActual: string;
  statusForecast: string;
}) {
  const actual = rows.some((row) => row.status === "ACTUAL");
  const projected = rows.some((row) => row.status === "ESTIMATE_OR_FORECAST");
  return [actual && labels.statusActual, projected && labels.statusForecast]
    .filter(Boolean).join(" · ");
}

export function metricOf(value: string | undefined): Metric {
  return metrics.find((m) => m === value) || "gdp";
}
export function integer(
  value: string | undefined,
  fallback: number,
  min: number,
  max: number,
) {
  const n = Number(value);
  return value !== undefined && Number.isInteger(n) && n >= min && n <= max
    ? n
    : fallback;
}
export async function api<T>(path: string): Promise<T> {
  const response = await fetch(
    `${process.env.API_BASE_URL || "http://127.0.0.1:8080"}/api${path}`,
    { cache: "no-store", signal: AbortSignal.timeout(10000) },
  );
  if (!response.ok) throw new Error(`API returned ${response.status}`);
  return response.json() as Promise<T>;
}
function numberLocale(locale: string) {
  if (locale === "ko") return "ko-KR";
  if (locale === "en") return "en-US";
  return locale;
}
export function amount(value: number | undefined, locale: string) {
  if (value === undefined || !Number.isFinite(value)) return "—";
  try {
    return new Intl.NumberFormat(numberLocale(locale), {
      notation: "compact",
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return new Intl.NumberFormat("en-US", {
      notation: "compact",
      maximumFractionDigits: 2,
    }).format(value);
  }
}
export function metricAmount(
  value: number | undefined,
  metric: Metric,
  locale: string,
) {
  if (value === undefined || !Number.isFinite(value)) return "—";
  if (metric === "growth" || metric === "inflation") {
    const sign = value > 0 ? "+" : "";
    return `${sign}${value.toFixed(1)}%`;
  }
  if (metric === "debt" || metric === "unemployment") {
    return `${value.toFixed(1)}%`;
  }
  if (metric === "pop") {
    const c = amount(value, locale);
    if (locale === "ko") return `${c}명`;
    if (locale === "ja") return `${c}人`;
    return c;
  }
  if (metric === "gdppc" || metric === "ppppc") {
    try {
      return new Intl.NumberFormat(numberLocale(locale), {
        maximumFractionDigits: 0,
      }).format(value);
    } catch {
      return new Intl.NumberFormat("en-US", {
        maximumFractionDigits: 0,
      }).format(value);
    }
  }
  return amount(value, locale);
}
export function fullAmount(value: number, locale: string) {
  try {
    return new Intl.NumberFormat(numberLocale(locale), {
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return new Intl.NumberFormat("en-US", {
      maximumFractionDigits: 0,
    }).format(value);
  }
}
export function comparisonCodes(values: string[]) {
  return [...new Set(values)].filter((c) => /^[A-Z]{3}$/.test(c));
}
