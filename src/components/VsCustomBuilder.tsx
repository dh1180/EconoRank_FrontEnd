"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Company, Country } from "@/lib/api";
import { dictionary, type Locale } from "@/lib/i18n";
import { countryName } from "@/lib/geography";
import { canonicalVsSlug, companyKey } from "@/lib/matchups";
import CountryFlag from "./CountryFlag";
import CompanyLogo from "./CompanyLogo";

const labels = {
  ko: ["첫 번째 비교 대상", "두 번째 비교 대상", "비교 순서 바꾸기", "비교하기", "2~5개국 비교", "순위 레이스"],
  ja: ["比較対象 1", "比較対象 2", "入れ替え", "比較する", "2〜5カ国を比較", "順位レース"],
  zh: ["比较对象一", "比较对象二", "交换顺序", "开始对比", "对比 2–5 个国家", "排名动画"],
  en: ["First entity", "Second entity", "Swap sides", "Compare", "Compare 2–5 countries", "Ranking race"],
};

function Icon({ path }: { path: string }) {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d={path} />
    </svg>
  );
}

export default function VsCustomBuilder({ lang, countries, companies }: {
  lang: Locale;
  countries: Country[];
  companies: Company[];
}) {
  const router = useRouter();
  const t = dictionary(lang);
  const copy = labels[lang as keyof typeof labels] ?? labels.en;
  const options = useMemo(() => {
    const codes = new Set(countries.map((c) => c.code));
    return [
      ...countries.map((c) => ({
        id: c.code, code: c.code, name: countryName(c.code, c.name, lang), company: false,
      })),
      ...companies.map((c) => ({
        id: companyKey(c.symbol, codes), code: c.symbol, name: c.name, company: true,
      })),
    ];
  }, [countries, companies, lang]);
  const [first, setFirst] = useState("USA");
  const [second, setSecond] = useState("CHN");
  const left = options.find((o) => o.id === first) ?? options[0];
  const right = options.find((o) => o.id === second && o !== left) ?? options.find((o) => o !== left);

  function picker(index: number, active: typeof left, other: typeof left, change: (id: string) => void) {
    return (
      <label className="match-picker" title={active.name}>
        <span className="match-choice" aria-hidden="true">
          {active.company
            ? <CompanyLogo key={active.code} symbol={active.code} name={active.name} />
            : <CountryFlag code={active.code} size="lg" />}
          <strong>{active.name}</strong>
          <small dir="ltr">{active.code}</small>
          <Icon path="M6 9l6 6 6-6" />
        </span>
        <select aria-label={copy[index]} value={active.id} onChange={(e) => change(e.target.value)}>
          {[false, true].map((company) => {
            const group = options.filter((o) => o.company === company);
            return group.length > 0 && (
              <optgroup key={String(company)} label={company ? t.companies : t.country}>
                {group.map((o) => (
                  <option key={o.id} value={o.id} disabled={o.id === other.id}>
                    {o.name} ({o.code})
                  </option>
                ))}
              </optgroup>
            );
          })}
        </select>
      </label>
    );
  }

  return (
    <div className="vs-builder-card">
      {left && right ? (
        <div className="vs-builder-selects">
          {picker(0, left, right, setFirst)}
          <button type="button" className="match-swap" aria-label={copy[2]} title={copy[2]}
            onClick={() => { setFirst(right.id); setSecond(left.id); }}>
            <Icon path="M3 7h17l-4-4M21 17H4l4 4" />
          </button>
          {picker(1, right, left, setSecond)}
          <button type="button" className="match-go"
            onClick={() => router.push(`/${lang}/vs/${canonicalVsSlug(left.id, right.id)}`)}>
            {copy[3]} <Icon path="M4 12h16m-6-6 6 6-6 6" />
          </button>
        </div>
      ) : <p role="status">{t.unavailable}</p>}
      <div className="vs-builder-sublinks">
        <Link href={`/${lang}/compare`}>
          <Icon path="M4 19v-6m5 6V5m5 14v-9m5 9V3" />
          {copy[4]}
        </Link>
        <Link href={`/${lang}/race`}>
          <Icon path="M3 5h17M3 12h8M3 19h6m6-9 6 5-6 5z" />
          {copy[5]} <span dir="ltr">1980–2031</span>
        </Link>
      </div>
    </div>
  );
}
