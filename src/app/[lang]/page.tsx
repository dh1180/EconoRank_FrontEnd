import { countryName } from "@/lib/geography";
import Provenance, { statusName } from "@/components/Provenance";
import CountryFlag from "@/components/CountryFlag";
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

  const topFive = allItems.slice(0, 5);
  const topLeaderValue = Math.max(0.0001, Math.abs(allItems[0]?.value ?? 1));
  const unitLabel = metricUnit(metric);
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
      <section className="hero">
        <div className="hero-copy">
          <div className="hero-badge">
            <span className="sync-dot" aria-hidden="true" />
            <span>{t.eyebrow}</span>
          </div>
          <h1>
            {lang === "ko" ? (
              <>
                <span className="headline-line">세계 경제를 보는</span>
                <span className="headline-line hero-accent">더 선명한 시선.</span>
              </>
            ) : lang === "en" ? (
              <>
                A clearer view of the{" "}
                <em className="hero-serif">global economy.</em>
              </>
            ) : (
              t.headline
            )}
          </h1>
          <p className="lead">{t.intro}</p>
          <div className="hero-actions">
            <a className="button button-bright" href="#rankings">
              {t.view}
            </a>
            <Link className="button button-glass" href={`/${lang}/vs`}>
              {t.vsHubNav} →
            </Link>
          </div>
        </div>

        <div
          className="hero-snapshot"
          aria-label={lang === "ko" ? "상위 5개국 요약" : "Top 5 economies snapshot"}
        >
          <div className="snapshot-head">
            <div>
              <span className="snapshot-kicker">{t.liveLeaderboard}</span>
              <strong>{t[metric]}</strong>
            </div>
            <span className="snapshot-pill">
              {year ?? "—"} · {unitLabel}
            </span>
          </div>
          {topFive.length > 0 ? (
            <ol className="snapshot-list">
              {topFive.map((row) => {
                const pct = Math.max(4, (row.value / topLeaderValue) * 100);
                return (
                  <li key={row.code}>
                    <Link
                      href={`/${lang}/countries/${row.code}`}
                      className="snapshot-row"
                    >
                      <div className="snapshot-row-top">
                        <span className="snapshot-country">
                          <span className={`snapshot-rank rank-${row.rank}`}>
                            {row.rank.toString().padStart(2, "0")}
                          </span>
                          <CountryFlag code={row.code} size="sm" />
                          <span className="snapshot-code">{row.code}</span>
                          <span className="snapshot-name">
                            {countryName(row.code, row.name, lang)}
                          </span>
                        </span>
                        <span className="snapshot-val">
                          {metricAmount(row.value, metric, lang)}
                        </span>
                      </div>
                      <div className="snapshot-track">
                        <span style={{ width: `${pct}%` }} />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ol>
          ) : (
            <div className="snapshot-empty">
              <p>ECONO / RANK</p>
              <strong>IMF World Economic Outlook (WEO)</strong>
            </div>
          )}
          <div className="snapshot-foot">
            <span>IMF WEO</span>
            <a href="#rankings">{t.fullRankings} ↓</a>
          </div>
        </div>
      </section>

      <section
        className="home-hub-strip"
        aria-label={t.vsHubTitle}
      >
        <Link href={`/${lang}/vs/usa-vs-chn`} className="panel home-hub-card">
          <span className="eyebrow">SUPERPOWER MATCHUP</span>
          <strong>
            <CountryFlag code="USA" size="sm" />{" "}
            {countryName("USA", "United States", lang)} vs{" "}
            <CountryFlag code="CHN" size="sm" />{" "}
            {countryName("CHN", "China", lang)}
          </strong>
          <small className="muted">
            {lang === "ko"
              ? "1980→2031 명목 GDP · PPP 패권 격차 & 9대 지표 비교 →"
              : lang === "ja"
                ? "1980→2031 名目GDP・PPPの推移 & 主要9指標対決 →"
                : "1980–2031 GDP & PPP trajectory across all 9 IMF indicators →"}
          </small>
        </Link>

        <Link href={`/${lang}/vs/nvda-vs-deu`} className="panel home-hub-card">
          <span className="eyebrow">COMPANY VS COUNTRY</span>
          <strong>🏢 NVIDIA vs 🌍 {countryName("DEU", "Germany", lang)}</strong>
          <small className="muted">
            {lang === "ko"
              ? "글로벌 빅테크 시총을 세계 주요국 GDP에 대입하면 몇 위? →"
              : lang === "ja"
                ? "巨大テック企業の時価総額を国家GDPと比べると何位相当？ →"
                : "How do mega-cap companies stack up against G7 national GDPs? →"}
          </small>
        </Link>

        <Link href={`/${lang}/race`} className="panel home-hub-card accent">
          <span className="eyebrow">TIMELINE RACE · 1980–2031</span>
          <strong>▶ {t.barRaceTitle}</strong>
          <small>
            {lang === "ko"
              ? "50년간의 세계 경제 패권 이동 애니메이션 바로 재생 →"
              : lang === "ja"
                ? "50年間の世界経済ランキング変動を再生 →"
                : "Watch 50+ years of global GDP rankings unfold →"}
          </small>
        </Link>
      </section>

      <section className="stats" aria-label={t.coverage}>
        <div className="stat-card">
          <span className="stat-label">{t.countries}</span>
          <strong className="stat-value">{data?.total ?? "—"}</strong>
          <small className="stat-sub">{t.officialEconomiesSub}</small>
        </div>
        <div className="stat-card">
          <span className="stat-label">{t.year}</span>
          <strong className="stat-value">{year ?? "—"}</strong>
          <small className="stat-sub">
            {allItems[0] ? statusName(allItems[0].status, lang) : t.latestYearSub}
          </small>
        </div>
        <div className="stat-card">
          <span className="stat-label">{t.source}</span>
          <strong className="stat-value source-stat">
            IMF <small>WEO</small>
          </strong>
          <small className="stat-sub stat-live">
            <span className="sync-dot" aria-hidden="true" />
            {t.imfDailySub}
          </small>
        </div>
      </section>

      <section id="rankings" className="panel rankings">
        <div className="section-head">
          <div>
            <p className="eyebrow">ECONOMIC EXPLORER · IMF WEO</p>
            <h2>{t.rankings}</h2>
          </div>
          <YearSelect label={t.year} year={year} years={years} />
        </div>

        <div className="tabs-bar">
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
          {data && (
            <span className="unit-badge">
              {year} · {unitLabel}
            </span>
          )}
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
          <Provenance items={data.items} lang={lang} checkedAt={checkedAt} />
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
