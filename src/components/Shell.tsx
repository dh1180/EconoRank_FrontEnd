import Link from "next/link";
import { dictionary, type Locale } from "@/lib/i18n";
import LanguageSwitcher from "./LanguageSwitcher";
import NavLinks from "./NavLinks";
import ThemeToggle from "./ThemeToggle";
import HeaderAuth from "./HeaderAuth";

export default function Shell({
  lang,
  children,
}: {
  lang: Locale;
  children: React.ReactNode;
}) {
  const t = dictionary(lang);
  const labels = {
    rankings: t.rankings,
    companies: t.companies,
    compare: t.vsHubNav,
    mobileCompare: lang === "ko" ? "비교" : t.compare,
    race: lang === "ko" ? "레이스" : lang === "ja" ? "レース" : "Race",
    community: t.community,
  };
  return (
    <>
      <a href="#main" className="skip">
        {lang === "ko" ? "본문으로 이동" : "Skip to content"}
      </a>
      <header className="header">
        <div className="container header-inner">
          <Link href={`/${lang}`} className="brand" aria-label="EconoRank home">
            <img className="brand-mark" src="/icon.svg?v=4" width="34" height="34" alt="" />
            <span className="brand-word">
              Econo<span>Rank</span>
            </span>
          </Link>
          <NavLinks lang={lang} labels={labels} />
          <div className="header-controls">
            <HeaderAuth lang={lang} />
            <ThemeToggle />
            <LanguageSwitcher lang={lang} />
          </div>
        </div>
      </header>
      <NavLinks lang={lang} labels={labels} mobile />
      <main id="main" className="container main-content">
        {children}
      </main>
      <footer className="footer-wrap">
        <div className="container footer">
          <div className="footer-brand">
            <strong>
              Econo<span>Rank</span>
            </strong>
            <span>{t.policy}</span>
          </div>
          <div className="footer-links">
            <Link href={`/${lang}/about`}>
              {lang === "ko" ? "소개" : lang === "ja" ? "サイトについて" : "About"}
            </Link>
            <Link href={`/${lang}/privacy`}>
              {lang === "ko"
                ? "개인정보처리방침"
                : lang === "ja"
                  ? "プライバシーポリシー"
                  : "Privacy"}
            </Link>
            <Link href={`/${lang}/terms`}>
              {lang === "ko" ? "이용약관" : lang === "ja" ? "利用規約" : "Terms"}
            </Link>
            <a
              href="https://data.imf.org/en/datasets/IMF.RES:WEO"
              target="_blank"
              rel="noreferrer"
            >
              IMF WEO ↗
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
