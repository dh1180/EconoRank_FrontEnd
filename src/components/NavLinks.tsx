"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Locale } from "@/lib/i18n";

type NavItem = {
  href: string;
  label: string;
  match: (path: string) => boolean;
};

const COMMUNITY_ENABLED = process.env.NEXT_PUBLIC_COMMUNITY_ENABLED === "true";

export default function NavLinks({
  lang,
  labels,
}: {
  lang: Locale;
  labels: {
    rankings: string;
    companies: string;
    compare: string;
    community: string;
  };
}) {
  const pathname = usePathname() || `/${lang}`;
  const items: NavItem[] = [
    {
      href: `/${lang}`,
      label: labels.rankings,
      match: (p) =>
        p === `/${lang}` ||
        p === `/${lang}/` ||
        p.startsWith(`/${lang}/countries`),
    },
    {
      href: `/${lang}/companies`,
      label: labels.companies,
      match: (p) => p.startsWith(`/${lang}/companies`),
    },
    {
      href: `/${lang}/vs`,
      label: labels.compare,
      match: (p) =>
        p.startsWith(`/${lang}/vs`) ||
        p.startsWith(`/${lang}/compare`) ||
        p.startsWith(`/${lang}/race`),
    },
    ...(COMMUNITY_ENABLED
      ? [
          {
            href: `/${lang}/community`,
            label: labels.community,
            match: (p: string) => p.startsWith(`/${lang}/community`),
          },
        ]
      : []),
  ];

  return (
    <nav aria-label={lang === "ko" ? "주 메뉴" : "Main navigation"}>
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
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
