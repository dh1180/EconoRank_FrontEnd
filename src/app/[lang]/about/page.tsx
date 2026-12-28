import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const loc = isLocale(lang) ? lang : "en";
  return buildPageMetadata({
    lang: loc,
    path: "/about",
    title:
      loc === "ko"
        ? "서비스 소개 및 데이터 출처"
        : loc === "ja"
          ? "EconoRankについて"
          : "About EconoRank",
    description:
      loc === "ko"
        ? "EconoRank 소개, IMF WEO 및 글로벌 시가총액 데이터 출처 안내, 운영자 문의"
        : "About EconoRank, our IMF WEO and global equity market cap methodology, and contact details.",
  });
}

export default async function AboutPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  const isKo = lang === "ko";

  return (
    <article className="panel legal-doc">
      <p className="eyebrow">ECONORANK · ABOUT</p>
      <h1>{isKo ? "EconoRank 소개 및 데이터 출처" : "About EconoRank"}</h1>

      {isKo ? (
        <>
          <section>
            <h2>세계 경제를 더 선명하게</h2>
            <p>
              <strong>EconoRank</strong>는 국가별 경제 지표와 전 세계 상장 기업의 시가총액을 한곳에서 비교할 수 있는 독립 데이터 플랫폼입니다.
            </p>
          </section>
          <section>
            <h2>데이터 출처 및 원칙</h2>
            <ul>
              <li>
                <strong>국가별 지표</strong>는 국제통화기금(IMF)의 세계경제전망(WEO)을 사용합니다. 국가와 지표마다 실적이 집계된 마지막 연도가 달라 같은 해에도 실적과 추정·전망이 섞일 수 있습니다. 결측값은 임의로 채우지 않습니다.
              </li>
              <li>
                <strong>기업 시가총액과 주가</strong>는 CompaniesMarketCap 자료를 사용합니다. 조회 시 마지막 갱신 후 15분이 지났으면 새 자료를 요청합니다. 갱신 시각은 서버가 자료를 받은 시각입니다.
              </li>
              <li>
                <strong>GDP와 시가총액 비교</strong>에서는 한 해 동안 생산한 부가가치와 특정 시점의 기업 시장 가치를 같은 통화로 표시합니다. 두 값의 성격이 달라 규모를 가늠하는 용도로만 사용하세요.
              </li>
            </ul>
          </section>
          <section>
            <h2>문의 및 정책</h2>
            <p>
              데이터 오류 제보, 기능 제안 및 제휴 문의: <strong>mjdh1936@gmail.com</strong>
            </p>
            <p>
              <Link href={`/${lang}/privacy`}>개인정보처리방침</Link> ·{" "}
              <Link href={`/${lang}/terms`}>이용약관</Link>
            </p>
          </section>
        </>
      ) : (
        <>
          <section>
            <h2>A Clearer View of the Global Economy</h2>
            <p>
              <strong>EconoRank</strong> is an independent economic intelligence platform bringing together official IMF World Economic Outlook (WEO) country rankings and global public company market capitalizations in 78 languages.
            </p>
          </section>
          <section>
            <h2>Data Sources &amp; Methodology</h2>
            <ul>
              <li>
                <strong>Macroeconomic Indicators (Nominal GDP, GDP per capita, PPP GDP)</strong>: Sourced exclusively from official IMF World Economic Outlook releases, clearly separating historical actuals from estimates and forecasts. Missing values are never fabricated.
              </li>
              <li>
                <strong>Company data</strong> comes from CompaniesMarketCap. Requests use a 15-minute cache. The update time shows when the server received the data.
              </li>
              <li>
                <strong>GDP and market cap</strong> measure different things. GDP covers a year of production and market cap reflects a company’s market value at one point in time. The comparison illustrates scale.
              </li>
            </ul>
          </section>
          <section>
            <h2>Contact &amp; Legal</h2>
            <p>
              Feedback, data corrections, or inquiries: <strong>mjdh1936@gmail.com</strong>
            </p>
            <p>
              <Link href={`/${lang}/privacy`}>Privacy Policy</Link> ·{" "}
              <Link href={`/${lang}/terms`}>Terms of Service</Link>
            </p>
          </section>
        </>
      )}
    </article>
  );
}
