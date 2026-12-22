"use client";

import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import True3DWorldGame from "@/components/true-3d-world-game";
import { useLanguage } from "@/lib/language-context";
import earth from "@/components/earth.module.css";

export default function EarthArchive() {
  const { lang } = useLanguage();
  const t = (en: string, zh: string) => (lang === "en" ? en : zh);

  return (
    <div className="min-h-[100dvh] bg-[var(--bg-ground)] text-[var(--ink)] overflow-x-hidden">
      <SiteHeader />
      <main lang={lang} className={earth.explorer}>
        <section id="hero-3d-world" className="relative w-full bg-[#030712]">
          <True3DWorldGame />
        </section>
        <div className="terra-wrap" style={{ padding: "28px 0 12px" }}>
          <p className="terra-muted">
            {t(
              "MapLibre projects recorded imagery onto elevation data. City views add estimated OpenStreetMap building heights where available. This is not a live feed or a model prediction.",
              "MapLibre 将历史影像铺在高程数据上。城市默认叠加有高度数据的建筑轮廓。建筑高度可能为估算值，不是实时画面，也不是模型对未来的预测。",
            )}
          </p>
          {/* A full navigation clears the flight query before the legacy redirect runs. */}
          <div className="archive-return">
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/#earth">{t("Astronaut photos", "空间站实拍")}</a>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/#guide">{t("Try a robot prediction →", "试着预测机械臂的下一步 →")}</a>
          </div>
          <SiteFooter />
        </div>
      </main>
    </div>
  );
}
