import AdFit from "@/components/AdFit";
import { countryName } from "@/lib/geography";
import Provenance from "@/components/Provenance";
import CountryFlag from "@/components/CountryFlag";
import EconomicAtlas from "@/components/EconomicAtlas";
import CompanyLogo from "@/components/CompanyLogo";
import RankingsExplorer from "@/components/RankingsExplorer";
import YearSelect from "@/components/YearSelect";
import Link from "next/link";
import type { Metadata } from "next";
import { isLocale, dictionary } from "@/lib/i18n";
import { buildPageMetadata, siteOrigin } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";
import {
  api,
  metricAmount,
  metricUnit,
  integer,
  metricOf,
  observationSummary,
  metrics,
  type Ranking,
  type RankingPage,
} from "@/lib/api";
import { notFound } from "next/navigation";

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
    path: "",
    title: `${t.rankings} · ${t.gdp}, ${t.gdppc}, ${t.ppp}`,
    description: `${t.intro} (${t.worldbank})`,
    keywords: [t.gdp, t.gdppc, t.ppp, "IMF WEO", "EconoRank"],
  });
}

export default async function Rankings({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = dictionary(lang);
  const query = await searchParams;
  const metric = metricOf(query.indicator);
  let year = query.year
    ? integer(query.year, new Date().getUTCFullYear(), 1960, 2100)
    : undefined;
  let data: RankingPage | undefined;
  let allItems: Ranking[] = [];
  let years: number[] = [];
  let checkedAt: string | undefined;
  try {
    const yearParam = year ? `&year=${year}` : "";
    const [page0, page1, fetchedYears] = await Promise.all([
      api<RankingPage>(
        `/rankings?indicator=${metric}&source=imf${yearParam}&page=0&size=100`,
      ),
      api<RankingPage>(
        `/rankings?indicator=${metric}&source=imf${yearParam}&page=1&size=100`,
      ),
      api<number[]>(`/years?indicator=${metric}&source=imf`),
    ]);
    data = page0;
    allItems = [...page0.items, ...page1.items];
    years = fetchedYears;
    year = data.year;
    const status = await api<{
      sources: { provider: string; checkedAt: string }[];
    }>("/data/status");
    checkedAt = status.sources.find((s) => s.provider === "imf")?.checkedAt;
  } catch {}

  const unitLabel = metricUnit(metric);
  const summary = observationSummary(allItems, t);
  const origin = siteOrigin();
  const rankingsJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Dataset",
        name: `${t[metric]} (${year ?? ""}) — EconoRank`,
        description: t.definition,
        url: `${origin}/${lang}`,
        inLanguage: lang,
        creator: {
          "@type": "Organization",
          name: "International Monetary Fund (IMF WEO)",
          url: "https://data.imf.org/en/datasets/IMF.RES:WEO",
        },
        license: "https://www.imf.org/external/terms.htm",
        temporalCoverage: year ? `${year}` : "1980/2031",
      },
      ...(allItems.length > 0
        ? [
            {
              "@type": "ItemList",
              name: `${t[metric]} Top 10 (${year ?? ""})`,
              numberOfItems: Math.min(10, allItems.length),
              itemListElement: allItems.slice(0, 10).map((row) => ({
                "@type": "ListItem",
                position: row.rank,
                name: countryName(row.code, row.name, lang),
                url: `${origin}/${lang}/countries/${row.code}`,
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <>
      <JsonLd data={rankingsJsonLd} />
      <EconomicAtlas
        key={`${metric}-${year}-${lang}`}
        rows={allItems.map(({ code, name, rank, value }) => ({
          code, rank, value,
          name: countryName(code, name, lang),
          amount: metricAmount(value, metric, lang),
        }))}
        lang={lang}
        heading={lang === "ko" ? "세계 경제 순위" : t.rankings}
        title={t[metric]}
        year={year}
        unit={unitLabel}
        view={t.fullRankings}
        country={t.country}
        rank={t.rank}
        empty={data ? t.empty : t.unavailable}
      />

      <section className="atlas-stories" aria-label={t.vsHubTitle}>
        <Link href={`/${lang}/vs/usa-vs-chn`}>
          <span className="story-icons">
            <CountryFlag code="USA" size="lg" /><CountryFlag code="CHN" size="lg" />
          </span>
          <span>
            <small>{lang === "ko" ? "국가별 경제 지표 비교" : t.compare}</small>
            <strong>{countryName("USA", "United States", lang)} <em>vs</em> {countryName("CHN", "China", lang)}</strong>
          </span>
        </Link>
        <Link href={`/${lang}/vs/nvda-vs-deu`}>
          <span className="story-icons">
            <CompanyLogo symbol="NVDA" name="NVIDIA" /><CountryFlag code="DEU" size="lg" />
          </span>
          <span>
            <small>{lang === "ko" ? "기업 시총과 국가 GDP" : t.marketCap + " / GDP"}</small>
            <strong>NVIDIA <em>vs</em> {countryName("DEU", "Germany", lang)}</strong>
          </span>
        </Link>
        <Link href={`/${lang}/race`}>
          <svg className="story-play" aria-hidden="true" viewBox="0 0 50 44" fill="none">
            <path d="M4 9H37M4 22H26M4 35H16" stroke="currentColor" strokeWidth="7" strokeLinecap="round"/>
            <circle cx="34" cy="27" r="15" fill="#007d69" stroke="var(--surface)" strokeWidth="3"/>
            <path d="M31 21L40 27L31 33Z" fill="white"/>
          </svg>
          <span>
            <small>1980 – 2031</small>
            <strong>{lang === "ko" ? "세계 경제 순위 레이스" : t.barRaceTitle.replace(/^1980.2031\s*/, "")}</strong>
          </span>
        </Link>
      </section>

      {allItems.length > 0 && <AdFit placement="ranking" lang={lang} />}

      <section id="rankings" className="panel rankings">
        <div className="section-head">
          <div>
            <h2>{t.rankings}</h2>
            <p className="atlas-meta">
              {t.countries} {data?.total ?? "—"} · IMF WEO
              {summary && <> · {summary}</>}
            </p>
          </div>
          <YearSelect label={t.year} year={year} years={years} />
        </div>

        <div className={data ? "tabs-bar has-compact-filters" : "tabs-bar"}>
          <div className="tabs" role="navigation" aria-label={t.rankings}>
            {metrics.map((m) => (
              <Link
                key={m}
                scroll={false}
                className={m === metric ? "active" : ""}
                aria-current={m === metric ? "page" : undefined}
                href={`/${lang}?indicator=${m}${year ? `&year=${year}` : ""}`}
              >
                {t[m]}
              </Link>
            ))}
          </div>
        </div>

        {!data ? (
          <div className="panel-pad">
            <p className="notice" role="alert">
              {t.unavailable}
            </p>
          </div>
        ) : (
          <RankingsExplorer
            key={`${metric}-${year}-${lang}`}
            items={allItems}
            metric={metric}
            year={year ?? new Date().getUTCFullYear()}
            lang={lang}
          />
        )}

        {data && (
          <Provenance items={allItems} lang={lang} checkedAt={checkedAt} />
        )}
      </section>

      <section className="community-banner">
        <div>
          <p className="eyebrow">DATA VS & TIMELINE RACE</p>
          <h2>{t.vsHubTitle}</h2>
          <p>{t.vsHubLead}</p>
        </div>
        <Link className="button button-bright" href={`/${lang}/vs`}>
          {t.vsHubNav} →
        </Link>
      </section>
    </>
  );
}
