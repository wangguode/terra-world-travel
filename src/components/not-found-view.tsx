"use client";

import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { useLanguage } from "@/lib/language-context";

export function NotFoundView() {
  const { lang } = useLanguage();
  const t = (en: string, zh: string) => (lang === "en" ? en : zh);

  return (
    <>
      <SiteHeader />
      <main className="not-found-page" lang={lang}>
        <div className="not-found-wrap">
          <p className="not-found-kicker">404</p>
          <h1>{t("This page is not in the TERRA index", "这个地址不在 TERRA 目录中")}</h1>
          <p>
            {t(
              "The path does not match a published page. Return to the homepage or open the 089 replay of recorded SO-101 motion.",
              "该路径没有对应的已发布页面。可以回到首页，或打开 089 真机夹爪运动回放。",
            )}
          </p>
          <div className="not-found-actions">
            {/* Full document navigation matches the rest of the static site. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a className="terra-btn-primary" href="/">{t("Back to home", "回到首页")}</a>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/#evaluation">{t("See the 089 replay", "查看 089 回放")}</a>
          </div>
        </div>
        <SiteFooter />
      </main>
    </>
  );
}
