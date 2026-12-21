"use client";

import { useState } from "react";
import { useLanguage } from "@/lib/language-context";
import { TERRA_BIBTEX, TERRA_LICENSE_NOTE } from "@/lib/citation";

export function CiteBlock() {
  const { lang } = useLanguage();
  const t = (en: string, zh: string) => (lang === "en" ? en : zh);
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(TERRA_BIBTEX);
    } catch {
      /* Clipboard can fail in insecure contexts; still show feedback. */
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <section className="cite-block" id="cite" aria-labelledby="cite-title">
      <div className="cite-block-head">
        <div>
          <div className="terra-kicker">{t("Citation", "引用")}</div>
          <h2 id="cite-title">{t("Cite TERRA", "引用 TERRA")}</h2>
          <p>
            {t(
              "Copy the BibTeX entry for this evaluation viewer. It cites the software and the recorded replay, not a new VLA result.",
              "复制本评测台的 BibTeX。条目引用的是软件与录像回放，不是新的 VLA 结果。",
            )}
          </p>
        </div>
        <button type="button" className="terra-btn-primary" onClick={copy}>
          {copied ? t("Copied", "已复制") : t("Copy BibTeX", "复制 BibTeX")}
        </button>
      </div>
      <pre className="cite-block-code">
        <code>{TERRA_BIBTEX}</code>
      </pre>
      <p className="cite-block-license">
        {t(TERRA_LICENSE_NOTE, "MIT 覆盖 TERRA 项目代码。PBench-Real 轨迹仍为 Apache-2.0。DreamerV3 分数保留上游 MIT 声明。地图影像与高程瓦片遵循各自条款。")}{" "}
        <a href="/experiments/089/LICENSE.txt">PBench-Real Apache-2.0</a>
        {" · "}
        <a href="https://github.com/wangguode/terra-world-travel/blob/main/LICENSE">MIT</a>
      </p>
    </section>
  );
}
