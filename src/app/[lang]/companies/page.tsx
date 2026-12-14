import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { api, type CompanyFeed } from "@/lib/api";
import { dictionary, isLocale } from "@/lib/i18n";
import { buildPageMetadata, siteOrigin } from "@/lib/seo";
import CompaniesDashboard from "@/components/CompaniesDashboard";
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
      {feed ? (
        <CompaniesDashboard key={feed.updatedAt} initialFeed={feed} lang={lang} />
      ) : (
        <section className="panel panel-pad">
          <h1>{t.companies}</h1>
          <p className="notice" role="alert">{t.unavailable}</p>
        </section>
      )}
    </>
  );
}
