"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Company, Country } from "@/lib/api";
import { dictionary, type Locale } from "@/lib/i18n";
import { countryName } from "@/lib/geography";
import { canonicalVsSlug } from "@/lib/matchups";

export default function VsCustomBuilder({
  lang,
  countries,
  companies,
}: {
  lang: Locale;
  countries: Country[];
  companies: Company[];
}) {
  const router = useRouter();
  const t = dictionary(lang);
  const [left, setLeft] = useState(lang === "ko" ? "KOR" : "USA");
  const [right, setRight] = useState(lang === "ko" ? "JPN" : "CHN");

  function handleGo() {
    if (!left || !right || left.toLowerCase() === right.toLowerCase()) return;
    router.push(`/${lang}/vs/${canonicalVsSlug(left, right)}`);
  }

  return (
    <div className="vs-builder-card">
      <div className="vs-builder-selects">
        <select
          value={left}
          onChange={(e) => setLeft(e.target.value)}
          aria-label="First entity"
        >
          <optgroup label={t.countries}>
            {countries.map((c) => (
              <option key={c.code} value={c.code}>
                🌍 {countryName(c.code, c.name, lang)} ({c.code})
              </option>
            ))}
          </optgroup>
          <optgroup label={t.companies}>
            {companies.slice(0, 30).map((co) => (
              <option key={co.symbol} value={co.symbol}>
                🏢 {co.name} ({co.symbol})
              </option>
            ))}
          </optgroup>
        </select>

        <span className="vs-badge small">VS</span>

        <select
          value={right}
          onChange={(e) => setRight(e.target.value)}
          aria-label="Second entity"
        >
          <optgroup label={t.countries}>
            {countries.map((c) => (
              <option key={c.code} value={c.code}>
                🌍 {countryName(c.code, c.name, lang)} ({c.code})
              </option>
            ))}
          </optgroup>
          <optgroup label={t.companies}>
            {companies.slice(0, 30).map((co) => (
              <option key={co.symbol} value={co.symbol}>
                🏢 {co.name} ({co.symbol})
              </option>
            ))}
          </optgroup>
        </select>

        <button
          type="button"
          className="button"
          disabled={left.toLowerCase() === right.toLowerCase()}
          onClick={handleGo}
        >
          VS {t.apply} →
        </button>
      </div>
      <div className="vs-builder-sublinks">
        <Link href={`/${lang}/compare`} className="muted">
          {lang === "ko"
            ? "3~5개국 다자간 동시 비교하기 →"
            : lang === "ja"
              ? "3〜5カ国を同時に比較する →"
              : "Compare 3–5 countries simultaneously →"}
        </Link>
        <Link href={`/${lang}/race`} className="muted">
          🎬 {t.barRaceTitle} →
        </Link>
      </div>
    </div>
  );
}
