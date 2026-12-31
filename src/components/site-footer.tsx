"use client";

import Link from "next/link";
import { useLanguage } from "@/lib/language-context";

export function SiteFooter() {
  const { lang } = useLanguage();
  const t = (en: string, zh: string) => (lang === "en" ? en : zh);

  return (
    <footer className="site-footer">
      <div className="site-footer-group">
        <span>{t("Archive", "归档")}</span>
        <Link prefetch={false} href="/research">{t("Archive index", "归档目录")}</Link>
        <Link prefetch={false} href="/research/dreamer">DreamerV3 vs PPO</Link>
        <Link prefetch={false} href="/research/rollouts">{t("Spatial memory", "空间记忆")} · 085–087</Link>
        <Link prefetch={false} href="/research/observation">{t("Observation", "主动观测")} · 088</Link>
      </div>
      <Link prefetch={false} href="/earth">{t("Earth spatial viewer", "地球空间浏览器")}</Link>
      <Link prefetch={false} href="/docs">{t("Docs", "文档")}</Link>
      <a href="https://github.com/wangguode/terra-world-travel" target="_blank" rel="noopener noreferrer">
        {t("Source", "源码")} ↗
      </a>
      <a href="mailto:hello@statementflow.win">hello@statementflow.win</a>
      <div className="site-footer-matrix">
        <a href="https://statementflow.win" target="_blank" rel="noopener noreferrer">StatementFlow</a>
        <a href="https://pulse.statementflow.win" target="_blank" rel="noopener noreferrer">LaunchPulse</a>
        <a href="https://github.com/wangguode" target="_blank" rel="noopener noreferrer">GitHub</a>
        <a href="https://dev.to/wangguode" target="_blank" rel="noopener noreferrer">DEV.to</a>
      </div>
    </footer>
  );
}
