import AdFit from "@/components/AdFit";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import {
  api,
  amount,
  metricAmount,
  metricUnit,
  observationSummary,
  metrics,
  type Company,
  type CompanyFeed,
  type Country,
  type Metric,
  type Observation,
  type Ranking,
  type RankingPage,
} from "@/lib/api";
import { dictionary, isLocale, type Locale } from "@/lib/i18n";
import { buildAlternates, siteOrigin } from "@/lib/seo";
import { countryName } from "@/lib/geography";
import {
  canonicalVsSlug,
  FEATURED_COMPANY_VS_COUNTRY,
  parseVsSlug,
  rivalCountriesFor,
} from "@/lib/matchups";
import CountryFlag from "@/components/CountryFlag";
import CompanyLogo from "@/components/CompanyLogo";
import CompareLineChart from "@/components/CompareLineChart";
import ViralShareBar, { type ShareCardRow } from "@/components/ViralShareBar";
import MatchupPollWidget from "@/components/MatchupPollWidget";
import JsonLd from "@/components/JsonLd";

type Props = { params: Promise<{ lang: string; slug: string }> };

async function resolveEntity(
  raw: string,
  countriesMap: Map<string, Country>,
): Promise<
  | { kind: "country"; country: Country }
  | { kind: "company"; company: Company }
  | null
