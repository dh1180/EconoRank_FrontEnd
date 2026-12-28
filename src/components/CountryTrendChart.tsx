"use client";
import { useState } from "react";
import {
  metrics,
  metricAmount,
  fullAmount,
  isRateMetric,
  metricUnit,
  type Metric,
  type Observation,
} from "@/lib/api";
import { dictionary, type Locale } from "@/lib/i18n";
import { statusName } from "@/components/Provenance";

export default function CountryTrendChart({
  observations,
  lang,
}: {
  observations: Observation[];
  lang: Locale;
}) {
  const t = dictionary(lang);
  const currentYear = new Date().getUTCFullYear();
  const [metric, setMetric] = useState<Metric>("gdp");
  const [range, setRange] = useState<"all" | "2000" | "10y">("all");
  const [hoveredYear, setHoveredYear] = useState<number | null>(null);

  const fullSeries = observations
    .filter((o) => o.indicator === metric)
    .sort((a, b) => a.year - b.year);

  const series = fullSeries.filter((o) =>
    range === "all"
      ? true
      : range === "2000"
        ? o.year >= 2000
        : o.year >= currentYear - 9 && o.year <= currentYear,
  );

  const metricTabs = (
    <div className="tabs" role="tablist" aria-label={t[metric]}>
      {metrics.map((m) => (
        <button
          key={m}
          type="button"
          role="tab"
          aria-selected={m === metric}
          className={m === metric ? "tab-btn active" : "tab-btn"}
          onClick={() => {
            setMetric(m);
            setHoveredYear(null);
          }}
        >
          {t[m]}
        </button>
      ))}
    </div>
  );
  const rangePills = (
    <div className="compare-range-pills">
      {(
        [
          ["all", t.rangeAll],
          ["2000", "2000~"],
          ["10y", t.range10y],
        ] as const
      ).map(([k, lbl]) => (
        <button
          key={k}
          type="button"
          className={`pill ${range === k ? "active" : ""}`}
          onClick={() => {
            setRange(k);
            setHoveredYear(null);
          }}
        >
          {lbl}
        </button>
      ))}
    </div>
  );

  if (series.length < 2) {
    return (
      <section className="panel trend-panel">
        <div className="section-head">
          <h2>{t[metric]}</h2>
          {metricTabs}
        </div>
        <div className="trend-readout">
          <p className="notice" role="status">
            {series.length
              ? `${series[0].year} · ${metricAmount(series[0].value, metric, lang)} · ${statusName(series[0].status, lang)}`
              : t.empty}
          </p>
          {rangePills}
        </div>
      </section>
    );
  }

  const width = 760;
  const height = 250;
  const padL = 68;
  const padR = 24;
  const padT = 24;
  const padB = 34;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;

  const values = series.map((d) => d.value);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const yMin = minVal < 0 ? minVal * 1.15 : Math.max(0, minVal * 0.85);
  const yMax =
    maxVal === yMin ? (Math.abs(maxVal) * 1.2 || 1) : maxVal + Math.abs(maxVal - yMin) * 0.08;
  const rate = isRateMetric(metric);
  const unitLabel = rate ? "" : metricUnit(metric);
  const firstYear = series[0].year;
  const yearSpan = series[series.length - 1].year - firstYear;
  const xOf = (year: number) => padL + ((year - firstYear) / yearSpan) * chartW;
  const yOf = (val: number) =>
    padT + chartH - ((val - yMin) / (yMax - yMin)) * chartH;

  const points = series.map((d, idx) => ({
    ...d,
    idx,
    x: xOf(d.year),
    y: yOf(d.value),
  }));

  const firstForecastIdx = points.findIndex((p) => p.status !== "ACTUAL");
  const actualPoints =
    firstForecastIdx === -1
      ? points
      : firstForecastIdx === 0
        ? []
        : points.slice(0, firstForecastIdx);
  const forecastPoints =
    firstForecastIdx === -1
      ? []
      : firstForecastIdx === 0
        ? points
        : points.slice(firstForecastIdx - 1);

  const toLine = (pts: typeof points) =>
    pts.map((p, i) => `${i === 0 || p.year !== pts[i - 1].year + 1 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  const fullAreaPath = `${toLine(points)} L${points[points.length - 1].x.toFixed(1)},${(padT + chartH).toFixed(1)} L${points[0].x.toFixed(1)},${(padT + chartH).toFixed(1)} Z`;

  const activePoint =
    points.find((p) => p.year === hoveredYear) ??
    points.find((p) => p.year === currentYear) ??
    points[points.length - 1];

  const prevPoint = fullSeries.find((p) => p.year === activePoint.year - 1);
  const yoyPct = !prevPoint ? null
    : rate ? activePoint.value - prevPoint.value
    : prevPoint.value > 0 ? ((activePoint.value - prevPoint.value) / prevPoint.value) * 100
    : null;

  const yTicks = [0, 0.5, 1].map((r) => {
    const v = yMin + (yMax - yMin) * r;
    return { v, y: yOf(v) };
  });

  return (
    <section className="panel trend-panel">
      <div className="section-head">
        <div>
          <p className="eyebrow">{t.trajectory}</p>
          <h2>
            {t[metric]}{" "}
            <span className="trend-range">
              ({series[0].year}–{series[series.length - 1].year})
            </span>
          </h2>
        </div>
        {metricTabs}
      </div>

      <div className="trend-readout">
        <div className="trend-readout-main">
          <span className="trend-year mono">{activePoint.year}</span>
          <strong
            className="trend-val mono"
            title={rate ? `${activePoint.value}%` : fullAmount(activePoint.value, lang)}
          >
            {metricAmount(activePoint.value, metric, lang)}{" "}
            <small>{unitLabel}</small>
          </strong>
          <span
            className={`value-status ${activePoint.status === "ACTUAL" ? "actual" : "forecast"}`}
          >
            {statusName(activePoint.status, lang)}
          </span>
          {yoyPct !== null && (
            <span className={`delta-pill ${yoyPct >= 0 ? "up" : "down"}`}>
              {yoyPct >= 0 ? "+" : ""}
              {yoyPct.toFixed(1)}{rate ? "%p" : "%"} YoY
            </span>
          )}
        </div>
        <div className="trend-legend">
          {rangePills}
          <span>
            <i className="legend-line actual" />
            {statusName("ACTUAL", lang)}
          </span>
          <span>
            <i className="legend-line forecast" />
            {statusName("ESTIMATE_OR_FORECAST", lang)}
          </span>
        </div>
      </div>

      <div className="trend-svg-wrap">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="trend-svg"
          role="img"
          aria-label={`${t[metric]} ${series[0].year}-${series[series.length - 1].year}`}
        >
          <defs>
            <linearGradient id="econorankArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#14b89a" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#14b89a" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {firstForecastIdx >= 0 && (
            <rect
              x={points[Math.max(0, firstForecastIdx - 1)].x}
              y={padT}
              width={width - padR - points[Math.max(0, firstForecastIdx - 1)].x}
              height={chartH}
              className="forecast-zone"
            />
          )}

          {yTicks.map((tick, idx) => (
            <g key={idx}>
              <line
                x1={padL}
                y1={tick.y}
                x2={width - padR}
                y2={tick.y}
                className="chart-grid"
              />
              <text
                x={padL - 10}
                y={tick.y + 4}
                textAnchor="end"
                className="chart-axis-text"
              >
                {metricAmount(tick.v, metric, lang)}
              </text>
            </g>
          ))}

          {yearSpan === points.length - 1 && <path d={fullAreaPath} fill="url(#econorankArea)" />}

          {actualPoints.length >= 2 && (
            <path
              d={toLine(actualPoints)}
              fill="none"
              className="chart-line actual"
            />
          )}

          {forecastPoints.length >= 2 && (
            <path
              d={toLine(forecastPoints)}
              fill="none"
              className="chart-line forecast"
            />
          )}

          {points.map((p, idx) => {
            const isActive = p.year === activePoint.year;
            const step =
              points.length > 40 ? 10 : points.length > 20 ? 5 : points.length > 12 ? 2 : 1;
            const lastYear = points[points.length - 1].year;
            const tooCloseToEnd =
              idx !== points.length - 1 && lastYear - p.year < Math.max(2, step * 0.45);
            const showLabel =
              idx === 0 || idx === points.length - 1 || (!tooCloseToEnd && p.year % step === 0);
            const hitW = chartW / yearSpan;
            return (
              <g
                key={p.year}
                className="chart-point-group"
                onMouseEnter={() => setHoveredYear(p.year)}
                onClick={() => setHoveredYear(p.year)}
                onFocus={() => setHoveredYear(p.year)}
                tabIndex={0}
              >
                <rect
                  x={p.x - hitW / 2}
                  y={padT}
                  width={hitW}
                  height={chartH + 24}
                  fill="transparent"
                />
                {isActive && (
                  <line
                    x1={p.x}
                    y1={padT}
                    x2={p.x}
                    y2={padT + chartH}
                    className="chart-cursor"
                  />
                )}
                {(points.length <= 20 || isActive || (points[idx - 1]?.year !== p.year - 1 && points[idx + 1]?.year !== p.year + 1)) && (
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={isActive ? 6 : 3.5}
                    className={`chart-dot ${p.status === "ACTUAL" ? "actual" : "forecast"} ${isActive ? "active" : ""}`}
                  />
                )}
                {showLabel && (
                  <text
                    x={p.x}
                    y={height - 10}
                    textAnchor="middle"
                    className={`chart-axis-text ${isActive ? "active" : ""}`}
                  >
                    {p.year}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
}
