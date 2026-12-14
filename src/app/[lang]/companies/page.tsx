import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { api, amount, type CompanyFeed } from "@/lib/api";
import { countryName } from "@/lib/geography";
import { dictionary, isLocale } from "@/lib/i18n";
import { buildPageMetadata, siteOrigin } from "@/lib/seo";
import CountryFlag from "@/components/CountryFlag";
import CompanyLogo from "@/components/CompanyLogo";
import CompaniesExplorer from "@/components/CompaniesExplorer";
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
    path: "/companies",
    title: `${t.companies} · ${t.marketCap}`,
    description: t.companiesLead,
    keywords: [t.companies, t.marketCap, "NASDAQ", "NYSE", "KRX", "EconoRank"],
  });
}

export default async function CompaniesPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = dictionary(lang);

  let feed: CompanyFeed | undefined;
  try {
    feed = await api<CompanyFeed>("/companies?limit=250");
  } catch {}

  const topFive = feed?.items.slice(0, 5) ?? [];
  const columns = [topFive.slice(0, 2), topFive.slice(2)].filter((col) => col.length);
  const cap = (col: typeof topFive) => col.reduce((sum, c) => sum + c.marketCap, 0);
  const top100Cap =
    feed?.items.slice(0, 100).reduce((sum, c) => sum + c.marketCap, 0) ?? 0;
  const origin = siteOrigin();
  const companiesJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Dataset",
        name: `${t.companies} · ${t.marketCap} — EconoRank`,
        description: t.companiesLead,
        url: `${origin}/${lang}/companies`,
        inLanguage: lang,
        creator: {
          "@type": "Organization",
          name: "EconoRank (sourced from CompaniesMarketCap)",
          url: `${origin}/${lang}`,
        },
        license: `${origin}/${lang}/terms`,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "EconoRank", item: `${origin}/${lang}` },
          { "@type": "ListItem", position: 2, name: t.companies, item: `${origin}/${lang}/companies` },
        ],
      },
      ...(feed && feed.items.length > 0
        ? [
            {
              "@type": "ItemList",
              name: `${t.globalTop250} — ${t.marketCap}`,
              numberOfItems: Math.min(10, feed.items.length),
              itemListElement: feed.items.slice(0, 10).map((c) => ({
                "@type": "ListItem",
                position: c.rank,
                name: `${c.name} (${c.symbol})`,
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <>
      <JsonLd data={companiesJsonLd} />
      <section className="hero equity-hero">
        <div className="hero-copy">
          <div className="hero-badge">
            <span className="sync-dot" aria-hidden="true" />
            <span>{t.companiesBadge}</span>
          </div>
          <h1>{lang === "ko" ? "세계 기업 시가총액 순위" : t.companiesHeadline}</h1>
          <p className="lead">{t.companiesLead}</p>
          <div className="hero-actions">
            <a className="button button-bright" href="#companies">{t.exploreCompanies} ↓</a>
            <Link className="button button-glass" href={`/${lang}`}>{t.rankings} →</Link>
          </div>
        </div>
        <div className="equity-visual">
          <p>TOP 5 · {t.marketCap} <span>US$</span></p>
          {columns.length ? (
            <div className="equity-map" style={{
              gridTemplateColumns: columns.map((col) => `minmax(0, ${cap(col)}fr)`).join(" "),
            }}>
              {columns.map((col) => (
                <div key={col[0].symbol} style={{
                  gridTemplateRows: col.map((c) => `minmax(64px, ${c.marketCap}fr)`).join(" "),
                }}>
                  {col.map((c) => (
                    <a key={c.symbol} href="#companies" className={`equity-tile tile-${c.rank}`} title={c.name}>
                      <CompanyLogo symbol={c.symbol} name={c.name} />
                      <span><small>#{c.rank} · {c.symbol}</small><strong>{amount(c.marketCap, lang)}</strong></span>
                    </a>
                  ))}
                </div>
              ))}
            </div>
          ) : <p>{t.unavailable}</p>}
        </div>
      </section>

      <section className="stats" aria-label={t.marketCap}>
        <div className="stat-card">
          <span className="stat-label">{t.listedCompanies}</span>
          <strong className="stat-value">
            {feed ? feed.total.toLocaleString() : "—"}
          </strong>
          <small className="stat-sub">
            {t.byExchange} ({feed?.exchanges?.length ?? 0})
          </small>
        </div>
        <div className="stat-card">
          <span className="stat-label">{t.top100Cap}</span>
          <strong className="stat-value">
            {top100Cap > 0 ? amount(top100Cap, lang) : "—"}
          </strong>
          <small className="stat-sub">US$</small>
        </div>
        <div className="stat-card">
          <span className="stat-label">{t.topCompany}</span>
          <strong className="stat-value source-stat">
            {feed?.items[0] ? (
              <>
                {feed.items[0].name} <small>{feed.items[0].symbol}</small>
              </>
            ) : (
              "—"
            )}
          </strong>
          <small className="stat-sub stat-live">
            <span className="sync-dot" aria-hidden="true" />
            {feed?.items[0]
              ? `${amount(feed.items[0].marketCap, lang)} US$ · ${
                  feed.items[0].countryCode
                    ? countryName(
                        feed.items[0].countryCode,
                        feed.items[0].country,
                        lang,
                      )
                    : feed.items[0].country
                }`
              : lang === "ko"
                ? "5분마다 자동 갱신"
                : "Auto-refreshed every 5 min"}
          </small>
        </div>
      </section>

      <section id="companies" className="panel rankings">
        <div className="section-head">
          <div>
            <p className="eyebrow">GLOBAL EQUITY RANKINGS · LIVE</p>
            <h2>{t.companies} · {t.marketCap}</h2>
          </div>
          <span className="unit-badge">LIVE · US$</span>
        </div>

        {!feed ? (
          <div className="panel-pad">
            <p className="notice" role="alert">
              {t.unavailable}
            </p>
          </div>
        ) : (
          <CompaniesExplorer initialFeed={feed} lang={lang} />
        )}
      </section>
    </>
  );
}
