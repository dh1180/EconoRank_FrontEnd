import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/seo";
import { buildStagedSeoVsSlugs, TOP_ECONOMY_CODES } from "@/lib/matchups";

export const dynamic = "force-dynamic";

const FOCUS_LOCALES = ["en", "ko", "ja"] as const;
const SECONDARY_CORE_LOCALES = ["zh", "es", "fr", "de"] as const;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteOrigin();
  const now = new Date();

  const primaryHubs: {
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
    priority: number;
  }[] = [
    { path: "", changeFrequency: "daily", priority: 1.0 },
    { path: "/companies", changeFrequency: "hourly", priority: 0.95 },
    { path: "/vs", changeFrequency: "daily", priority: 0.95 },
    { path: "/race", changeFrequency: "weekly", priority: 0.9 },
    { path: "/compare", changeFrequency: "weekly", priority: 0.85 },
    { path: "/community", changeFrequency: "daily", priority: 0.8 },
    { path: "/about", changeFrequency: "monthly", priority: 0.5 },
  ];

  const entries: MetadataRoute.Sitemap = [];
  const allCoreLocales = [...FOCUS_LOCALES, ...SECONDARY_CORE_LOCALES];

  for (const lang of allCoreLocales) {
    for (const page of primaryHubs) {
      if (page.path === "/about" && !FOCUS_LOCALES.includes(lang as "en" | "ko" | "ja")) {
        continue;
      }
      entries.push({
        url: `${base}/${lang}${page.path}`,
        lastModified: now,
        changeFrequency: page.changeFrequency,
        priority: page.priority,
        alternates: {
          languages: {
            "x-default": `${base}/en${page.path}`,
            ...Object.fromEntries(
              allCoreLocales.map((code) => [code, `${base}/${code}${page.path}`]),
            ),
          },
        },
      });
    }
  }

  // Top economies in focused 3 languages (en, ko, ja)
  for (const lang of FOCUS_LOCALES) {
    for (const code of TOP_ECONOMY_CODES) {
      const path = `/countries/${code}`;
      entries.push({
        url: `${base}/${lang}${path}`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.85,
        alternates: {
          languages: {
            "x-default": `${base}/en${path}`,
            ...Object.fromEntries(
              FOCUS_LOCALES.map((loc) => [loc, `${base}/${loc}${path}`]),
            ),
          },
        },
      });
    }
  }

  // Tier-1 Staged Programmatic VS Matchups in en, ko, ja (~151 slugs × 3 = 453 high-intent pages)
  const vsSlugs = buildStagedSeoVsSlugs();
  for (const lang of FOCUS_LOCALES) {
    for (const slug of vsSlugs) {
      const path = `/vs/${slug}`;
      entries.push({
        url: `${base}/${lang}${path}`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.82,
        alternates: {
          languages: {
            "x-default": `${base}/en${path}`,
            ...Object.fromEntries(
              FOCUS_LOCALES.map((loc) => [loc, `${base}/${loc}${path}`]),
            ),
          },
        },
      });
    }
  }

  return entries;
}
