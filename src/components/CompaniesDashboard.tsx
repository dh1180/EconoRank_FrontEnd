"use client";

import AdFit from "@/components/AdFit";
import { useState } from "react";
import Link from "next/link";
import { amount, type CompanyFeed } from "@/lib/api";
import { countryName } from "@/lib/geography";
import { dictionary, type Locale } from "@/lib/i18n";
import CompanyLogo from "./CompanyLogo";
import CompaniesExplorer, { marketTime } from "./CompaniesExplorer";

export default function CompaniesDashboard({ initialFeed, lang }: {
  initialFeed: CompanyFeed;
  lang: Locale;
}) {
  const [feed, setFeed] = useState(initialFeed);
  const t = dictionary(lang);
  const topFive = feed.items.slice(0, 5);
  const columns = [topFive.slice(0, 2), topFive.slice(2)].filter((col) => col.length);
  const cap = (col: typeof topFive) => col.reduce((sum, c) => sum + c.marketCap, 0);
  const top100Cap =
    feed.items.slice(0, 100).reduce((sum, c) => sum + c.marketCap, 0);

  return (
    <>
      <section className="hero equity-hero">
        <div className="hero-copy">
          <div className="hero-badge">
            <span className="sync-dot" aria-hidden="true" />
            <span>{t.lastUpdated} · {marketTime(feed.updatedAt, lang)}</span>
          </div>
          <h1>{lang === "ko" ? "세계 기업 시가총액 순위" : t.companiesHeadline}</h1>
          <p className="lead">{t.companiesLead}</p>
          <div className="hero-actions">
            <a className="button button-bright" href="#companies">{t.exploreCompanies} ↓</a>
            <Link className="button button-glass" href={`/${lang}`}>{t.rankings} →</Link>
          </div>
        </div>
        <div className="equity-visual">
          <p>{lang === "ko" ? "세계 상위 5개 기업" : "GLOBAL TOP 5"} <span>US$</span></p>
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
            {feed.total.toLocaleString(lang)}
          </strong>
          <small className="stat-sub">
            {lang === "ko" ? `거래소 ${feed.exchanges?.length ?? 0}곳` : t.byExchange}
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
            {feed.items[0] ? (
              <>
                {feed.items[0].name} <small>{feed.items[0].symbol}</small>
              </>
            ) : (
              "—"
            )}
          </strong>
          <small className="stat-sub stat-live">
            <span className="sync-dot" aria-hidden="true" />
            {feed.items[0]
              ? `${amount(feed.items[0].marketCap, lang)} US$ · ${
                  feed.items[0].countryCode
                    ? countryName(
                        feed.items[0].countryCode,
                        feed.items[0].country,
                        lang,
                      )
                    : feed.items[0].country
                }`
              : "—"}
          </small>
        </div>
      </section>

      {feed.items.length > 0 && <AdFit placement="ranking" lang={lang} />}

      <section id="companies" className="panel rankings">
        <div className="section-head">
          <div>
            <p className="eyebrow">EQUITY RANKINGS</p>
            <h2>{lang === "ko" ? "기업별 시가총액" : t.marketCap}</h2>
          </div>
          <span className="unit-badge">US$</span>
        </div>

        <CompaniesExplorer initialFeed={feed} lang={lang} onGlobalFeed={setFeed} />
      </section>
    </>
  );
}
