import AdFit from "@/components/AdFit";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  api,
  amount,
  type Company,
  type CompanyFeed,
  type Country,
  type Ranking,
  type RankingPage,
} from "@/lib/api";
import { isLocale, dictionary } from "@/lib/i18n";
import { buildPageMetadata, siteOrigin } from "@/lib/seo";
import { countryName } from "@/lib/geography";
import { canonicalVsSlug, combinedScale, companyKey, SCALE_LIMIT } from "@/lib/matchups";
import CountryFlag from "@/components/CountryFlag";
import CompanyLogo from "@/components/CompanyLogo";
import BarChartRace from "@/components/BarChartRace";
import VsCustomBuilder from "@/components/VsCustomBuilder";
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
    path: "/vs",
    title: t.vsHubTitle,
    description: t.vsHubLead,
    keywords: [
      t.vsHubTitle,
      t.companyVsCountryTitle,
      t.barRaceTitle,
      "GDP vs Market Cap",
      "IMF WEO",
      "EconoRank",
    ],
  });
}

export default async function VsHubPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = dictionary(lang);
  const origin = siteOrigin();

  const [countries, rankings, feed] = await Promise.all([
    api<Country[]>("/countries").catch(() => [] as Country[]),
    Promise.all([
      api<RankingPage>("/rankings?indicator=gdp&source=imf&page=0&size=100"),
      api<RankingPage>("/rankings?indicator=gdp&source=imf&page=1&size=100"),
    ]).catch(() => null),
    api<CompanyFeed>(`/companies?limit=${SCALE_LIMIT}`).catch(() => null),
  ]);
  const gdpRows: Ranking[] = rankings ? [...rankings[0].items, ...rankings[1].items] : [];
  const topCompanies = feed?.items ?? [];
  const countryCodes = new Set([...countries, ...gdpRows].map((c) => c.code));
  const gdpYear = rankings?.[0].year;
  const complete = rankings && gdpRows.length > 0 && gdpRows.length === rankings[0].total
    && rankings[1].year === gdpYear && topCompanies.length >= SCALE_LIMIT;
  const combinedTop100 = !complete ? [] : combinedScale(
    gdpRows.map((r) => ({
      kind: "country" as const,
      key: `c-${r.code}`,
      code: r.code,
      symbol: "",
      name: countryName(r.code, r.name, lang),
      value: r.value,
      countryRank: r.rank,
      companyRank: 0,
    })),
    topCompanies.map((co) => ({
      kind: "company" as const,
      key: `co-${co.symbol}`,
      code: co.countryCode,
      symbol: co.symbol,
      name: co.name,
      value: co.marketCap,
      countryRank: 0,
      companyRank: co.rank,
    })),
  );

  const koTag = ["미·중 경제 규모", "독일과 일본의 GDP", "아시아 주요 경제권", "반도체와 제조업", "유럽 주요 경제권", "기업 시총과 GDP", "중남미 주요 경제권", "1인당 GDP"];
  const hotMatchups = [
    { a: "USA", b: "CHN", tag: "Superpower GDP" },
    { a: "DEU", b: "JPN", tag: "Nominal GDP" },
    { a: "JPN", b: "IND", tag: "Asian economies" },
    { a: "NVDA", b: "DEU", tag: "Big Tech vs G7" },
    { a: "GBR", b: "FRA", tag: "Europe Rivals" },
    { a: "AAPL", b: "FRA", tag: "Company vs Country" },
    { a: "BRA", b: "MEX", tag: "LatAm Leaders" },
    { a: "CAN", b: "ITA", tag: "G7 Per Capita" },
  ];

  const cMap = new Map([...gdpRows, ...countries].map((c) => [c.code, c]));
  const leaderVal = Math.max(1, combinedTop100[0]?.value ?? 1);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: `${t.vsHubTitle} — EconoRank`,
          description: t.vsHubLead,
          url: `${origin}/${lang}/vs`,
        }}
      />

      <section className="vs-hub-hero">
        <div className="hero-badge">
          <span className="sync-dot" aria-hidden="true" />
          <span>ECONORANK · VS</span>
        </div>
        <h1>{t.vsHubTitle}</h1>
        <p className="lead">{t.vsHubLead}</p>

        <VsCustomBuilder
          lang={lang}
          countries={countries.length ? countries : gdpRows}
          companies={topCompanies}
        />

        <div className="vs-hot-grid">
          {hotMatchups.map(({ a, b, tag }, index) => {
            const supported = (code: string) => cMap.has(code) || topCompanies.some((c) => c.symbol === code);
            if (!supported(a) || !supported(b)) return null;
            const slug = canonicalVsSlug(a, b);
            const aIsCountry = cMap.has(a);
            const bIsCountry = cMap.has(b);
            const aLabel = aIsCountry ? countryName(a, cMap.get(a)!.name, lang) : a;
            const bLabel = bIsCountry ? countryName(b, cMap.get(b)!.name, lang) : b;
            return (
              <Link key={slug} href={`/${lang}/vs/${slug}`} className="vs-hot-card">
                <small className="vs-hot-tag">{lang === "ko" ? koTag[index] : tag}</small>
                <div className="vs-hot-names">
                  <span>
                    {aIsCountry ? <CountryFlag code={a} /> : <CompanyLogo symbol={a} name={a} size="sm" />} {aLabel}
                  </span>
                  <em>VS</em>
                  <span>
                    {bIsCountry ? <CountryFlag code={b} /> : <CompanyLogo symbol={b} name={b} size="sm" />} {bLabel}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <BarChartRace lang={lang} />

      {combinedTop100.length > 0 && <AdFit placement="ranking" lang={lang} />}

      <section id="combined" className="panel vs-combined-panel">
        <div className="section-head">
          <div>
            <p className="eyebrow">COMBINED RANKINGS {gdpYear && `· ${gdpYear}`}</p>
            <h2>{t.companyVsCountryTitle}</h2>
            <p className="muted" style={{ margin: "4px 0 0", fontSize: "0.88rem" }}>
              {t.companyVsCountrySub}
            </p>
          </div>
          <span className="unit-badge">TOP 100 · US$</span>
        </div>

        {!complete ? (
          <div className="panel-pad"><p role="status" className="notice">{t.unavailable}</p></div>
        ) : (
        <div className="table-wrap">
          <table className="combined-top100-table">
            <thead>
              <tr>
                <th className="comb-rank-col">#</th>
                <th>{lang === "ko" ? "국가 / 기업" : "Economy / Company"}</th>
                <th className="comb-type-col">{lang === "ko" ? "구분" : "Type"}</th>
                <th className="numeric">{lang === "ko" ? "규모 (US$)" : "Scale (US$)"}</th>
                <th className="numeric comb-vs-col">VS</th>
              </tr>
            </thead>
            <tbody>
              {combinedTop100.map((item, idx) => {
                const pct = Math.max(2, (item.value / leaderVal) * 100);
                const nearestCountry =
                  gdpRows.find((r) => r.value <= item.value)?.code ?? "DEU";
                const vsTarget =
                  item.kind === "company"
                    ? canonicalVsSlug(companyKey(item.symbol, countryCodes), nearestCountry)
                    : canonicalVsSlug(
                        item.code,
                        item.code === "USA" ? "CHN" : "USA",
                      );
                return (
                  <tr
                    key={item.key}
                    className={item.kind === "company" ? "combined-co-row" : ""}
                  >
                    <td className="mono comb-rank-col">{String(idx + 1).padStart(2, "0")}</td>
                    <td>
                      <div className="combined-entity">
                        {item.kind === "country" ? (
                          <Link
                            href={`/${lang}/countries/${item.code}`}
                            className="combined-link"
                          >
                            <CountryFlag code={item.code} size="sm" />
                            <strong className="combined-name">{item.name}</strong>
                            <small className="mono muted">{item.code}</small>
                          </Link>
                        ) : (
                          <Link
                            href={`/${lang}/vs/${vsTarget}`}
                            className="combined-link"
                          >
                            <CompanyLogo
                              symbol={item.symbol}
                              name={item.name}
                              size="sm"
                            />
                            <strong className="combined-name">{item.name}</strong>
                            <small className="mono muted">{item.symbol}</small>
                          </Link>
                        )}
                        <div className="combined-mini-bar">
                          <span
                            style={{
                              width: `${pct}%`,
                              background:
                                item.kind === "company"
                                  ? "#10b981"
                                  : "var(--ink-soft)",
                            }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="comb-type-col">
                      <span
                        className={`admin-badge ${item.kind === "company" ? "ok" : "muted"}`}
                      >
                        {item.kind === "company"
                          ? `${lang === "ko" ? "시총" : "Cap"} #${item.companyRank}`
                          : `GDP #${item.countryRank}`}
                      </span>
                    </td>
                    <td className="numeric mono comb-val-col">
                      <strong>${amount(item.value, lang)}</strong>
                    </td>
                    <td className="numeric comb-vs-col">
                      <Link href={`/${lang}/vs/${vsTarget}`} className="pill">
                        VS →
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        )}
      </section>
    </>
  );
}
