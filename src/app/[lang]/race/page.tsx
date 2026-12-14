import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { api } from "@/lib/api";
import { isLocale, dictionary } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/seo";
import BarChartRace from "@/components/BarChartRace";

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
    path: "/race",
    title: t.barRaceTitle,
    description: t.barRaceSub,
    keywords: [t.barRaceTitle, "GDP Bar Chart Race", "1980-2031 IMF WEO", "EconoRank"],
  });
}

export default async function RacePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = dictionary(lang);

  let initialSeries = null;
  try {
    initialSeries = await api<{
      indicator: string;
      source: string;
      countries: { code: string; name: string; region: string }[];
      years: Record<string, { code: string; value: number; status: string }[]>;
    }>("/rankings/series?indicator=gdp&source=imf");
  } catch {}

  return (
    <>
      <section className="page-heading race-heading">
        <p className="eyebrow">INTERACTIVE TIMELINE · IMF WEO</p>
        <h1>{t.barRaceTitle}</h1>
        <p className="lead">{t.barRaceSub}</p>
        <div className="preset-bar">
          <Link href={`/${lang}/vs`} className="preset-pill">
            ← {t.vsHubNav}
          </Link>
          <Link href={`/${lang}/compare`} className="preset-pill">
            {t.compare} →
          </Link>
        </div>
      </section>
      <BarChartRace lang={lang} initialData={initialSeries} />
    </>
  );
}
