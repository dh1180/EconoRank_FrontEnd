import AdFit from "@/components/AdFit";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import {
  api,
  metricAmount,
  metricUnit,
  isRateMetric,
  comparisonCodes,
  integer,
  metrics,
  type Country,
  type Observation,
} from "@/lib/api";
import { isLocale, dictionary } from "@/lib/i18n";
import { buildPageMetadata, siteOrigin } from "@/lib/seo";
import { countryName } from "@/lib/geography";
import { COMPARE_COLORS } from "@/lib/palette";
import CountrySelector from "@/components/CountrySelector";
import CountryFlag from "@/components/CountryFlag";
import CompareLineChart from "@/components/CompareLineChart";
import YearSelect from "@/components/YearSelect";
import Provenance, { statusName, editionName } from "@/components/Provenance";
import JsonLd from "@/components/JsonLd";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const loc = isLocale(lang) ? lang : "en";
  const t = dictionary(loc);
  return buildPageMetadata({
    lang: loc,
    path: "/compare",
    title: `${t.compare} · ${t.gdp}, ${t.gdppc}, ${t.ppp}`,
    description: t.compareIntro,
    keywords: [t.compare, t.gdp, t.gdppc, t.ppp, "IMF WEO", "EconoRank"],
  });
}

export default async function Compare({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = dictionary(lang),
    q = await searchParams;
  const en = dictionary("en");
  const raw = q.country,
    selected = comparisonCodes(
      raw === undefined
        ? ["USA", "CHN", "DEU", "JPN"]
        : Array.isArray(raw)
          ? raw
          : [raw],
    );
  let year =
    typeof q.year === "string"
      ? integer(q.year, new Date().getUTCFullYear(), 1960, 2100)
      : undefined;
  let countries: Country[] = [],
    items: Observation[] = [],
    seriesItems: Observation[] = [],
    years: number[] = [],
    failed = false;
  try {
    [countries, years] = await Promise.all([
      api<Country[]>("/countries"),
      api<number[]>("/years?indicator=gdp&source=imf"),
    ]);
    if (selected.length >= 2 && selected.length <= 5) {
      const [data, seriesData] = await Promise.all([
        api<{ year: number; items: Observation[] }>(
          `/compare?countries=${selected.join(",")}&source=imf${year ? `&year=${year}` : ""}`,
        ),
        api<{ countries: string[]; items: Observation[] }>(
          `/compare/series?countries=${selected.join(",")}&source=imf`,
        ),
      ]);
      year = data.year;
      items = data.items;
      seriesItems = seriesData.items;
    }
  } catch {
    failed = true;
  }
  const chosen = selected
    .map((code) => countries.find((c) => c.code === code))
    .filter((c): c is Country => !!c);

  const presets: { label: string; codes: string[] }[] = [
    { label: t.presetTop5, codes: ["USA", "CHN", "DEU", "JPN", "IND"] },
    { label: t.presetEastAsia, codes: ["KOR", "USA", "JPN", "CHN"] },
    { label: t.presetEu4, codes: ["DEU", "FRA", "ITA", "ESP"] },
    { label: t.presetNordics, codes: ["NOR", "SWE", "DNK", "FIN"] },
    { label: t.presetAsean, codes: ["IDN", "SGP", "THA", "VNM"] },
    { label: t.presetBrics, codes: ["CHN", "IND", "BRA", "RUS", "ZAF"] },
  ];

  const origin = siteOrigin();
  const compareJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "EconoRank", item: `${origin}/${lang}` },
      { "@type": "ListItem", position: 2, name: t.compare, item: `${origin}/${lang}/compare` },
    ],
  };

  return (
    <>
      <JsonLd data={compareJsonLd} />
      <section className="page-heading">
        <p className="eyebrow">{t.countryComparisonEyebrow}</p>
        <h1>{t.compareTitle}</h1>
        <p className="lead">{t.compareIntro}</p>
        <div className="preset-bar" aria-label={t.quickPresets}>
          <span className="preset-label">{t.quickPresets}</span>
          {presets.map((p) => {
            const qs = p.codes.map((c) => `country=${c}`).join("&");
            const active =
              p.codes.length === selected.length &&
              p.codes.every((c) => selected.includes(c));
            return (
              <Link
                key={p.label}
                scroll={false}
                href={`/${lang}/compare?${qs}${year ? `&year=${year}` : ""}`}
                className={`preset-pill ${active ? "active" : ""}`}
              >
                {p.label}
              </Link>
            );
          })}
        </div>
      </section>

      <div className="compare-layout">
        <form className="panel selection">
          <div className="selection-heading">
            <h2>{t.choose}</h2>
            <span>2–5</span>
          </div>
          <div className="selection-top-row">
            <YearSelect id="compare-year" label={t.year} year={year} years={years} />
            <button className="button selection-apply-btn" type="submit">
              {t.apply}
            </button>
          </div>
          <div className="selection-body" role="group" aria-label={t.country}>
            <CountrySelector
              key={selected.join(",")}
              countries={countries}
              initial={selected}
              lang={lang}
            />
          </div>
        </form>

        <section className="comparison-results" aria-live="polite">
          <div className="panel comparison-summary">
            <div>
              <p className="eyebrow">{t.activeComparison}</p>
              <h2>
                {year ?? "—"}
                <span>
                  {lang === "ko" || lang === "ja" || lang === "zh" ? "" : " "}
                  {t.economicOverview}
                </span>
              </h2>
            </div>
            <div className="country-legend">
              {chosen.map((c, i) => (
                <Link
                  key={c.code}
                  href={`/${lang}/countries/${c.code}`}
                  className="legend-pill"
                >
                  <i
                    style={{
                      background: COMPARE_COLORS[i % COMPARE_COLORS.length],
                    }}
                  />
                  <CountryFlag code={c.code} size="sm" />
                  <span>{countryName(c.code, c.name, lang)}</span>
                  <small>{c.code}</small>
                </Link>
              ))}
            </div>
          </div>

          {failed ? (
            <p className="notice" role="alert">
              {t.unavailable}
            </p>
          ) : selected.length < 2 || selected.length > 5 ? (
            <p className="notice">{t.compareIntro}</p>
          ) : (
            <>
              <CompareLineChart
                key={chosen.map((c) => c.code).join(",")}
                countries={chosen}
                observations={seriesItems}
                lang={lang}
              />
              {metrics.map((metric) => {
              const values = items.filter((i) => i.indicator === metric);
              const first = values[0];
              // Align all bars in a card to one zero point, including contractions.
              const min = Math.min(0, ...values.map((item) => item.value));
              const max = Math.max(0, ...values.map((item) => item.value));
              const span = max - min || 1;
              const zero = (-min / span) * 100;
              return (
                <article className="panel comparison-card" key={metric}>
                  <div className="section-head">
                    <div>
                      <p className="metric-caption">
                        {en[metric].toUpperCase()}
                      </p>
                      <h2>{t[metric]}</h2>
                    </div>
                    <span className="unit-badge">
                      {[year, metricUnit(metric)].filter(Boolean).join(" · ")}
                    </span>
                  </div>
                  <div className="comparison-rows">
                    {chosen.map((c, i) => {
                      const item = values.find((v) => v.code === c.code);
                      const value = item?.value ?? 0;
                      const ratio = !isRateMetric(metric) && max > 0
                        ? Math.round((value / max) * 100)
                        : null;
                      const barColor =
                        COMPARE_COLORS[i % COMPARE_COLORS.length];
                      return (
                        <div key={c.code} className="comparison-row">
                          <div className="comparison-row-top">
                            <Link
                              className="comparison-country"
                              href={`/${lang}/countries/${c.code}`}
                            >
                              <i
                                className="row-dot"
                                style={{ background: barColor }}
                                aria-hidden="true"
                              />
                              <CountryFlag code={c.code} size="sm" />
                              <span className="country-code">{c.code}</span>
                              <span>{countryName(c.code, c.name, lang)}</span>
                            </Link>
                            <div className="comparison-value">
                              <strong>
                                {metricAmount(item?.value, metric, lang)}
                              </strong>
                              <small
                                className={
                                  item
                                    ? `value-status ${item.status === "ACTUAL" ? "actual" : "forecast"}`
                                    : "value-status"
                                }
                              >
                                {item
                                  ? statusName(item.status, lang) + (ratio === null ? "" : ` · ${ratio === 0 && value > 0 ? "<1" : ratio}%`)
                                  : t.missing}
                              </small>
                            </div>
                          </div>
                          <div className="comparison-bar" dir="ltr" aria-hidden="true" style={{ position: "relative" }}>
                            {min < 0 && (
                              <i style={{ position: "absolute", insetBlock: 0, left: `min(${zero}%, 100% - 1px)`, borderLeft: "1px solid var(--muted)" }} />
                            )}
                            <span
                              style={{
                                marginLeft: `${((Math.min(value, 0) - min) / span) * 100}%`,
                                width: `${(Math.abs(value) / span) * 100}%`,
                                background: barColor,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="comparison-source">
                    {first ? (
                      <>
                        <a
                          href={first.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {first.source} ↗
                        </a>
                        <span>{editionName(first, lang)}</span>
                      </>
                    ) : (
                      <span>{t.noObsForYear}</span>
                    )}
                  </div>
                </article>
              );
            })}
            </>
          )}
        </section>
      </div>
      <Provenance items={items} lang={lang} />
      {!failed && items.length > 0 && <AdFit placement="content" lang={lang} />}
    </>
  );
}
