"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Languages } from "lucide-react";
import { useLanguage } from "@/lib/language-context";

function subscribeHash(notify: () => void) {
  window.addEventListener("hashchange", notify);
  return () => window.removeEventListener("hashchange", notify);
}

interface SiteHeaderProps {
  variant?: "solid" | "overlay";
}

export function SiteHeader({ variant = "solid" }: SiteHeaderProps) {
  const { lang, toggleLang } = useLanguage();
  const pathname = usePathname();
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash, () => "");
  const active = hash === "#applications" ? "#guide" : hash;
  const t = (en: string, zh: string) => (lang === "en" ? en : zh);
  const overlay = variant === "overlay";
  const archive = pathname === "/research" || pathname.startsWith("/research/");
  const docs = pathname === "/docs" || pathname.startsWith("/docs/");

  return (
    <header className={`site-header${overlay ? " site-header-overlay" : ""}`}>
      <div className="site-wrap">
        {/* Full document navigation keeps legacy ?flight= query strings off the evaluation homepage. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className="site-logo" aria-label="TERRA">
          <svg width="31" height="30" viewBox="0 0 31 30" fill="currentColor" aria-hidden="true">
            <path d="M5 2h26l-3 6H2zm-4 9h21l-3 6h-5l-5 11H2l5-11H0z" />
          </svg>
          TERRA
        </a>
        <nav aria-label={t("Primary", "主导航")}>
          <Link prefetch={false} href="/earth" aria-current={pathname === "/earth" || (pathname === "/" && hash === "#earth") ? "page" : undefined}>{t("Earth", "探索地球")}</Link>
          {[
            ["#evaluation", t("Replay", "真机回放")],
            ["#guide", t("World models", "认识世界模型")],
            ["#compare", t("Compare", "对比")],
            ["#method", t("Method", "方法")],
          ].map(([id, label]) => (
            <a key={id} href={`/${id}`} aria-current={pathname === "/" && active === id ? "page" : undefined}>{label}</a>
          ))}
          <Link href="/research" aria-current={archive ? "page" : undefined}>
            {t("Archive", "归档")}
          </Link>
          <Link href="/docs" aria-current={docs ? "page" : undefined}>
            {t("Docs", "文档")}
          </Link>
        </nav>
        <div className="site-actions">
          <button type="button" className="site-lang" onClick={toggleLang}>
            <Languages size={16} />
            {t("中文", "EN")}
          </button>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a className="terra-btn-primary" href="/#teams">
            {t("For teams", "团队评估")}
            <ArrowUpRight size={16} />
          </a>
        </div>
      </div>
    </header>
  );
}
