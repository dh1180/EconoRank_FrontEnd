"use client";
import { useState } from "react";
import { dictionary, type Locale } from "@/lib/i18n";

export type ShareCardRow = {
  label: string;
  leftVal: string;
  rightVal: string;
  winner?: "left" | "right" | "tie";
};

function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return [];
  if (ctx.measureText(clean).width <= maxWidth) return [clean];

  const lines: string[] = [];
  let current = "";
  // Character-aware wrapping so CJK (Korean/Japanese/Chinese) and spaces both wrap cleanly
  const tokens = clean.includes(" ") ? clean.split(" ") : [...clean];
  const sep = clean.includes(" ") ? " " : "";

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    const candidate = current ? current + sep + tok : tok;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (lines.length === maxLines - 1) {
        // Last allowed line: fit as many chars as possible and append ellipsis
        let fitted = current;
        const rest = sep + tokens.slice(i).join(sep);
        for (const ch of rest) {
          if (ctx.measureText(fitted + ch + "…").width <= maxWidth) {
            fitted += ch;
          } else {
            break;
          }
        }
        lines.push(fitted.trimEnd() + "…");
        return lines;
      }
      if (current) {
        lines.push(current);
        current = tok;
      } else {
        // Single very long token
        let chunk = "";
        for (const ch of tok) {
          if (ctx.measureText(chunk + ch).width <= maxWidth) chunk += ch;
          else break;
        }
        lines.push(chunk);
        current = tok.slice(chunk.length);
      }
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

