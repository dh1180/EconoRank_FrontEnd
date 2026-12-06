import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale, dictionary } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/seo";
import { api, type CompanyFeed, type RankingPage } from "@/lib/api";
import Community from "@/components/Community";

const COMMUNITY_ENABLED = process.env.NEXT_PUBLIC_COMMUNITY_ENABLED === "true";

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
    path: "/community",
    title: t.community,
    description: t.discussionText,
    noIndex: !COMMUNITY_ENABLED,
  });
}

export default async function CommunityPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ post?: string; attach?: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = dictionary(lang);

  if (!COMMUNITY_ENABLED) {
    return (
      <section className="panel" style={{ maxWidth: 560, margin: "3rem auto", padding: "2.5rem 2rem", textAlign: "center" }}>
        <p className="eyebrow">ECONORANK COMMUNITY</p>
        <h1 style={{ margin: "0.4rem 0 0.75rem", fontSize: "1.65rem" }}>
          {lang === "ko"
            ? "커뮤니티 서비스 오픈 준비 중입니다"
            : lang === "ja"
              ? "コミュニティは現在準備中です"
              : "Community is currently paused"}
        </h1>
        <p className="muted" style={{ lineHeight: 1.65, marginBottom: "1.5rem" }}>
          {lang === "ko"
            ? "더 나은 글로벌 데이터 토론 환경을 위해 잠시 닫아두었습니다. 경제 순위, 기업 시총, VS 매치업 및 1980–2031 순위 레이스를 먼저 이용해 보세요."
            : lang === "ja"
              ? "より良い議論環境のため一時休止中です。経済ランキングやVS比較・順位レースをご利用ください。"
              : "We are focusing on global economic & market cap comparisons first and will reopen discussions soon."}
        </p>
        <div style={{ display: "flex", justifyContent: "center", gap: "0.75rem", flexWrap: "wrap" }}>
          <Link href={`/${lang}/vs`} className="button">
            {t.vsHubNav} →
          </Link>
          <Link href={`/${lang}`} className="btn">
            {t.rankings}
          </Link>
        </div>
      </section>
    );
  }
  const q = await searchParams;

  let topCompanies: CompanyFeed["items"] = [];
  let topGdp: RankingPage["items"] = [];
  let gdpYear = new Date().getUTCFullYear();

  try {
    const [companiesRes, gdpRes] = await Promise.all([
      api<CompanyFeed>("/companies?limit=5"),
      api<RankingPage>("/rankings?indicator=gdp&source=imf&page=0&size=5"),
    ]);
    topCompanies = companiesRes.items ?? [];
    topGdp = gdpRes.items ?? [];
    if (gdpRes.year) gdpYear = gdpRes.year;
  } catch {}

  return (
    <Community
      lang={lang}
      initialPost={q.post || null}
      initialAttach={q.attach || null}
      topCompanies={topCompanies}
      topGdp={topGdp}
      gdpYear={gdpYear}
    />
  );
}
