"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { ArrowUpRight, Globe2, Languages } from "lucide-react";
import { useLanguage } from "@/lib/language-context";

interface SiteHeaderProps {
  variant?: "solid" | "overlay";
  onOpenCopilot?: () => void;
}

const archiveHashes = ["#hero-3d-world", "#ecosystem-pillars", "#knowledge-graph", "#selected-paper-card"];

function isArchiveView() {
  return new URLSearchParams(window.location.search).has("flight") || archiveHashes.includes(window.location.hash);
}

function subscribeArchive(notify: () => void) {
  window.addEventListener("hashchange", notify);
  window.addEventListener("popstate", notify);
  return () => {
    window.removeEventListener("hashchange", notify);
    window.removeEventListener("popstate", notify);
  };
}

export function SiteHeader({ variant = "solid", onOpenCopilot }: SiteHeaderProps) {
  const { lang, toggleLang } = useLanguage();
  const pathname = usePathname();
  const t = (en: string, zh: string) => (lang === "en" ? en : zh);
  const overlay = variant === "overlay";
  const archive = useSyncExternalStore(subscribeArchive, isArchiveView, () => false);

  const current = (href: string) => (!archive && pathname === href ? "page" : undefined);
  const leaveArchive = archive
    ? (event: { preventDefault: () => void }) => {
        event.preventDefault();
        window.location.assign(window.location.pathname);
      }
    : undefined;

  return (
    <header className={`site-header${overlay ? " site-header-overlay" : ""}`}>
      <div className="site-wrap">
        <Link
          href="/"
          className="site-logo"
          aria-label="TERRA"
          onNavigate={leaveArchive}
        >
          <svg width="31" height="30" viewBox="0 0 31 30" fill="currentColor" aria-hidden="true">
            <path d="M5 2h26l-3 6H2zm-4 9h21l-3 6h-5l-5 11H2l5-11H0z" />
          </svg>
          TERRA
        </Link>
        <nav aria-label={t("Primary", "主导航")}>
          <Link href="/" aria-current={current("/")} onNavigate={leaveArchive}>{t("Evaluation", "评测台")}</Link>
          <Link href="/#compare">{t("Compare", "对比")}</Link>
          <Link href="/#method">{t("Method", "研究方法")}</Link>
          <Link href="/research" aria-current={current("/research")}>{t("Research", "研究归档")}</Link>
          <Link href="/research/dreamer" aria-current={pathname === "/research/dreamer" ? "page" : undefined}>
            {t("Benchmarks", "模型评测")}
          </Link>
          <Link href="/docs" aria-current={current("/docs")}>{t("Docs", "文档")}</Link>
          {/* Full navigation: the evaluation homepage only switches to Earth on load/popstate. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/?flight=matterhorn" aria-current={archive ? "page" : undefined}>
            <Globe2 size={15} />
            {t("Earth", "地球飞行")}
          </a>
        </nav>
        <div className="site-actions">
          <button type="button" className="site-lang" onClick={toggleLang}>
            <Languages size={16} />
            {t("中文", "EN")}
          </button>
          {onOpenCopilot && (
            <button type="button" className="site-copilot" onClick={onOpenCopilot}>
              {t("Copilot", "助手")}
            </button>
          )}
          <Link className="terra-btn-primary" href="/#teams">
            {t("For teams", "团队评估")}
            <ArrowUpRight size={16} />
          </Link>
        </div>
      </div>
    </header>
  );
}
