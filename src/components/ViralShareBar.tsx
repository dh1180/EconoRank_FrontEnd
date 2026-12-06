"use client";
import { useState } from "react";
import { dictionary, type Locale } from "@/lib/i18n";

export type ShareCardRow = {
  label: string;
  leftVal: string;
  rightVal: string;
  winner?: "left" | "right" | "tie";
};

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
      const rowH = 62;
      const h = 300 + rows.length * rowH + 88;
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

      const fontStack =
        '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

      // Brand + kicker
      ctx.fillStyle = "#34d399";
      ctx.font = `700 18px ${fontStack}`;
      ctx.fillText(`ECONORANK · ${kicker.toUpperCase()}`, 64, 68);

      // VS Main Title
      ctx.fillStyle = "#f8fafc";
      ctx.font = `800 44px ${fontStack}`;
      ctx.fillText(`${leftTitle}  vs  ${rightTitle}`, 64, 132);

      // Subtitle / Headline
      ctx.fillStyle = "#94a3b8";
      ctx.font = `500 22px ${fontStack}`;
      ctx.fillText(headline.slice(0, 88), 64, 176);

      // Table Header Card
      const tableTop = 216;
      ctx.fillStyle = "#121f23";
      ctx.strokeStyle = "rgba(148, 163, 184, 0.18)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(56, tableTop, w - 112, 64 + rows.length * rowH, 18);
      ctx.fill();
      ctx.stroke();

      // Column headers
      ctx.fillStyle = "#34d399";
      ctx.font = `700 22px ${fontStack}`;
      ctx.textAlign = "left";
      ctx.fillText(leftTitle, 92, tableTop + 42);
      ctx.fillStyle = "#94a3b8";
      ctx.font = `600 18px ${fontStack}`;
      ctx.textAlign = "center";
      ctx.fillText("INDICATOR", w / 2, tableTop + 42);
      ctx.fillStyle = "#60a5fa";
      ctx.font = `700 22px ${fontStack}`;
      ctx.textAlign = "right";
      ctx.fillText(rightTitle, w - 92, tableTop + 42);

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
      ctx.fillText("Source: IMF WEO (1980–2031) & Live Market Cap", 64, h - 34);

      ctx.textAlign = "right";
      ctx.fillStyle = "#34d399";
      ctx.font = `800 20px ${fontStack}`;
      ctx.fillText("econorank.com", w - 64, h - 34);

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