export default function ViralShareBar({
  lang,
  filename,
  kicker,
  leftTitle,
  rightTitle,
  headline,
  rows,
  sharePath,
}: {
  lang: Locale;
  filename: string;
  kicker: string;
  leftTitle: string;
  rightTitle: string;
  headline: string;
  rows: ShareCardRow[];
  sharePath?: string;
}) {
  const t = dictionary(lang);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleCopy() {
    try {
      const url = sharePath
        ? `${window.location.origin}${sharePath}`
        : window.location.href;
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  function handleSavePng() {
    if (saving) return;
    setSaving(true);
    try {
      const scale = 2;
      const w = 1200;
      const padX = 64;
      const innerMaxW = w - padX * 2;
      const rowH = 62;
      const fontStack =
        '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

      // Measure wrapped headline lines first so card height adapts cleanly
      const measureCanvas = document.createElement("canvas");
      const mCtx = measureCanvas.getContext("2d");
      if (!mCtx) return;
      mCtx.font = `500 21px ${fontStack}`;
      const headlineLines = wrapCanvasLines(mCtx, headline, innerMaxW, 3);
      const extraHeadlineH = Math.max(0, headlineLines.length - 1) * 30;

      const tableTop = 216 + extraHeadlineH;
      const h = tableTop + 64 + rows.length * rowH + 88;

      const canvas = document.createElement("canvas");
      canvas.width = w * scale;
      canvas.height = h * scale;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.scale(scale, scale);

      // Background
      ctx.fillStyle = "#0b1416";
      ctx.fillRect(0, 0, w, h);

      // Subtle emerald glow top-right
      const grad = ctx.createRadialGradient(w - 180, 80, 20, w - 180, 80, 460);
      grad.addColorStop(0, "rgba(20, 184, 154, 0.22)");
      grad.addColorStop(1, "rgba(20, 184, 154, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Brand + kicker
      ctx.fillStyle = "#34d399";
      ctx.font = `700 18px ${fontStack}`;
      ctx.fillText(`ECONORANK · ${kicker.toUpperCase()}`, padX, 66);

      // VS Main Title (auto-shrink font size if combined title exceeds card width)
      const fullTitle = `${leftTitle}  vs  ${rightTitle}`;
      let titleSize = 44;
      ctx.font = `800 ${titleSize}px ${fontStack}`;
      while (titleSize > 26 && ctx.measureText(fullTitle).width > innerMaxW) {
        titleSize -= 2;
        ctx.font = `800 ${titleSize}px ${fontStack}`;
      }
      ctx.fillStyle = "#f8fafc";
      ctx.fillText(fullTitle, padX, 128);

      // Wrapped Subtitle / Headline (never clips right edge)
      ctx.fillStyle = "#94a3b8";
      ctx.font = `500 21px ${fontStack}`;
      headlineLines.forEach((line, idx) => {
        ctx.fillText(line, padX, 172 + idx * 30);
      });

      // Table Header Card
      ctx.fillStyle = "#121f23";
      ctx.strokeStyle = "rgba(148, 163, 184, 0.18)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(56, tableTop, w - 112, 64 + rows.length * rowH, 18);
      ctx.fill();
      ctx.stroke();

      const trimColHeader = (s: string) => {
        ctx.font = `700 21px ${fontStack}`;
        if (ctx.measureText(s).width <= 360) return s;
        let out = s;
        while (out.length > 4 && ctx.measureText(out + "…").width > 360) {
          out = out.slice(0, -1);
        }
        return out + "…";
      };

      // Column headers
      ctx.fillStyle = "#34d399";
      ctx.font = `700 21px ${fontStack}`;
      ctx.textAlign = "left";
      ctx.fillText(trimColHeader(leftTitle), 92, tableTop + 42);
      ctx.fillStyle = "#94a3b8";
      ctx.font = `600 17px ${fontStack}`;
      ctx.textAlign = "center";
      ctx.fillText("INDICATOR", w / 2, tableTop + 42);
      ctx.fillStyle = "#60a5fa";
      ctx.font = `700 21px ${fontStack}`;
      ctx.textAlign = "right";
      ctx.fillText(trimColHeader(rightTitle), w - 92, tableTop + 42);

      rows.forEach((r, idx) => {
        const ry = tableTop + 64 + idx * rowH;
        ctx.strokeStyle = "rgba(148, 163, 184, 0.12)";
        ctx.beginPath();
        ctx.moveTo(80, ry);
        ctx.lineTo(w - 80, ry);
        ctx.stroke();

        ctx.textAlign = "left";
        ctx.fillStyle = r.winner === "left" ? "#34d399" : "#f1f5f9";
        ctx.font = `${r.winner === "left" ? "800" : "600"} 24px ${fontStack}`;
        ctx.fillText(r.leftVal, 92, ry + 40);

        ctx.textAlign = "center";
        ctx.fillStyle = "#cbd5e1";
        ctx.font = `600 19px ${fontStack}`;
        ctx.fillText(r.label, w / 2, ry + 40);

        ctx.textAlign = "right";
        ctx.fillStyle = r.winner === "right" ? "#60a5fa" : "#f1f5f9";
        ctx.font = `${r.winner === "right" ? "800" : "600"} 24px ${fontStack}`;
        ctx.fillText(r.rightVal, w - 92, ry + 40);
      });

      // Watermark footer
      ctx.textAlign = "left";
      ctx.fillStyle = "#64748b";
      ctx.font = `600 18px ${fontStack}`;
      ctx.fillText("Source: IMF WEO (1980–2031) & Live Market Cap", padX, h - 34);

      ctx.textAlign = "right";
      ctx.fillStyle = "#34d399";
      ctx.font = `800 20px ${fontStack}`;
      ctx.fillText("econorank.com", w - padX, h - 34);

      const link = document.createElement("a");
      link.download = `${filename}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="viral-share-bar">
      <button type="button" className="btn primary" onClick={handleSavePng} disabled={saving}>
        <span aria-hidden="true">📷</span>
        <span>{t.savePng}</span>
      </button>
      <button type="button" className="btn" onClick={handleCopy}>
        <span aria-hidden="true">🔗</span>
        <span>{copied ? t.copied : t.copyLink}</span>
      </button>
    </div>
  );
}
