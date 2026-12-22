"use client";

import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ArchiveBanner, ArchiveReturn } from "@/components/archive-chrome";
import True3DWorldGame from "@/components/true-3d-world-game";
import { useLanguage } from "@/lib/language-context";
import earth from "@/components/earth.module.css";

export default function EarthArchive() {
  const { lang } = useLanguage();
  const t = (en: string, zh: string) => (lang === "en" ? en : zh);

  return (
    <div className="min-h-[100dvh] bg-[var(--bg-ground)] text-[var(--ink)] overflow-x-hidden">
      <SiteHeader />
      <ArchiveBanner />
      <main lang={lang} className={earth.explorer}>
        <section id="hero-3d-world" className="relative w-full bg-[#030712]">
          <True3DWorldGame />
        </section>
        <div className="terra-wrap" style={{ padding: "28px 0 12px" }}>
          <p className="terra-muted">
            {t(
              "This archive flight uses MapLibre satellite imagery and elevation tiles. It is not neural video generation. Desktop: W/A/S/D to fly, Q/E to turn, Space/F to climb or descend.",
              "此归档飞行使用 MapLibre 卫星影像和高程瓦片，不是神经视频生成。桌面端：W/A/S/D 飞行，Q/E 转向，Space/F 升降。",
            )}
          </p>
          <ArchiveReturn current="earth" />
          <SiteFooter />
        </div>
      </main>
    </div>
  );
}