> {
  const upper = raw.toUpperCase();
  if (!raw.toLowerCase().startsWith("co-") && /^[A-Z]{3}$/.test(upper)) {
    const c = countriesMap.get(upper);
    if (c) return { kind: "country", country: c };
  }
  const cleanSym = raw.toLowerCase().startsWith("co-")
    ? raw.slice(3).toUpperCase()
    : upper;
  try {
    const feed = await api<CompanyFeed>(
      `/companies?q=${encodeURIComponent(cleanSym)}&limit=25`,
    );
    const norm = (s: string) => s.toUpperCase().replace(/\./g, "-");
    const exact = feed.items.find((it) => norm(it.symbol) === norm(cleanSym));
    if (exact) {
      return { kind: "company", company: exact };
    }
  } catch {}
  return null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params;
  const loc = isLocale(lang) ? lang : "en";
  const t = dictionary(loc);
  const parsed = parseVsSlug(slug);
  if (!parsed) return { title: "VS | EconoRank" };

  const leftUp = parsed.leftRaw.toUpperCase();
  const rightUp = parsed.rightRaw.toUpperCase();
  const leftLabel = /^[A-Z]{3}$/.test(leftUp)
    ? countryName(leftUp, leftUp, loc)
    : leftUp;
  const rightLabel = /^[A-Z]{3}$/.test(rightUp)
    ? countryName(rightUp, rightUp, loc)
    : rightUp;

  const canonicalSlug = canonicalVsSlug(parsed.leftRaw, parsed.rightRaw);
  const path = `/vs/${canonicalSlug}`;
  const origin = siteOrigin();
  const title =
    loc === "ko"
      ? `${leftLabel} vs ${rightLabel} 경제·GDP·시총 완벽 비교 (1980–2031)`
      : loc === "ja"
        ? `${leftLabel} vs ${rightLabel} GDP・経済・時価総額 徹底比較 (1980–2031)`
        : `${leftLabel} vs ${rightLabel}: GDP, Per Capita & Market Cap Comparison (1980–2031)`;
  const description =
    loc === "ko"
      ? `${leftLabel}와(과) ${rightLabel}의 명목 GDP, 1인당 GDP, 구매력평가(PPP), 성장률, 물가, 국가부채, 인구수 및 1980–2031 장기 역전 추이를 한눈에 비교하세요.`
      : loc === "ja"
        ? `${leftLabel}と${rightLabel}の名目GDP、1人当たりGDP、PPP、実質成長率、政府債務、人口の長期推移（1980〜2031年）を一目で比較。`
        : `Compare ${leftLabel} vs ${rightLabel} across Nominal GDP, GDP per capita, PPP, real growth, debt, population, and 1980–2031 IMF WEO trajectories.`;

  return {
    title,
    description,
    alternates: buildAlternates(loc, path),
    openGraph: {
      title: `${title} | EconoRank`,
      description,
      url: `${origin}/${loc}${path}`,
      siteName: "EconoRank",
      type: "website",
      locale: loc,
      images: [
        {
          url: `/${loc}${path}/opengraph-image`,
          width: 1200,
          height: 630,
          alt: `${leftLabel} vs ${rightLabel} — EconoRank`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | EconoRank`,
      description,
      images: [`/${loc}${path}/opengraph-image`],
    },
  };
}

function hasBatchim(word: string): boolean {
  if (!word) return false;
  const code = word.charCodeAt(word.length - 1);
  if (code < 0xac00 || code > 0xd7a3) return false;
  return (code - 0xac00) % 28 !== 0;
}

function buildCountrySummaryText(
  lang: Locale,
  year: number,
  leftName: string,
  rightName: string,
  leftMap: Map<Metric, number>,
  rightMap: Map<Metric, number>,
  series: Observation[],
  leftCode: string,
  rightCode: string,
): string {
  const lGdp = leftMap.get("gdp");
  const rGdp = rightMap.get("gdp");
  const lPc = leftMap.get("gdppc");
  const rPc = rightMap.get("gdppc");

  const gdpRatio =
    lGdp && rGdp && rGdp > 0
      ? lGdp >= rGdp
        ? { winner: leftName, loser: rightName, mult: (lGdp / rGdp).toFixed(2) }
        : { winner: rightName, loser: leftName, mult: (rGdp / lGdp).toFixed(2) }
      : null;

  const pcDiff =
    lPc && rPc && lPc !== rPc && rPc > 0
      ? lPc >= rPc
        ? {
            winner: leftName,
            loser: rightName,
            pct: (((lPc - rPc) / rPc) * 100).toFixed(1),
          }
        : {
            winner: rightName,
            loser: leftName,
            pct: (((rPc - lPc) / lPc) * 100).toFixed(1),
          }
      : null;

  const l1980 = series.find(
    (o) => o.code === leftCode && o.indicator === "gdppc" && o.year === 1980,
  )?.value;
  const r1980 = series.find(
    (o) => o.code === rightCode && o.indicator === "gdppc" && o.year === 1980,
  )?.value;
  const flipped =
    l1980 &&
    r1980 &&
    lPc &&
    rPc &&
    ((l1980 < r1980 && lPc > rPc) || (l1980 > r1980 && lPc < rPc));

  if (lang === "ko") {
    const wa = hasBatchim(leftName) ? "과" : "와";
    const p1 = gdpRatio
      ? `${year}년 IMF WEO 기준 ${gdpRatio.winner}의 명목 GDP는 ${gdpRatio.loser}의 약 ${gdpRatio.mult}배 규모입니다.`
      : `${year}년 IMF WEO 공식 데이터를 기준으로 ${leftName}${wa} ${rightName}의 핵심 거시지표를 비교합니다.`;
    const p2 = pcDiff
      ? ` 1인당 명목 GDP는 ${pcDiff.winner}${hasBatchim(pcDiff.winner) ? "이" : "가"} ${pcDiff.loser}보다 ${pcDiff.pct}% 높습니다.`
      : "";
    const p3 = flipped
      ? ` 특히 1980년 이후 장기 추이에서 두 국가의 1인당 소득 순위가 역전되는 극적인 변화가 나타났습니다.`
      : "";
    return p1 + p2 + p3;
  }
  if (lang === "ja") {
    const p1 = gdpRatio
      ? `${year}年IMF WEO基準で、${gdpRatio.winner}の名目GDPは${gdpRatio.loser}の約${gdpRatio.mult}倍の規模です。`
      : `${year}年IMF WEO公式データに基づき、${leftName}と${rightName}の主要経済指標を比較します。`;
    const p2 = pcDiff
      ? ` 1人当たり名目GDPでは${pcDiff.winner}が${pcDiff.loser}を+${pcDiff.pct}%上回っています。`
      : "";
    const p3 = flipped
      ? ` 1980年以降の長期推移では、両国の1人当たり所得の逆転が確認できます。`
      : "";
    return p1 + p2 + p3;
  }
  const p1 = gdpRatio
    ? `In ${year} (IMF WEO), ${gdpRatio.winner}'s nominal GDP is ${gdpRatio.mult} times the size of ${gdpRatio.loser}'s.`
    : `Head-to-head macroeconomic comparison between ${leftName} and ${rightName} (${year} IMF WEO).`;
  const p2 = pcDiff
    ? ` On a per-capita basis, ${pcDiff.winner} leads ${pcDiff.loser} by +${pcDiff.pct}%.`
    : "";
  const p3 = flipped
    ? ` Notably, the two economies have swapped the per-capita income lead since 1980.`
    : "";
  return p1 + p2 + p3;
}

export default async function VsMatchupPage({ params }: Props) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  const parsed = parseVsSlug(slug);
  if (!parsed) notFound();

  const normalizedSlug = canonicalVsSlug(parsed.leftRaw, parsed.rightRaw);
  if (slug !== normalizedSlug) {
    permanentRedirect(`/${lang}/vs/${normalizedSlug}`);
  }

  const t = dictionary(lang);
  const origin = siteOrigin();

  let countriesList: Country[] = [];
  try {
    countriesList = await api<Country[]>("/countries");
  } catch {
    return (
      <p className="notice" role="alert">
        {t.unavailable}
      </p>
    );
  }
  const countriesMap = new Map(countriesList.map((c) => [c.code, c]));

  const [leftEntity, rightEntity] = await Promise.all([
    resolveEntity(parsed.leftRaw, countriesMap),
    resolveEntity(parsed.rightRaw, countriesMap),
  ]);
  if (!leftEntity || !rightEntity) notFound();

  // CASE 1: Country vs Country
  if (leftEntity.kind === "country" && rightEntity.kind === "country") {
    const leftC = leftEntity.country;
    const rightC = rightEntity.country;
    const leftName = countryName(leftC.code, leftC.name, lang);
    const rightName = countryName(rightC.code, rightC.name, lang);

    const [comp, seriesData] = await Promise.all([
      api<{ year: number; items: Observation[] }>(
        `/compare?countries=${leftC.code},${rightC.code}&source=imf`,
      ),
      api<{ countries: string[]; items: Observation[] }>(
        `/compare/series?countries=${leftC.code},${rightC.code}&source=imf`,
      ),
    ]).catch(() => [null, null] as const);
    if (!comp || !seriesData) return <p role="alert" className="notice">{t.unavailable}</p>;

    const leftMap = new Map<Metric, number>();
    const rightMap = new Map<Metric, number>();
    for (const item of comp.items) {
      const m = item.indicator as Metric;
      if (item.code === leftC.code) leftMap.set(m, item.value);
      if (item.code === rightC.code) rightMap.set(m, item.value);
    }

    const summaryText = buildCountrySummaryText(
      lang,
      comp.year,
      leftName,
      rightName,
      leftMap,
      rightMap,
      seriesData.items,
      leftC.code,
      rightC.code,
    );

    const lowerIsBetter = new Set<Metric>(["inflation", "debt", "unemployment"]);
    const shareRows: ShareCardRow[] = (
      ["gdp", "gdppc", "ppp", "growth", "debt", "pop"] as Metric[]
    ).map((m) => {
      const lv = leftMap.get(m);
      const rv = rightMap.get(m);
      let winner: "left" | "right" | "tie" = "tie";
      if (lv !== undefined && rv !== undefined && lv !== rv) {
        winner = lowerIsBetter.has(m)
          ? lv < rv
            ? "left"
            : "right"
          : lv > rv
            ? "left"
            : "right";
      }
      return {
        label: t[m],
        leftVal: metricAmount(lv, m, lang),
        rightVal: metricAmount(rv, m, lang),
        winner,
      };
    });

    const rivals = [
      ...rivalCountriesFor(leftC.code)
        .filter((c) => c !== rightC.code)
        .slice(0, 4)
        .map((r) => ({ a: leftC.code, b: r })),
      ...rivalCountriesFor(rightC.code)
        .filter((c) => c !== leftC.code)
        .slice(0, 4)
        .map((r) => ({ a: rightC.code, b: r })),
    ];

    const jsonLd = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Dataset",
          name: `${leftName} vs ${rightName} (${comp.year}) — EconoRank`,
          description: summaryText,
          url: `${origin}/${lang}/vs/${normalizedSlug}`,
          inLanguage: lang,
          creator: {
            "@type": "Organization",
            name: "International Monetary Fund (IMF WEO)",
            url: "https://data.imf.org/en/datasets/IMF.RES:WEO",
          },
          license: "https://www.imf.org/external/terms.htm",
          temporalCoverage: "1980/2031",
        },
        {
          "@type": "FAQPage",
          mainEntity: [
            {
              "@type": "Question",
              name:
                lang === "ko"
                  ? `${leftName}와 ${rightName} 중 어디가 GDP와 1인당 GDP가 더 높나요?`
                  : `How does ${leftName} compare to ${rightName} in GDP and GDP per capita?`,
              acceptedAnswer: {
                "@type": "Answer",
                text: summaryText,
              },
            },
          ],
        },
      ],
    };

    return (
      <>
        <JsonLd data={jsonLd} />
        <section className="vs-hero panel">
          <div className="vs-hero-top">
            <div className="hero-badge">
              <span>IMF WEO {comp.year} · {observationSummary(comp.items, t)}</span>
            </div>
            <ViralShareBar
              lang={lang}
              filename={`econorank-${normalizedSlug}`}
              kicker={`IMF WEO ${comp.year}`}
              leftTitle={leftName}
              rightTitle={rightName}
              headline={summaryText}
              rows={shareRows}
              sharePath={`/${lang}/vs/${normalizedSlug}`}
            />
          </div>

          <div className="vs-combatants">
            <Link href={`/${lang}/countries/${leftC.code}`} className="vs-side left">
              <CountryFlag code={leftC.code} size="lg" />
              <div>
                <span className="mono muted">{leftC.code}</span>
                <h1>{leftName}</h1>
              </div>
            </Link>
            <span className="vs-badge">VS</span>
            <Link href={`/${lang}/countries/${rightC.code}`} className="vs-side right">
              <div>
                <span className="mono muted">{rightC.code}</span>
                <h2>{rightName}</h2>
              </div>
              <CountryFlag code={rightC.code} size="lg" />
            </Link>
          </div>

          <p className="vs-summary-copy">{summaryText}</p>
        </section>

        <CompareLineChart
          countries={[leftC, rightC]}
          observations={seriesData.items}
          lang={lang}
        />

        <section className="panel vs-table-panel">
          <div className="section-head">
            <div>
              <p className="eyebrow">FULL MACRO SCORECARD</p>
              <h2>
                {comp.year} {lang === "ko" ? "9대 공식 지표 맞대결" : lang === "ja" ? "主要9指標 比較" : "9-Indicator Head-to-Head"}
              </h2>
            </div>
            <span className="unit-badge">IMF WEO</span>
          </div>

          <div className="vs-scorecard">
            {metrics.map((m) => {
              const lv = leftMap.get(m);
              const rv = rightMap.get(m);
              const maxAbs = Math.max(
                0.0001,
                Math.abs(lv ?? 0),
                Math.abs(rv ?? 0),
              );
              const lPct = lv !== undefined ? (Math.abs(lv) / maxAbs) * 100 : 0;
              const rPct = rv !== undefined ? (Math.abs(rv) / maxAbs) * 100 : 0;
              const leftBetter =
                lv !== undefined &&
                rv !== undefined &&
                lv !== rv &&
                (lowerIsBetter.has(m) ? lv < rv : lv > rv);
              const rightBetter =
                lv !== undefined &&
                rv !== undefined &&
                lv !== rv &&
                (lowerIsBetter.has(m) ? rv < lv : rv > lv);

              return (
                <div key={m} className="vs-score-row">
                  <div className={`vs-score-val left mono ${leftBetter ? "win" : ""}`}>
                    <strong>{metricAmount(lv, m, lang)}</strong>
                  </div>
                  <div className="vs-score-center">
                    <div className="vs-score-label">
                      <span>{t[m]}</span>
                      <small className="muted">{metricUnit(m)}</small>
                    </div>
                    <div className="vs-dual-bar">
                      <div className="vs-bar-half left">
                        <span data-negative={lv !== undefined && lv < 0} style={{ width: `${lPct}%` }} />
                      </div>
                      <div className="vs-bar-half right">
                        <span data-negative={rv !== undefined && rv < 0} style={{ width: `${rPct}%` }} />
                      </div>
                    </div>
                  </div>
                  <div className={`vs-score-val right mono ${rightBetter ? "win" : ""}`}>
                    <strong>{metricAmount(rv, m, lang)}</strong>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <MatchupPollWidget
          topicKey={`vs:${[leftC.code, rightC.code].sort().join("-").toLowerCase()}`}
          options={[
            { code: leftC.code, label: leftName, flagCode: leftC.code },
            { code: rightC.code, label: rightName, flagCode: rightC.code },
          ]}
          lang={lang}
        />

        <section className="panel vs-related-panel">
          <div className="section-head">
            <div>
              <p className="eyebrow">EXPLORE MORE</p>
              <h2>{t.rivalMatchups}</h2>
            </div>
            <Link href={`/${lang}/vs`} className="btn">
              {t.vsHubNav} →
            </Link>
          </div>
          <div className="vs-mesh-grid">
            {rivals.map(({ a, b }) => {
              const s = canonicalVsSlug(a, b);
              const ca = countriesMap.get(a);
              const cb = countriesMap.get(b);
              if (!ca || !cb) return null;
              return (
                <Link key={s} href={`/${lang}/vs/${s}`} className="vs-mesh-card">
                  <span>
                    <CountryFlag code={a} size="sm" /> {countryName(a, ca.name, lang)}
                  </span>
                  <small className="muted">vs</small>
                  <span>
                    <CountryFlag code={b} size="sm" /> {countryName(b, cb.name, lang)}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
        {comp.items.length > 0 && <AdFit placement="content" lang={lang} />}
      </>
    );
  }

  // CASE 2: Company vs Country (or Country vs Company, or Company vs Company)
  const companySide =
    leftEntity.kind === "company"
      ? leftEntity.company
      : rightEntity.kind === "company"
        ? rightEntity.company
        : null;
  const countrySide =
    leftEntity.kind === "country"
      ? leftEntity.country
      : rightEntity.kind === "country"
        ? rightEntity.country
        : null;

  if (companySide && countrySide) {
    const [p0, p1] = await Promise.all([
      api<RankingPage>("/rankings?indicator=gdp&source=imf&page=0&size=100"),
      api<RankingPage>("/rankings?indicator=gdp&source=imf&page=1&size=100"),
    ]).catch(() => [null, null] as const);
    if (!p0 || !p1 || !p0.items.length || p0.year !== p1.year ||
        p0.items.length + p1.items.length !== p0.total) {
      return <p role="alert" className="notice">{t.unavailable}</p>;
    }
    const gdpRankings: Ranking[] = [...p0.items, ...p1.items];
    const targetRow = gdpRankings.find((r) => r.code === countrySide.code);
    const countryGdp = targetRow && targetRow.value > 0 ? targetRow.value : undefined;
    const gdpText = countryGdp === undefined ? "—" : `$${amount(countryGdp, lang)}`;
    const cName = countryName(countrySide.code, countrySide.name, lang);

    // Equivalent GDP rank if this company were a country
    const virtualRank =
      gdpRankings.filter((r) => r.value > companySide.marketCap).length + 1;
    const ratio = countryGdp === undefined ? null : companySide.marketCap / countryGdp;

    const headline = ratio === null
      ? `${cName} · ${p0.year} ${t.gdp} · ${t.missing}`
      : lang === "ko"
        ? `${companySide.name}의 시가총액(${amount(companySide.marketCap, lang)} 달러)은 국가 명목 GDP 순위에 대입하면 세계 ${virtualRank}위 수준이며, ${cName}의 ${p0.year}년 명목 GDP(${amount(countryGdp, lang)} 달러)의 ${(ratio * 100).toFixed(1)}% 규모입니다.`
        : lang === "ja"
          ? `${companySide.name}の時価総額（${amount(companySide.marketCap, lang)}ドル）を国家GDP順位に当てはめると世界第${virtualRank}位相当で、${cName}の名目GDPの${(ratio * 100).toFixed(1)}%にあたります。`
          : `With a market cap of $${amount(companySide.marketCap, lang)}, ${companySide.name} would rank #${virtualRank} among national GDPs — equivalent to ${(ratio * 100).toFixed(1)}% of ${cName}'s annual GDP ($${amount(countryGdp, lang)}).`;

    const shareRows: ShareCardRow[] = [
      {
        label: lang === "ko" ? "시가총액 vs 명목 GDP (US$)" : "Market Cap vs Nominal GDP",
        leftVal: `$${amount(companySide.marketCap, lang)}`,
        rightVal: gdpText,
        winner: ratio === null || ratio === 1 ? "tie" : ratio > 1 ? "left" : "right",
      },
      {
        label: lang === "ko" ? "세계 경제 순위 환산" : "World Rank Equivalent",
        leftVal: `#${virtualRank} (GDP)`,
        rightVal: targetRow ? `#${targetRow.rank}` : "—",
        winner:
          !targetRow || virtualRank === targetRow.rank ? "tie" : virtualRank < targetRow.rank ? "left" : "right",
      },
      {
        label: lang === "ko" ? "글로벌 시총 순위 / 주가" : "Global Cap Rank / Price",
        leftVal: `#${companySide.rank} · $${companySide.priceUsd.toFixed(2)}`,
        rightVal: `${p0.year} IMF WEO`,
      },
    ];

    const nearbyLadder = gdpRankings
      .filter((r) => Math.abs(r.rank - virtualRank) <= 3 || r.code === countrySide.code)
      .slice(0, 8);

    return (
      <>
        <section className="vs-hero panel">
          <div className="vs-hero-top">
            <div className="hero-badge">
              <span>COMPANY CAP VS NATIONAL GDP</span>
            </div>
            <ViralShareBar
              lang={lang}
              filename={`econorank-${normalizedSlug}`}
              kicker="COMPANY VS COUNTRY"
              leftTitle={companySide.name}
              rightTitle={cName}
              headline={headline}
              rows={shareRows}
              sharePath={`/${lang}/vs/${normalizedSlug}`}
            />
          </div>

          <div className="vs-combatants">
            <div className="vs-side left">
              <CompanyLogo symbol={companySide.symbol} name={companySide.name} size="md" />
              <div>
                <span className="mono muted">{companySide.symbol}</span>
                <h1>{companySide.name}</h1>
              </div>
            </div>
            <span className="vs-badge">VS</span>
            <Link href={`/${lang}/countries/${countrySide.code}`} className="vs-side right">
              <div>
                <span className="mono muted">{countrySide.code}</span>
                <h2>{cName}</h2>
              </div>
              <CountryFlag code={countrySide.code} size="lg" />
            </Link>
          </div>

          <p className="vs-summary-copy">{headline}</p>

          <div className="stats" style={{ marginTop: 18, marginBottom: 0 }}>
            <div className="stat-card">
              <span className="stat-label">{companySide.name} · {t.marketCap}</span>
              <strong className="stat-value mono">${amount(companySide.marketCap, lang)}</strong>
              <small className="stat-sub">
                {lang === "ko"
                  ? `명목 GDP 기준 ${virtualRank}위 규모`
                  : `Equivalent to #${virtualRank} World GDP`}
              </small>
            </div>
            <div className="stat-card">
              <span className="stat-label">{cName} · {t.gdp}</span>
              <strong className="stat-value mono">{gdpText}</strong>
              <small className="stat-sub">
                {targetRow ? `#${targetRow.rank} IMF WEO (${p0.year})` : "IMF WEO"}
              </small>
            </div>
            <div className="stat-card">
              <span className="stat-label">
                {lang === "ko" ? "시가총액 ÷ 명목 GDP" : "Cap-to-GDP Ratio"}
              </span>
              <strong className="stat-value mono">{ratio === null ? "—" : `${(ratio * 100).toFixed(1)}%`}</strong>
              <small className="stat-sub">
                {ratio === null ? t.missing : lang === "ko"
                  ? `연간 명목 GDP의 ${ratio.toFixed(2)}배`
                  : `${ratio.toFixed(2)}× annual GDP`}
              </small>
            </div>
          </div>
        </section>

        <section className="panel vs-table-panel">
          <div className="section-head">
            <div>
              <p className="eyebrow">SCALE LADDER</p>
              <h2>{t.companyVsCountryTitle}</h2>
            </div>
            <Link href={`/${lang}/vs#combined`} className="btn">
              TOP 100 →
            </Link>
          </div>
          <div className="comparison-rows" style={{ padding: "0 26px 22px" }}>
            {[
              {
                key: `co-${companySide.symbol}`,
                isCo: true,
                label: `${companySide.name} (${companySide.symbol})`,
                code: companySide.countryCode,
                val: companySide.marketCap,
                rankLabel: `#${virtualRank}`,
              },
              ...nearbyLadder.map((r) => ({
                key: r.code,
                isCo: false,
                label: countryName(r.code, r.name, lang),
                code: r.code,
                val: r.value,
                rankLabel: `#${r.rank}`,
              })),
            ]
              .sort((a, b) => b.val - a.val)
              .map((row) => {
                const topV = Math.max(
                  companySide.marketCap,
                  ...nearbyLadder.map((x) => x.value),
                  1,
                );
                return (
                  <div key={row.key} className="comparison-row">
                    <div className="comparison-row-top">
                      <span className="comparison-country">
                        <span className="mono muted" style={{ minWidth: 52 }}>
                          {row.rankLabel}
                        </span>
                        {row.code && <CountryFlag code={row.code} size="sm" />}
                        <strong>{row.label}</strong>
                      </span>
                      <strong className="mono">${amount(row.val, lang)}</strong>
                    </div>
                    <div className="comparison-bar">
                      <span
                        style={{
                          width: `${Math.max(3, (row.val / topV) * 100)}%`,
                          background: row.isCo ? "#10b981" : "var(--obsidian)",
                        }}
                      />
                    </div>
                  </div>
                );
              })}
          </div>
        </section>

        <MatchupPollWidget
          topicKey={`vs:${normalizedSlug}`}
          options={[
            {
              code: companySide.symbol,
              label: companySide.name,
              flagCode: companySide.countryCode || undefined,
            },
            { code: countrySide.code, label: cName, flagCode: countrySide.code },
          ]}
          lang={lang}
        />

        <section className="panel vs-related-panel">
          <div className="section-head">
            <div>
              <p className="eyebrow">MORE COMPANY VS COUNTRY</p>
              <h2>{t.rivalMatchups}</h2>
            </div>
          </div>
          <div className="vs-mesh-grid">
            {FEATURED_COMPANY_VS_COUNTRY.slice(0, 8).map((m) => {
              const s = canonicalVsSlug(m.symbol, m.country);
              const c = countriesMap.get(m.country);
              return (
                <Link key={s} href={`/${lang}/vs/${s}`} className="vs-mesh-card">
                  <span className="mono">{m.symbol}</span>
                  <small className="muted">vs</small>
                  <span>
                    <CountryFlag code={m.country} size="sm" />{" "}
                    {c ? countryName(m.country, c.name, lang) : m.country}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
        {countryGdp !== undefined && <AdFit placement="content" lang={lang} />}
      </>
    );
  }

  // CASE 3: Company vs Company
  if (leftEntity.kind === "company" && rightEntity.kind === "company") {
    const lc = leftEntity.company;
    const rc = rightEntity.company;
    const ratio =
      lc.marketCap > 0 && rc.marketCap > 0
        ? lc.marketCap >= rc.marketCap
          ? `${lc.name} ${(lc.marketCap / rc.marketCap).toFixed(2)}×`
          : `${rc.name} ${(rc.marketCap / lc.marketCap).toFixed(2)}×`
        : "";
    const shareRows: ShareCardRow[] = [
      {
        label: t.marketCap,
        leftVal: `$${amount(lc.marketCap, lang)}`,
        rightVal: `$${amount(rc.marketCap, lang)}`,
        winner: lc.marketCap >= rc.marketCap ? "left" : "right",
      },
      {
        label: "Global Rank",
        leftVal: `#${lc.rank}`,
        rightVal: `#${rc.rank}`,
        winner: lc.rank <= rc.rank ? "left" : "right",
      },
      {
        label: "Share Price (USD)",
        leftVal: `$${lc.priceUsd.toFixed(2)}`,
        rightVal: `$${rc.priceUsd.toFixed(2)}`,
      },
    ];
    return (
      <>
        <section className="vs-hero panel">
          <div className="vs-hero-top">
            <div className="hero-badge">
              <span>MARKET CAP HEAD-TO-HEAD</span>
            </div>
            <ViralShareBar
              lang={lang}
              filename={`econorank-${normalizedSlug}`}
              kicker="MARKET CAP VS"
              leftTitle={lc.name}
              rightTitle={rc.name}
              headline={`${lc.name} ($${amount(lc.marketCap, lang)}) vs ${rc.name} ($${amount(rc.marketCap, lang)}) · ${ratio}`}
              rows={shareRows}
              sharePath={`/${lang}/vs/${normalizedSlug}`}
            />
          </div>
          <div className="vs-combatants">
            <div className="vs-side left">
              <CompanyLogo symbol={lc.symbol} name={lc.name} size="md" />
              <div>
                <span className="mono muted">#{lc.rank} · {lc.symbol}</span>
                <h1>{lc.name}</h1>
                <strong className="mono">${amount(lc.marketCap, lang)}</strong>
              </div>
            </div>
            <span className="vs-badge">VS</span>
            <div className="vs-side right">
              <div>
                <span className="mono muted">#{rc.rank} · {rc.symbol}</span>
                <h2>{rc.name}</h2>
                <strong className="mono">${amount(rc.marketCap, lang)}</strong>
              </div>
              <CompanyLogo symbol={rc.symbol} name={rc.name} size="md" />
            </div>
          </div>
        </section>
        <MatchupPollWidget
          topicKey={`vs:${normalizedSlug}`}
          options={[
            { code: lc.symbol, label: lc.name, flagCode: lc.countryCode || undefined },
            { code: rc.symbol, label: rc.name, flagCode: rc.countryCode || undefined },
          ]}
          lang={lang}
        />
        <AdFit placement="content" lang={lang} />
      </>
    );
  }

  notFound();
}
