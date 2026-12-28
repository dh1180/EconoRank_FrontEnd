"use client";

import { useEffect, useRef } from "react";
import { attachAdFit } from "@/lib/adfit";

export default function AdFit({ placement, lang }: {
  placement: "ranking" | "content";
  lang: string;
}) {
  const slot = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (slot.current) return attachAdFit(slot.current);
  }, [placement]);

  return (
    <aside className={`adfit-slot adfit-${placement}`}
      aria-label={lang === "ko" ? "광고" : lang === "ja" ? "広告" : lang === "zh" ? "广告" : "Advertisement"}>
      <div ref={slot} className="adfit-unit" />
    </aside>
  );
}
