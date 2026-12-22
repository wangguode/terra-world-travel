"use client";

import Link from "next/link";
import { useLanguage } from "@/lib/language-context";

const sequence = [
  { href: "/research/dreamer", en: "DreamerV3 vs PPO", zh: "DreamerV3 与 PPO" },
  { href: "/research/rollouts", en: "Spatial memory · 085–087", zh: "空间记忆 · 085–087" },
  { href: "/research/observation", en: "Observation · 088", zh: "主动观测 · 088" },
] as const;

export function ArchiveBanner() {
  const { lang } = useLanguage();
  const t = (en: string, zh: string) => (lang === "en" ? en : zh);
  return (
    <div className="archive-banner">
      <div className="archive-banner-wrap">
        <p>{t("Archive · Earlier World Models research", "归档 · 早期世界模型研究")}</p>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/">{t("Back to 089 evaluation", "回到 089 评测")}</a>
      </div>
    </div>
  );
}

export function ArchiveReturn({
  current,
}: {
  current?: "dreamer" | "rollouts" | "observation" | "earth" | "index";
}) {
  const { lang } = useLanguage();
  const t = (en: string, zh: string) => (lang === "en" ? en : zh);
  const index = current === "dreamer" ? 0 : current === "rollouts" ? 1 : current === "observation" ? 2 : -1;
  const prev = index > 0 ? sequence[index - 1] : null;
  const next = index >= 0 && index < sequence.length - 1 ? sequence[index + 1] : null;

  return (
    <div className="archive-return" role="navigation" aria-label={t("Archive navigation", "归档导航")}>
      <Link href="/research">{t("Archive index", "归档目录")}</Link>
      {prev && (
        <Link href={prev.href}>
          ← {lang === "en" ? prev.en : prev.zh}
        </Link>
      )}
      {next && (
        <Link href={next.href}>
          {lang === "en" ? next.en : next.zh} →
        </Link>
      )}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/">{t("Return to the 089 gripper evaluation →", "回到 089 夹爪运动预测评测 →")}</a>
    </div>
  );
}
