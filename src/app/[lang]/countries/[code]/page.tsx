import AdFit from "@/components/AdFit";
import { countryName, regionName } from "@/lib/geography";
import Provenance, { statusName } from "@/components/Provenance";
import CountryFlag from "@/components/CountryFlag";
import CountryTrendChart from "@/components/CountryTrendChart";
import MatchupPollWidget from "@/components/MatchupPollWidget";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  api,
  metricAmount,
  metricUnit,
  fullAmount,
  isRateMetric,
  metrics,
  type Country,
  type Metric,
  type Observation,
} from "@/lib/api";
import { isLocale, dictionary } from "@/lib/i18n";
import { buildPageMetadata, siteOrigin } from "@/lib/seo";
import { canonicalVsSlug, rivalCountriesFor } from "@/lib/matchups";
import JsonLd from "@/components/JsonLd";

type Props = { params: Promise<{ lang: string; code: string }> };
type Profile = { country: Country; observations: Observation[] };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, code } = await params;
  const loc = isLocale(lang) ? lang : "en";
  const t = dictionary(loc);
  const localizedName = countryName(code, code, loc);
  return buildPageMetadata({
    lang: loc,
    path: `/countries/${code}`,
    title: `${localizedName} (${code}) · ${t.countryTitle}`,
    description: `${localizedName} (${code}) ${t.gdp}, ${t.gdppc}, ${t.ppp}, ${t.growth}, ${t.debt}, ${t.pop} — IMF WEO (1980–2031)`,
    keywords: [
      localizedName,
      code,
      t.gdp,
      t.gdppc,
      t.ppp,
      t.growth,
      t.debt,
      t.pop,
      "IMF WEO",
      "EconoRank",
    ],
  });
}

function formatDelta(current?: number, prev?: number, metric?: Metric): string | null {
  if (
    current === undefined ||
    prev === undefined ||
    !Number.isFinite(current) ||
    !Number.isFinite(prev)
  ) {
    return null;
  }
  if (metric && isRateMetric(metric)) {
    const diff = current - prev;
    const sign = diff >= 0 ? "+" : "";
    return `${sign}${diff.toFixed(1)}%p`;
  }
  if (prev <= 0) return null;
  const pct = ((current - prev) / prev) * 100;
  const sign = pct >= 0 ? "+" : "";
  return `${sign}${pct.toFixed(1)}%`;
}

