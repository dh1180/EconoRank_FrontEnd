"use client";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  metricAmount,
  metricUnit,
  observationSummary,
  type Metric,
} from "@/lib/api";
import { dictionary, type Locale } from "@/lib/i18n";
import { countryName, regionName } from "@/lib/geography";
import { COMPARE_COLORS } from "@/lib/palette";
import CountryFlag from "@/components/CountryFlag";

type SeriesPayload = {
  indicator: string;
  source: string;
  countries: { code: string; name: string; region: string }[];
  years: Record<string, { code: string; value: number; status: string }[]>;
};

const RACE_METRICS: Metric[] = ["gdp", "gdppc", "ppp", "ppppc", "pop", "debt"];

function colorForCode(code: string): string {
  let hash = 0;
  for (let i = 0; i < code.length; i++) hash = (hash * 31 + code.charCodeAt(i)) | 0;
  return COMPARE_COLORS[Math.abs(hash) % COMPARE_COLORS.length];
}

export default function BarChartRace({
  lang,
  initialData,
}: {
  lang: Locale;
  initialData?: SeriesPayload | null;
}) {
  const t = dictionary(lang);
  const [metric, setMetric] = useState<Metric>("gdp");
  const [payload, setPayload] = useState<SeriesPayload | null>(initialData ?? null);
  const [loading, setLoading] = useState(!initialData);
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(850);
  const [regionFilter, setRegionFilter] = useState<string>("ALL");
  const [pinCode, setPinCode] = useState<string>("");

  useEffect(() => {
    if (metric === "gdp" && initialData) {
      setPayload(initialData);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetch(`/api/rankings/series?indicator=${metric}&source=imf`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: SeriesPayload | null) => {
        if (!cancelled) setPayload(d);
      })
      .catch(() => { if (!cancelled) setPayload(null); })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [metric, initialData]);

  const sortedYears = useMemo(() => {
    if (!payload) return [];
    return Object.keys(payload.years)
      .map(Number)
      .sort((a, b) => a - b);
  }, [payload]);

  const [yearIdx, setYearIdx] = useState(0);

  useEffect(() => {
    setYearIdx(0);
    setPlaying(false);
  }, [metric]);

  useEffect(() => {
    if (!playing || sortedYears.length < 2) return;
    if (yearIdx >= sortedYears.length - 1) setPlaying(false);
  }, [playing, sortedYears, yearIdx]);

  useEffect(() => {
    if (!playing || sortedYears.length === 0) return;
    const id = window.setInterval(() => {
      setYearIdx((prev) => Math.min(prev + 1, sortedYears.length - 1));
    }, speedMs);
    return () => window.clearInterval(id);
  }, [playing, speedMs, sortedYears]);

  const countryMeta = useMemo(() => {
    const m = new Map<string, { name: string; region: string }>();
    for (const c of payload?.countries ?? []) {
      m.set(c.code, { name: c.name, region: c.region });
    }
    return m;
  }, [payload]);

  const regions = useMemo(() => {
    const s = new Set<string>();
    for (const c of payload?.countries ?? []) {
      if (c.region) s.add(c.region);
    }
    return ["ALL", ...[...s].sort()];
  }, [payload]);

  useEffect(() => {
    if (!payload || loading) return;
    if (!regions.includes(regionFilter)) setRegionFilter("ALL");
    if (pinCode && !countryMeta.has(pinCode)) setPinCode("");
  }, [payload, loading, regionFilter, regions, pinCode, countryMeta]);

  const activeYear = sortedYears[yearIdx] ?? 1980;
  const frameRows = useMemo(() => {
    if (!payload) return [];
    const raw = payload.years[String(activeYear)] ?? [];
    const filtered =
      regionFilter === "ALL"
        ? raw
        : raw.filter((r) => countryMeta.get(r.code)?.region === regionFilter);
    return filtered.map((r, i) => ({
      ...r,
      rank: i + 1,
      name: countryMeta.get(r.code)?.name ?? r.code,
    }));
  }, [payload, activeYear, regionFilter, countryMeta]);

  const unit = metricUnit(metric);
  const summary = observationSummary(frameRows, t);
  const pinOptions = (payload?.countries ?? []).filter(
    (c) => regionFilter === "ALL" || c.region === regionFilter,
  );
  const top15 = frameRows.slice(0, 15);
  const pinnedOutside =
    pinCode && !top15.some((r) => r.code === pinCode)
      ? frameRows.find((r) => r.code === pinCode)
      : undefined;
  const displayRows = pinnedOutside ? [...top15, pinnedOutside] : top15;
  const leaderVal = Math.max(1, top15[0]?.value ?? 1);

  // Move a country smoothly between rank slots, including two-line mobile rows.
  const listRef = useRef<HTMLOListElement>(null);
  const positions = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const next = new Map<string, number>();
    const animate = playing && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    listRef.current?.querySelectorAll<HTMLLIElement>("li[data-code]").forEach((node) => {
      const code = node.dataset.code!;
      const top = node.offsetTop;
      const previous = positions.current.get(code);
      next.set(code, top);
      if (animate && previous !== undefined && previous !== top && node.animate) {
        node.animate(
          [{ transform: `translateY(${previous - top}px)` }, { transform: "translateY(0)" }],
          { duration: Math.min(speedMs * 0.75, 600), easing: "cubic-bezier(.2,.7,.2,1)" },
        );
      }
    });
    positions.current = next;
  }, [activeYear, playing, speedMs, loading, frameRows, pinCode]);

  function handleTogglePlay() {
    if (!playing && yearIdx >= sortedYears.length - 1) {
      setYearIdx(0);
    }
    setPlaying((p) => !p);
  }

  return (
    <section className="panel bar-race-panel">
      <div className="section-head">
        <div>
          <p className="eyebrow">TIMELINE BAR CHART RACE · 1980–2031</p>
          <h2>
            {t[metric]} {unit && <span className="trend-range">({unit})</span>}
          </h2>
        </div>
        <select className="race-metric" aria-label={lang === "ko" ? "레이스 지표" : t.rankings}
          value={metric} onChange={(e) => setMetric(e.target.value as Metric)}>
          {RACE_METRICS.map((m) => <option key={m} value={m}>{t[m]}</option>)}
        </select>
        <div className="tabs" role="tablist">
          {RACE_METRICS.map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={metric === m}
              className={`tab-btn ${metric === m ? "active" : ""}`}
              onClick={() => setMetric(m)}
            >
              {t[m]}
            </button>
          ))}
        </div>
      </div>

      <div className="bar-race-controls">
        <button type="button" className="button bar-race-play" disabled={loading || sortedYears.length < 2} onClick={handleTogglePlay}>
          {playing ? `⏸ ${t.pauseRace}` : `▶ ${t.playRace}`}
        </button>

        <input
          type="range"
          className="bar-race-slider"
          disabled={loading || sortedYears.length < 2}
          min={0}
          max={Math.max(0, sortedYears.length - 1)}
          value={yearIdx}
          onChange={(e) => {
            setPlaying(false);
            setYearIdx(Number(e.target.value));
          }}
          aria-label={t.year}
          aria-valuetext={String(activeYear)}
        />

        <span className="bar-race-year-readout mono">{loading || !sortedYears.length ? "—" : activeYear}</span>

        <div className="bar-race-SpeedAndPin">
          {(
            [
              [1700, "0.5x"],
              [850, "1x"],
              [425, "2x"],
            ] as const
          ).map(([ms, lbl]) => (
            <button
              key={lbl}
              type="button"
              className={`pill ${speedMs === ms ? "active" : ""}`}
              aria-pressed={speedMs === ms}
              onClick={() => setSpeedMs(ms)}
            >
              {lbl}
            </button>
          ))}
          <select
            className="bar-race-select"
            value={regionFilter}
            onChange={(e) => {
              const nextRegion = e.target.value;
              if (nextRegion !== "ALL" && countryMeta.get(pinCode)?.region !== nextRegion) {
                setPinCode("");
              }
              setRegionFilter(nextRegion);
            }}
            aria-label={lang === "ko" ? "권역" : "Region"}
          >
            {regions.map((r) => (
              <option key={r} value={r}>
                {r === "ALL" ? (lang === "ko" ? "전 세계" : t.allRegions) : regionName(r, lang)}
              </option>
            ))}
          </select>
          <select
            className="bar-race-select"
            value={pinCode}
            onChange={(e) => setPinCode(e.target.value)}
            aria-label={lang === "ko" ? "국가 추적" : "Pin country"}
          >
            <option value="">{lang === "ko" ? "국가 추적 없음" : "No pin"}</option>
            {pinOptions.map((c) => (
              <option key={c.code} value={c.code}>
                {countryName(c.code, c.name, lang)} ({c.code})
              </option>
            ))}
          </select>
        </div>
      </div>

      {!loading && summary && (
        <p className="race-source">{activeYear} · IMF WEO · {summary}</p>
      )}
      <div className="bar-race-stage">
        <div className="bar-race-watermark-year mono" aria-hidden="true">
          {!loading && sortedYears.length > 0 && activeYear}
        </div>
        {loading ? (
          <p className="muted" style={{ padding: "2rem", textAlign: "center" }}>
            {t.loading}
          </p>
        ) : !displayRows.length ? (
          <p className="notice" role="status">{payload ? t.empty : t.unavailable}</p>
        ) : (
          <ol className="bar-race-list" ref={listRef}>
            {displayRows.map((row) => {
              const pct = Math.max(3, (row.value / leaderVal) * 100);
              const isPinned = row.code === pinCode;
              const barColor = isPinned ? "#0d9488" : colorForCode(row.code);
              return (
                <li
                  key={row.code}
                  data-code={row.code}
                  className={`bar-race-row ${isPinned ? "pinned" : ""}`}
                >
                  <span className="bar-race-rank mono">
                    #{String(row.rank).padStart(2, "0")}
                  </span>
                  <Link
                    href={`/${lang}/countries/${row.code}`}
                    className="bar-race-country"
                  >
                    <CountryFlag code={row.code} size="sm" />
                    <span>{countryName(row.code, row.name, lang)}</span>
                  </Link>
                  <div className="bar-race-track">
                    <span
                      className="bar-race-fill"
                      style={{
                        width: `${pct}%`,
                        transitionDuration: `${speedMs * 0.82}ms`,
                        background: barColor,
                      }}
                    />
                  </div>
                  <strong className="bar-race-val mono">
                    {metricAmount(row.value, metric, lang)}
                  </strong>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
}
