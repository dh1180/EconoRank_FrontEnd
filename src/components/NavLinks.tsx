"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Locale } from "@/lib/i18n";

type NavItem = {
  href: string;
  label: string;
  icon: string;
  match: (path: string) => boolean;
};

const COMMUNITY_ENABLED = process.env.NEXT_PUBLIC_COMMUNITY_ENABLED === "true";

export default function NavLinks({
  lang,
  labels,
  mobile = false,
}: {
  mobile?: boolean;
  lang: Locale;
  labels: {
    rankings: string;
    companies: string;
    compare: string;
    community: string;
    mobileCompare: string;
    race: string;
  };
}) {
  const pathname = usePathname() || `/${lang}`;
  const items: NavItem[] = [
    {
      href: `/${lang}`,
      label: labels.rankings,
      icon: "M4 20V11H9V20M9 20V4H15V20M15 20V8H20V20M2 20H22",
      match: (p) =>
        p === `/${lang}` ||
        p === `/${lang}/` ||
        p.startsWith(`/${lang}/countries`),
    },
    {
      href: `/${lang}/companies`,
      label: labels.companies,
      icon: "M3 21H21M5 21V4L14 2V21M14 9H19V21M9 7H10M9 11H10M9 15H10",
      match: (p) => p.startsWith(`/${lang}/companies`),
    },
    {
      href: `/${lang}/vs`,
      label: mobile ? labels.mobileCompare : labels.compare,
      icon: "M3 7H20M15 2L20 7L15 12M21 17H4M9 12L4 17L9 22",
      match: (p) =>
        p.startsWith(`/${lang}/vs`) ||
        p.startsWith(`/${lang}/compare`) ||
        (!mobile && p.startsWith(`/${lang}/race`)),
    },
    ...(mobile ? [{
      href: `/${lang}/race`,
      label: labels.race,
      icon: "M4 5H20M4 11H12M4 17H8M15 11L22 16L15 21Z",
      match: (p: string) => p.startsWith(`/${lang}/race`),
    }] : []),
    ...(COMMUNITY_ENABLED
      ? [
          {
            href: `/${lang}/community`,
            label: labels.community,
            icon: "M3 4H21V17H10L5 21V17H3ZM8 9H16M8 12H13",
            match: (p: string) => p.startsWith(`/${lang}/community`),
          },
        ]
      : []),
  ];

  return (
    <nav className={mobile ? "mobile-nav" : "desktop-nav"} aria-label={lang === "ko" ? "주 메뉴" : "Main navigation"}>
      {items.map((item) => {
        const active = item.match(pathname);
        return (
          <Link
            key={item.href}
            href={item.href}
            onNavigate={() => window.scrollTo({ top: 0, behavior: "instant" })}
            className={active ? "active" : undefined}
            aria-current={active ? "page" : undefined}
          >
            {mobile && (
              <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24"
                fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
                <path d={item.icon} />
              </svg>
            )}
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