export default async function CountryPage({ params }: Props) {
  const { lang, code } = await params;
  if (!isLocale(lang) || !/^[A-Z]{3}$/.test(code)) notFound();
  const t = dictionary(lang);
  let data: Profile;
  let allCountries: Country[] = [];
  try {
    [data, allCountries] = await Promise.all([
      api<Profile>(`/countries/${code}?source=imf`),
      api<Country[]>("/countries").catch(() => []),
    ]);
  } catch (error) {
    if (error instanceof Error && error.message.includes("404")) notFound();
    return (
      <p className="notice" role="alert">
        {t.unavailable}
      </p>
    );
  }

  const currentUtcYear = new Date().getUTCFullYear();
  const years = [...new Set(data.observations.map((o) => o.year))]
    .filter((y) => y <= currentUtcYear)
    .sort((a, b) => b - a);

  const latestCards = metrics.map((m) => {
    const series = data.observations
      .filter((o) => o.indicator === m && o.year <= currentUtcYear)
      .sort((a, b) => b.year - a.year);
    const latest = series[0];
    const prev = latest
      ? series.find((o) => o.year === latest.year - 1)
      : undefined;
    const delta = formatDelta(latest?.value, prev?.value, m);
    return { metric: m, latest, delta };
  });

  const localizedCountry = countryName(code, data.country.name, lang);
  const rivals = rivalCountriesFor(code);
  const primaryRival = rivals[0] || (code === "USA" ? "CHN" : "USA");
  const primaryRivalCountry = allCountries.find((c) => c.code === primaryRival);
  const primaryRivalName = countryName(
    primaryRival,
    primaryRivalCountry?.name ?? primaryRival,
    lang,
  );

  const origin = siteOrigin();
  const countryJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "EconoRank", item: `${origin}/${lang}` },
          {
            "@type": "ListItem",
            position: 2,
            name: localizedCountry,
            item: `${origin}/${lang}/countries/${code}`,
          },
        ],
      },
      {
        "@type": "Dataset",
        name: `${localizedCountry} (${code}) ${t.countryTitle} — EconoRank`,
        description: `${localizedCountry} ${t.gdp}, ${t.gdppc}, ${t.ppp}, ${t.growth}, ${t.debt}, ${t.pop} (${t.worldbank})`,
        url: `${origin}/${lang}/countries/${code}`,
        inLanguage: lang,
        creator: {
          "@type": "Organization",
          name: "International Monetary Fund (IMF WEO)",
          url: "https://data.imf.org/en/datasets/IMF.RES:WEO",
        },
        license: "https://www.imf.org/external/terms.htm",
        spatialCoverage: localizedCountry,
        temporalCoverage: "1980/2031",
      },
    ],
  };

  return (
    <>
      <JsonLd data={countryJsonLd} />
      <section className="country-hero">
        <div className="country-hero-main">
          <div className="hero-badge">
            <span>{regionName(data.country.region, lang)}</span>
            <span aria-hidden="true">·</span>
            <span className="mono">{code}</span>
          </div>
          <h1 className="country-hero-title">
            <CountryFlag code={code} size="lg" />
            <span>{localizedCountry}</span>
          </h1>
          <p className="lead">{t.countryTitle} · IMF WEO (1980–2031)</p>
        </div>
        <div className="hero-actions">
          <Link
            className="button button-bright"
            href={`/${lang}/vs/${canonicalVsSlug(code, primaryRival)}`}
          >
            VS {primaryRivalName} →
          </Link>
          <Link
            className="button button-glass"
            href={`/${lang}/compare?country=${code}&country=${primaryRival}`}
          >
            {t.compare} →
          </Link>
        </div>
      </section>

      <section
        className="stats country-kpis"
        aria-label={lang === "ko" ? "최신 주요 지표" : "Latest key indicators"}
      >
        {latestCards.map(({ metric, latest, delta }) => (
          <div className="stat-card" key={metric}>
            <div className="stat-card-top">
              <span className="stat-label">{t[metric]}</span>
              <span className="unit-badge">
                {[latest?.year ?? "—", metricUnit(metric)].filter(Boolean).join(" · ")}
              </span>
            </div>
            <strong
              className="stat-value"
              title={latest ? (isRateMetric(metric) ? `${latest.value}%` : fullAmount(latest.value, lang)) : undefined}
            >
              {metricAmount(latest?.value, metric, lang)}
            </strong>
            <div className="stat-meta-row">
              {latest ? (
                <small
                  className={`value-status ${latest.status === "ACTUAL" ? "actual" : "forecast"}`}
                >
                  {statusName(latest.status, lang)}
                </small>
              ) : (
                <small className="stat-sub">{t.missing}</small>
              )}
              {delta && (
                <span
                  className={`delta-pill ${delta.startsWith("+") ? "up" : "down"}`}
                >
                  {delta} YoY
                </span>
              )}
            </div>
          </div>
        ))}
      </section>

      <CountryTrendChart observations={data.observations} lang={lang} />

      <section className="panel vs-related-panel" style={{ marginBottom: 24 }}>
        <div className="section-head">
          <div>
            <p className="eyebrow">HEAD-TO-HEAD MATCHUPS</p>
            <h2>
              {localizedCountry} · {t.rivalMatchups}
            </h2>
          </div>
          <Link href={`/${lang}/vs`} className="btn">
            {t.vsHubNav} →
          </Link>
        </div>
        <div className="vs-mesh-grid">
          {rivals.map((rCode) => {
            const rc = allCountries.find((c) => c.code === rCode);
            const rName = countryName(rCode, rc?.name ?? rCode, lang);
            const s = canonicalVsSlug(code, rCode);
            return (
              <Link key={s} href={`/${lang}/vs/${s}`} className="vs-mesh-card">
                <span>
                  <CountryFlag code={code} size="sm" /> {localizedCountry}
                </span>
                <small className="muted">vs</small>
                <span>
                  <CountryFlag code={rCode} size="sm" /> {rName}
                </span>
              </Link>
            );
          })}
          <Link
            href={`/${lang}/vs/${canonicalVsSlug("NVDA", code)}`}
            className="vs-mesh-card"
          >
            <span>🏢 NVIDIA</span>
            <small className="muted">vs</small>
            <span>
              <CountryFlag code={code} size="sm" /> {localizedCountry}
            </span>
          </Link>
          <Link
            href={`/${lang}/vs/${canonicalVsSlug("AAPL", code)}`}
            className="vs-mesh-card"
          >
            <span>🏢 Apple</span>
            <small className="muted">vs</small>
            <span>
              <CountryFlag code={code} size="sm" /> {localizedCountry}
            </span>
          </Link>
        </div>
      </section>

      <section className="panel" style={{ marginBottom: 24 }}>
        <div className="section-head">
          <div>
            <p className="eyebrow">{t.historicalSeries}</p>
            <h2>{t.history}</h2>
          </div>
          <span className="unit-badge">IMF WEO{years.length > 0 && ` · ${years[years.length - 1]}–${years[0]}`}</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{t.year}</th>
                {metrics.map((m) => (
                  <th className="numeric" key={m}>
                    {t[m]} {metricUnit(m) ? `(${metricUnit(m)})` : ""}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {years.map((y) => (
                <tr key={y}>
                  <th scope="row" className="year-cell">
                    {y}
                  </th>
                  {metrics.map((m) => {
                    const item = data.observations.find(
                      (o) => o.year === y && o.indicator === m,
                    );
                    const prev = data.observations.find(
                      (o) => o.year === y - 1 && o.indicator === m,
                    );
                    const delta = formatDelta(item?.value, prev?.value, m);
                    return (
                      <td
                        className="numeric"
                        key={m}
                        title={item ? (isRateMetric(m) ? `${item.value}%` : fullAmount(item.value, lang)) : undefined}
                      >
                        <span className="amount-val">
                          {metricAmount(item?.value, m, lang)}
                        </span>
                        {item && item.status !== "ACTUAL" && (
                          <small className="value-status forecast">{statusName(item.status, lang)}</small>
                        )}
                        {item && delta && (
                          <span className="cell-badges">
                            <span
                              className={`delta-inline ${delta.startsWith("+") ? "up" : "down"}`}
                            >
                              {delta}
                            </span>
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <MatchupPollWidget
        topicKey={`country:${code.toLowerCase()}`}
        question={
          lang === "ko"
            ? `2030년 ${localizedCountry} 경제 전망, 어떻게 보시나요?`
            : lang === "ja"
              ? `2030年の${localizedCountry}経済の見通しは？`
              : `2030 Economic Outlook for ${localizedCountry}?`
        }
        options={[
          {
            code: "BULL",
            label: lang === "ko" ? "📈 강한 성장·도약" : lang === "ja" ? "📈 力強い成長" : "📈 Strong Growth",
            flagCode: code,
          },
          {
            code: "BEAR",
            label: lang === "ko" ? "📉 저성장·정체 우려" : lang === "ja" ? "📉 停滞・減速懸念" : "📉 Slowdown Ahead",
          },
        ]}
        lang={lang}
      />

      <Provenance items={data.observations} lang={lang} />
      {data.observations.length > 0 && <AdFit placement="content" lang={lang} />}
    </>
  );
}
