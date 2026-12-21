"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useLanguage } from "@/lib/language-context";
import { PaperBlogArticle, WORLD_MODEL_BLOG_ARTICLES } from "@/lib/world-model-blogs-rich";

interface PaperBlogViewerProps {
  article: PaperBlogArticle;
  onBackToGraph: () => void;
  onSelectArticle: (article: PaperBlogArticle) => void;
  onAskAi: (paperTitle: string) => void;
}

export function PaperBlogViewer({
  article,
  onBackToGraph,
  onSelectArticle,
  onAskAi,
}: PaperBlogViewerProps) {
  const { lang } = useLanguage();
  const [copiedCodeIdx, setCopiedCodeIdx] = useState<number | null>(null);
  const [copiedBibtex, setCopiedBibtex] = useState(false);

  const currentIndex = WORLD_MODEL_BLOG_ARTICLES.findIndex((a) => a.id === article.id);
  const prevArticle = currentIndex > 0 ? WORLD_MODEL_BLOG_ARTICLES[currentIndex - 1] : null;
  const nextArticle =
    currentIndex >= 0 && currentIndex < WORLD_MODEL_BLOG_ARTICLES.length - 1
      ? WORLD_MODEL_BLOG_ARTICLES[currentIndex + 1]
      : null;

  const handleCopyCode = async (code: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCodeIdx(idx);
      setTimeout(() => setCopiedCodeIdx(null), 2000);
    } catch {
      setCopiedCodeIdx(idx);
      setTimeout(() => setCopiedCodeIdx(null), 2000);
    }
  };

  const handleCopyBibtex = async () => {
    try {
      await navigator.clipboard.writeText(article.bibtex);
      setCopiedBibtex(true);
      setTimeout(() => setCopiedBibtex(false), 2000);
    } catch {
      setCopiedBibtex(true);
      setTimeout(() => setCopiedBibtex(false), 2000);
    }
  };

  return (
    <article
      data-ui="paper-blog-viewer"
      className="w-full bg-[var(--bg-ground)] text-[var(--ink)] space-y-12 max-w-5xl mx-auto"
    >
      {/* 1. 顶部控制条 (Apple 极简透白，带返回图谱与 AI 问答) */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-2" data-ui="true">
        <button
          type="button"
          onClick={onBackToGraph}
          className="inline-flex items-center gap-2 text-[14px] font-medium text-[var(--accent)] hover:underline cursor-pointer"
        >
          <span>←</span>
          <span>{lang === "en" ? "Back to Knowledge Graph" : "返回学术知识图谱"}</span>
        </button>

        <div className="flex items-center gap-3">
          <a
            href={
              (article as { url?: string }).url ||
              `https://arxiv.org/search/?query=${encodeURIComponent(article.title)}&searchtype=title`
            }
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-[var(--radius-md)] bg-[var(--bg-surface)] px-3.5 py-1 text-[12px] font-medium text-[var(--ink-muted)] hover:bg-[var(--bg-hover)] transition no-underline"
          >
            {article.arxiv} ↗
          </a>

          <button
            type="button"
            onClick={() => onAskAi(article.title)}
            className="rounded-[var(--radius-md)] bg-[var(--accent)] px-4 py-1.5 text-[13px] font-medium text-[var(--ink-inverse)] hover:bg-[var(--accent-hover)] transition flex items-center gap-1.5 cursor-pointer"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--bg-ground)]" />
            <span>{lang === "en" ? "Ask AI About Paper" : "向 AI 助手提问"}</span>
          </button>
        </div>
      </div>

      {/* 2. 文章头部大标题区 (Apple 杂志级排版) */}
      <header className="space-y-6">
        <div className="flex flex-wrap items-center gap-2 text-[13px] text-[var(--ink-muted)]">
          <span className="rounded-[var(--radius-md)] bg-[var(--bg-surface)] px-3 py-1 font-semibold text-[var(--accent)]">
            {article.category}
          </span>
          <span>·</span>
          <span className="font-medium text-[var(--ink)]">{article.venue}</span>
          <span>·</span>
          <span>{article.date}</span>
          <span>·</span>
          <span>{article.readTime}</span>
        </div>

        <h1 className="text-[34px] sm:text-[46px] lg:text-[52px] font-semibold text-[var(--ink)] tracking-tight leading-[1.12]">
          {lang === "en" ? article.title : article.titleZh}
        </h1>

        <div className="text-[18px] sm:text-[20px] text-[var(--ink-muted)] leading-relaxed font-normal">
          {lang === "en" ? article.summaryEn : article.summaryZh}
        </div>

        {/* 作者与机构 */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[14px] text-[var(--ink-muted)] pt-1">
          <div>
            <span className="font-semibold text-[var(--ink)]">
              {lang === "en" ? "Research Org: " : "研究机构: "}
            </span>
            <span>{article.org}</span>
          </div>
        </div>
      </header>

      {/* 3. 宽幅学术封面大图 */}
      <div className="relative aspect-[21/9] w-full max-h-[440px] overflow-hidden rounded-[var(--radius-lg)] bg-[var(--bg-surface)]">
        <Image
          src={article.coverImage}
          alt={article.title}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 1200px"
          className="object-cover"
        />
      </div>

      {/* 4. 双栏主体内容区 (正文 8 列 + 侧边随动目录 4 列) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 pt-2">
        {/* 左侧正文 */}
        <div className="lg:col-span-8 space-y-12">
          {article.sections.map((sec, sIdx) => (
            <section key={sIdx} id={`section-${sIdx}`} className="space-y-5">
              <h2 className="text-[24px] sm:text-[28px] font-semibold text-[var(--ink)] tracking-tight">
                {lang === "en" ? sec.titleEn : sec.titleZh}
              </h2>

              <div className="space-y-4 text-[16px] sm:text-[17px] text-[var(--ink-secondary)] leading-[1.8]">
                {(lang === "en" ? sec.contentEn : sec.contentZh).map((para, pIdx) => (
                  <p key={pIdx}>{para}</p>
                ))}
              </div>

              {/* 核心 Callout 标注 */}
              {sec.callout && (
                <div className="rounded-[var(--radius-lg)] bg-[var(--accent-soft)] p-6 space-y-1.5 border-l-4 border-[var(--accent)]">
                  <div className="text-[13px] font-semibold text-[var(--accent)] uppercase tracking-wider">
                    {sec.callout.title}
                  </div>
                  <p className="text-[15px] text-[var(--ink)] leading-relaxed font-medium">
                    {sec.callout.text}
                  </p>
                </div>
              )}

              {/* Mac 风格终端控制台代码块 */}
              {sec.codeBlock && (
                <div className="rounded-[var(--radius-lg)] bg-[#f1f5f9] overflow-hidden text-[var(--ink)] border border-[var(--line)]">
                  <div className="p-4 bg-white border-b border-[var(--line)] flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f56]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#ffbd2e]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#27c93f]" />
                      <span className="ml-2 text-[12px] text-[var(--ink-muted)] font-medium uppercase tracking-wider">
                        {sec.codeBlock.language}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCopyCode(sec.codeBlock!.code, sIdx)}
                      className="rounded-[var(--radius-md)] bg-[var(--bg-inset)] px-3 py-1 text-[12px] font-medium text-[var(--ink)] hover:bg-[var(--bg-hover)] transition cursor-pointer"
                    >
                      {copiedCodeIdx === sIdx
                        ? (lang === "en" ? "Copied!" : "已复制代码!")
                        : (lang === "en" ? "Copy Code" : "复制代码")}
                    </button>
                  </div>

                  <div className="p-5 text-[13px] leading-relaxed overflow-x-auto whitespace-pre">
                    <code>{sec.codeBlock.code}</code>
                  </div>
                </div>
              )}
            </section>
          ))}

          {/* 定量基准与消融对比表 (Apple 极简风格三线表) */}
          {article.benchmarks.length > 0 && (
            <section id="benchmarks" className="space-y-4 pt-2" data-ui="true">
              <h2 className="text-[24px] sm:text-[28px] font-semibold text-[var(--ink)] tracking-tight">
                {lang === "en" ? "Empirical Benchmarks" : "定量消融实验与基准测试对比"}
              </h2>
              <div className="overflow-hidden rounded-[var(--radius-lg)] bg-[var(--bg-surface)]">
                <table className="w-full text-left text-[14px]">
                  <thead className="bg-[var(--bg-hover)] text-[13px] font-semibold text-[var(--ink-muted)]">
                    <tr>
                      <th className="p-4">{lang === "en" ? "Evaluation Metric" : "评测维度"}</th>
                      <th className="p-4">{lang === "en" ? "Baseline" : "基线标准"}</th>
                      <th className="p-4">{lang === "en" ? "This Work (SOTA)" : "本项成果 (SOTA)"}</th>
                      <th className="p-4">{lang === "en" ? "Relative Gain" : "性能提升"}</th>
                    </tr>
                  </thead>
                  <tbody className="text-[var(--ink)]">
                    {article.benchmarks.map((row, rIdx) => (
                      <tr key={rIdx} className={rIdx % 2 === 0 ? "bg-[var(--bg-ground)]/50" : ""}>
                        <td className="p-4 font-semibold text-[var(--ink)]">{row.metric}</td>
                        <td className="p-4 text-[var(--ink-muted)]">{row.baseline}</td>
                        <td className="p-4 font-semibold text-[var(--accent)]">{row.paperSota}</td>
                        <td className="p-4 font-semibold text-[var(--ok)]">{row.improvement}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* BibTeX 引用代码区 */}
          <section id="bibtex" className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <h2 className="text-[20px] font-semibold text-[var(--ink)]">
                {lang === "en" ? "BibTeX Citation" : "学术引用 (BibTeX Citation)"}
              </h2>
              <button
                type="button"
                onClick={handleCopyBibtex}
                className="rounded-[var(--radius-md)] bg-[var(--bg-surface)] px-3.5 py-1 text-[12px] font-medium text-[var(--accent)] hover:bg-[var(--bg-hover)] transition cursor-pointer"
              >
                {copiedBibtex
                  ? (lang === "en" ? "BibTeX Copied!" : "已复制引用!")
                  : "Copy BibTeX"}
              </button>
            </div>
            <div className="rounded-[var(--radius-lg)] bg-[#f1f5f9] border border-[var(--line)] p-5 text-[12px] text-[var(--ink)] leading-relaxed overflow-x-auto whitespace-pre">
              <code>{article.bibtex}</code>
            </div>
          </section>

          {/* 上一篇 / 下一篇连续研读导航 */}
          <div className="pt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {prevArticle ? (
              <button
                type="button"
                onClick={() => {
                  onSelectArticle(prevArticle);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="rounded-[var(--radius-lg)] bg-[var(--bg-surface)] p-5 text-left space-y-1 hover:bg-[var(--bg-hover)] transition cursor-pointer"
              >
                <div className="text-[12px] font-semibold text-[var(--ink-faint)]">
                  {lang === "en" ? "← Previous Article" : "← 上一篇深度研读"}
                </div>
                <div className="text-[14px] font-semibold text-[var(--ink)] line-clamp-1">
                  {lang === "en" ? prevArticle.title : prevArticle.titleZh}
                </div>
              </button>
            ) : <div />}

            {nextArticle ? (
              <button
                type="button"
                onClick={() => {
                  onSelectArticle(nextArticle);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="rounded-[var(--radius-lg)] bg-[var(--bg-surface)] p-5 text-right space-y-1 hover:bg-[var(--bg-hover)] transition cursor-pointer"
              >
                <div className="text-[12px] font-semibold text-[var(--ink-faint)]">
                  {lang === "en" ? "Next Article →" : "下一篇深度研读 →"}
                </div>
                <div className="text-[14px] font-semibold text-[var(--accent)] line-clamp-1">
                  {lang === "en" ? nextArticle.title : nextArticle.titleZh}
                </div>
              </button>
            ) : <div />}
          </div>
        </div>

        {/* 右侧：文章目录大纲与 AI 提问 (4 列) */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="sticky top-24 space-y-6">
            {/* 文章大纲随动 */}
            <div className="rounded-[var(--radius-lg)] bg-[var(--bg-surface)] p-6 space-y-3">
              <div className="text-[11px] font-semibold text-[var(--ink-faint)] uppercase tracking-wider">
                {lang === "en" ? "ARTICLE OUTLINE" : "文章目录大纲"}
              </div>
              <ul className="space-y-2 text-[13px] p-0 list-none text-[var(--ink-muted)]">
                {article.sections.map((sec, idx) => (
                  <li key={idx}>
                    <a
                      href={`#section-${idx}`}
                      className="hover:text-[var(--accent)] transition no-underline block line-clamp-1"
                    >
                      {lang === "en" ? sec.titleEn : sec.titleZh}
                    </a>
                  </li>
                ))}
                {article.benchmarks.length > 0 && (
                  <li>
                    <a
                      href="#benchmarks"
                      className="hover:text-[var(--accent)] transition no-underline block"
                    >
                      {lang === "en" ? "Empirical Benchmarks" : "消融实验对比"}
                    </a>
                  </li>
                )}
                <li>
                  <a
                    href="#bibtex"
                    className="hover:text-[var(--accent)] transition no-underline block"
                  >
                    {lang === "en" ? "BibTeX Citation" : "学术引用"}
                  </a>
                </li>
              </ul>
            </div>

            {/* AI 助手问答微部件 */}
            <div className="rounded-[var(--radius-lg)] bg-[var(--bg-surface)] p-6 space-y-3">
              <div className="text-[13px] font-semibold text-[var(--ink)]">
                {lang === "en" ? "Technical Inquiries?" : "对本文架构有疑问？"}
              </div>
              <p className="text-[12px] text-[var(--ink-muted)] leading-relaxed">
                {lang === "en"
                  ? "Consult Copilot AI for mathematical derivations, model weight formats, or WebGPU integration."
                  : "针对本文中的潜流形数学公式推导、模型权重格式或 WebGPU 边缘集成向 AI 实时提问。"}
              </p>
              <button
                type="button"
                onClick={() => onAskAi(article.title)}
                className="w-full rounded-[var(--radius-md)] bg-[var(--accent)] py-2 text-[12px] font-medium text-[var(--ink-inverse)] hover:bg-[var(--accent-hover)] transition text-center cursor-pointer"
              >
                {lang === "en" ? "Ask Copilot AI" : "咨询 AI 智能助手"}
              </button>
            </div>
          </div>
        </aside>
      </div>
    </article>
  );
}
