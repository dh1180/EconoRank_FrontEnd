"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import CountryFlag from "./CountryFlag";
import shapes from "@/lib/atlas.json";

// Simplified Natural Earth 1:110m admin-0 outlines (public domain).
// https://www.naturalearthdata.com/ • [ISO, SVG path, label x, label y].
// Small islands and microstates are represented by points at this scale.
const land = shapes as [string, string, number, number][];
const aliases: Record<string, string> = { XKX: "KOS", PSE: "WBG" };
const colors = ["#b4f6bc", "#50dcb1", "#28ab9c", "#347979", "#325562"];
const bands = [5, 20, 50, 100];
const legend = ["1–5", "6–20", "21–50", "51–100", "101+"];
function shade(rank: number) {
  return colors[bands.filter((limit) => rank > limit).length];
}

type Entry = { code: string; name: string; rank: number; amount: string; value: number };

export default function EconomicAtlas({
  rows, lang, heading, title, year, unit, view, country, rank, empty,
}: {
  rows: Entry[];
  lang: string;
  heading: string;
  title: string;
  year?: number;
  unit: string;
  view: string;
  country: string;
  rank: string;
  empty: string;
}) {
  const byCode = useMemo(() => new Map(rows.map((r) => [r.code, r])), [rows]);
  const [showLeaders, setShowLeaders] = useState(false);
  const [code, setCode] = useState(rows[0]?.code);
  const active = byCode.get(code) ?? rows[0];
  const location = active && land.find(([id]) => id === active.code || aliases[id] === active.code);
  const peak = Math.max(...rows.slice(0, 5).map((r) => Math.abs(r.value)), 1e-9);
  return (
    <section className="atlas" data-leaders={showLeaders} aria-label={heading}>
      <div className="atlas-heading">
        <div className="atlas-topline">
          <p><span aria-hidden="true" />{heading} <b> / </b> IMF WEO</p>
          <div className="atlas-mode" role="group" aria-label={heading}>
            <button type="button" aria-pressed={!showLeaders} onClick={() => setShowLeaders(false)}>
              {lang === "ko" ? "지도" : lang === "ja" ? "地図" : "Map"}
            </button>
            <button type="button" aria-pressed={showLeaders} onClick={() => setShowLeaders(true)}>Top 5</button>
          </div>
        </div>
        <h1>{title} <small>{[year, unit].filter(Boolean).join(" · ")}</small></h1>
      </div>
      <div className="atlas-board">
        <ol>
          {rows.slice(0, 5).map((row) => (
            <li key={row.code}>
              <Link href={`/${lang}/countries/${row.code}`}
                onPointerEnter={() => setCode(row.code)} onFocus={() => setCode(row.code)}
                data-active={active?.code === row.code}>
                <small>{String(row.rank).padStart(2, "0")}</small>
                <CountryFlag code={row.code} />
                <span>{row.name}</span>
                <strong>{row.amount}</strong>
                <i aria-hidden="true" style={{ width: `${Math.abs(row.value) / peak * 100}%` }} />
              </Link>
            </li>
          ))}
        </ol>
        {!rows.length && <p>{empty}</p>}
        <a className="atlas-more" href="#rankings">{view} <span aria-hidden="true">↓</span></a>
      </div>
      <div className="atlas-visual">
        <div className="atlas-map" dir="ltr">
          <svg viewBox="0 0 1600 720" aria-hidden="true" focusable="false">
            <defs>
              <pattern id="atlas-dots" width="8" height="8" patternUnits="userSpaceOnUse">
                <circle cx="4" cy="4" r="1.7" fill="#c7fff4" opacity=".15" />
              </pattern>
              <pattern id="atlas-grid" width="100" height="100" patternUnits="userSpaceOnUse">
                <path d="M100 0H0V100" fill="none" stroke="#a3e4d6" opacity=".12" strokeWidth="2"/>
                <path d="M0 6V0H6" fill="none" stroke="#a3e4d6" opacity=".3" strokeWidth="2"/>
              </pattern>
            </defs>
            <rect width="1600" height="720" fill="url(#atlas-grid)" />
            {land.map(([id, path]) => {
              const row = byCode.get(id) ?? byCode.get(aliases[id]);
              return (
                <path key={id} d={path} fillRule="evenodd"
                  fill={!row ? "#263a40" : row === active ? "#ffdb8b" : shade(row.rank)}
                  stroke="#092c31" strokeWidth="1.65" strokeLinejoin="round"
                  className={row ? "atlas-land" : undefined}
                  onPointerEnter={(e) => e.pointerType === "mouse" && row && setCode(row.code)}
                  onClick={() => row && setCode(row.code)}
                />
              );
            })}
            <rect width="1600" height="720" fill="url(#atlas-dots)" pointerEvents="none" />
            {location && (
              <g transform={`translate(${location[2]} ${location[3]})`} pointerEvents="none">
                <circle r="28" fill="#122c2b" opacity=".22" />
                <circle r="18" fill="none" stroke="#fff" strokeWidth="2" />
                <circle r="10" fill="#0c1b38" stroke="#fff" strokeWidth="5" />
              </g>
            )}
          </svg>
          {active && location && (
            <span className="atlas-pin" style={{
              left: `${Math.max(18, Math.min(82, location[2] / 16))}%`,
              top: `${location[3] / 7.2}%`,
            }}>
              {active.code} <b>{active.amount}</b>
            </span>
          )}
        </div>
        {active && (
          <div className="atlas-key">
            <div className="atlas-legend">
              <strong>{rank}</strong>
              {legend.map((label, i) => (
                <span key={label}><i style={{ background: colors[i] }} />{label}</span>
              ))}
            </div>
            <div className="atlas-selection">
              <CountryFlag code={active.code} size="sm" />
              <select aria-label={country} value={active.code} onChange={(e) => setCode(e.target.value)}>
                {rows.map((r) => <option key={r.code} value={r.code}>#{r.rank} {r.name}{r === active && !location ? " · " + r.amount : ""}</option>)}
              </select>
              <strong className="atlas-amount">{active.amount}</strong>
              <Link href={`/${lang}/countries/${active.code}`} aria-label={`${active.name} · ${active.amount}`}>↗</Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
