import { ImageResponse } from "next/og";
import { parseVsSlug } from "@/lib/matchups";
import { countryName } from "@/lib/geography";
import { isLocale, dictionary } from "@/lib/i18n";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OgImage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const { lang, slug } = await params;
  const loc = isLocale(lang) ? lang : "en";
  const t = dictionary(loc);
  const parsed = parseVsSlug(slug);
  const leftCode = parsed ? parsed.leftRaw.toUpperCase() : "USA";
  const rightCode = parsed ? parsed.rightRaw.toUpperCase() : "CHN";

  const leftName = /^[A-Z]{3}$/.test(leftCode)
    ? countryName(leftCode, leftCode, loc)
    : leftCode;
  const rightName = /^[A-Z]{3}$/.test(rightCode)
    ? countryName(rightCode, rightCode, loc)
    : rightCode;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "60px 72px",
          background: "linear-gradient(135deg, #091214 0%, #102624 100%)",
          color: "#f8fafc",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              color: "#34d399",
              fontSize: 24,
              fontWeight: 800,
              letterSpacing: "0.06em",
            }}
          >
            <span>ECONORANK · HEAD-TO-HEAD</span>
          </div>
          <div
            style={{
              padding: "8px 18px",
              borderRadius: 999,
              background: "rgba(52, 211, 153, 0.14)",
              color: "#6ee7b7",
              fontSize: 20,
              fontWeight: 700,
            }}
          >
            IMF WEO 1980–2031
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "22px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "28px",
              flexWrap: "wrap",
            }}
          >
            <span style={{ fontSize: 68, fontWeight: 900, color: "#34d399" }}>
              {leftName}
            </span>
            <span
              style={{
                fontSize: 38,
                fontWeight: 800,
                padding: "8px 22px",
                borderRadius: 999,
                background: "rgba(255,255,255,0.1)",
                color: "#cbd5e1",
              }}
            >
              VS
            </span>
            <span style={{ fontSize: 68, fontWeight: 900, color: "#60a5fa" }}>
              {rightName}
            </span>
          </div>
          <div style={{ fontSize: 28, color: "#94a3b8", fontWeight: 500 }}>
            {`${t.gdp} · ${t.gdppc} · ${t.ppp} · ${t.growth} · ${t.pop}`}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(148, 163, 184, 0.2)",
            paddingTop: "24px",
            fontSize: 22,
            color: "#94a3b8",
          }}
        >
          <span>Global Macroeconomic & Market Cap Comparison</span>
          <span style={{ color: "#34d399", fontWeight: 800 }}>econorank.com</span>
        </div>
      </div>
    ),
    size,
  );
}
