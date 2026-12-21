"use client";

import Link from "next/link";
import { useLanguage } from "@/lib/language-context";

export function SiteFooter({
  omitObservation = false,
  omitRollouts = false,
}: {
  omitObservation?: boolean;
  omitRollouts?: boolean;
}) {
  const { lang } = useLanguage();
  const t = (en: string, zh: string) => (lang === "en" ? en : zh);

  return (
    <footer className="site-footer">
      <Link href="/research/dreamer">DreamerV3 vs PPO</Link>
      {!omitRollouts && (
        <Link href="/research/rollouts">{t("Spatial memory", "空间记忆")} · 085–087</Link>
      )}
      {!omitObservation && (
        <Link href="/research/observation">{t("Observation", "主动观测")} · 088</Link>
      )}
      <Link href="/docs">{t("Docs", "文档")}</Link>
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/?flight=matterhorn">{t("Fly over Earth", "地球飞行")} ↗</a>
      <a href="https://github.com/wangguode/terra-world-travel" target="_blank" rel="noopener noreferrer">
        {t("Source", "源码")} ↗
      </a>
      <Link href="/docs/reproducibility">{t("Reproducibility", "可复现性")}</Link>
      <a href="mailto:hello@statementflow.win">hello@statementflow.win</a>
      <div className="site-footer-matrix">
        <a href="https://statementflow.win" target="_blank" rel="noopener noreferrer">StatementFlow</a>
        <a href="https://pulse.statementflow.win" target="_blank" rel="noopener noreferrer">LaunchPulse</a>
        <a href="https://github.com/wangguode" target="_blank" rel="noopener noreferrer">GitHub</a>
      </div>
    </footer>
  );
}
