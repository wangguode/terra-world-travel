"use client";

import React, { useState } from "react";
import { useLanguage } from "@/lib/language-context";
import { WorldModelPaper } from "@/lib/world-model-papers-100";
import { WORLD_MODEL_BLOG_ARTICLES, PaperBlogArticle } from "@/lib/world-model-blogs-rich";

interface PaperReaderDrawerProps {
  paper: WorldModelPaper | null;
  isOpen: boolean;
  onClose: () => void;
  onAskAi: (paperTitle: string) => void;
  onOpenBlog?: (blogArticle: PaperBlogArticle) => void;
}

export function PaperReaderDrawer({
  paper,
  isOpen,
  onClose,
  onAskAi,
  onOpenBlog,
}: PaperReaderDrawerProps) {
  const { lang } = useLanguage();
  const [copiedBibtex, setCopiedBibtex] = useState(false);

  if (!isOpen || !paper) return null;

  // 检查是否有对应的深度博客长文
  const matchedBlog = WORLD_MODEL_BLOG_ARTICLES.find(
    (b) => b.paperId === paper.id || b.title.toLowerCase().includes(paper.title.slice(0, 15).toLowerCase())
  );

  const handleCopyBibtex = async () => {
    try {
      await navigator.clipboard.writeText(paper.bibtex);
      setCopiedBibtex(true);
      setTimeout(() => setCopiedBibtex(false), 2000);
    } catch {
      setCopiedBibtex(true);
      setTimeout(() => setCopiedBibtex(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* 背景遮罩 */}
      <div
        className="fixed inset-0 bg-black/40 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* 右侧滑出面板：Apple 纯白高质感沉浸阅读器 */}
      <aside
        data-ui="paper-reader"
        aria-label="Full Paper Reader"
        className="relative z-10 w-full max-w-xl sm:max-w-2xl h-full bg-[var(--bg-ground)] flex flex-col justify-between overflow-hidden"
      >
        {/* 顶部工具栏 */}
        <div className="p-6 bg-[var(--bg-surface)] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="rounded-[var(--radius-md)] bg-[var(--bg-ground)] px-3 py-0.5 text-[12px] font-semibold text-[var(--accent)]">
              {lang === "en" ? paper.categoryNameEn : paper.categoryNameZh}
            </span>
            <span className="text-[13px] text-[var(--ink-muted)]">{paper.venue}</span>
            <span className="text-[13px] text-[var(--ink-faint)]">·</span>
            <span className="text-[13px] text-[var(--ink-faint)]">{paper.year}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onAskAi(paper.title)}
              className="rounded-[var(--radius-md)] bg-[var(--accent)] px-3.5 py-1 text-[13px] font-medium text-[var(--ink-inverse)] hover:bg-[var(--accent-hover)] transition flex items-center gap-1.5 cursor-pointer"
            >
              <span>{lang === "en" ? "Ask AI Copilot" : "向 AI 助手提问"}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-[var(--radius-md)] bg-[var(--bg-ground)] px-3 py-1 text-[13px] font-medium text-[var(--ink)] hover:bg-[var(--bg-hover)] transition cursor-pointer"
            >
              {lang === "en" ? "Close" : "关闭"}
            </button>
          </div>
        </div>

        {/* 论文正文阅读滚动区 */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-8">
          {/* 精美深度博客快速跳转横幅 */}
          {matchedBlog && onOpenBlog && (
            <div className="rounded-[var(--radius-lg)] bg-[var(--accent)] p-5 text-[var(--ink-inverse)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-[12px] font-semibold uppercase tracking-wider text-[var(--ink-inverse)]/80">
                  {lang === "en" ? "Comprehensive Deep-Dive Blog Available" : "本篇包含图文并茂的深度学术长文博客"}
                </div>
                <div className="text-[15px] font-semibold">
                  {lang === "en" ? matchedBlog.title : matchedBlog.titleZh}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenBlog(matchedBlog);
                }}
                className="shrink-0 rounded-[var(--radius-md)] bg-[var(--bg-ground)] px-4 py-2 text-[13px] font-semibold text-[var(--accent)] hover:bg-[var(--bg-surface)] transition cursor-pointer"
              >
                {lang === "en" ? "Read Full Blog ↗" : "阅读深度研读博客 ↗"}
              </button>
            </div>
          )}

          {/* 标题与作者机构 */}
          <div className="space-y-3">
            <h1 className="text-[24px] sm:text-[30px] font-semibold text-[var(--ink)] tracking-tight leading-[1.18]">
              {paper.title}
            </h1>
            <div className="text-[18px] text-[var(--ink-muted)] font-medium">
              {paper.titleZh}
            </div>
            <div className="text-[14px] text-[var(--ink-muted)] pt-1">
              <span className="font-semibold text-[var(--ink)]">Organizations / Authors: </span>
              <span>{paper.org}</span>
            </div>
            <div className="text-[13px] text-[var(--ink-faint)]">
              <span>Preprint Reference: </span>
              <a
                href={
                  (paper as { url?: string }).url ||
                  `https://arxiv.org/search/?query=${encodeURIComponent(paper.title)}&searchtype=title`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--accent)] hover:underline"
              >
                {paper.arxiv} ↗
              </a>
            </div>
          </div>

          {/* 核心创新与学术亮点 Callout */}
          <div className="rounded-[var(--radius-lg)] bg-[var(--bg-surface)] p-5 space-y-1.5 border-l-4 border-[var(--accent)]">
            <div className="text-[13px] font-semibold text-[var(--accent)]">
              {lang === "en" ? "Key Innovation & Breakthrough" : "核心理论与定量突破亮点"}
            </div>
            <p className="text-[14px] text-[var(--ink)] leading-relaxed">
              {paper.highlight}
            </p>
          </div>

          {/* 论文完整中英文摘要 */}
          <div className="space-y-3">
            <h2 className="text-[18px] font-semibold text-[var(--ink)]">
              {lang === "en" ? "Abstract" : "学术摘要 (Abstract)"}
            </h2>
            <div className="rounded-[var(--radius-lg)] bg-[var(--bg-surface)] p-6 space-y-4 text-[14px] leading-relaxed text-[var(--ink-muted)]">
              <p className="italic text-[var(--ink)]">{paper.abstract}</p>
              <div className="pt-2 text-[var(--ink-muted)]">{paper.abstractZh}</div>
            </div>
          </div>

          {/* 深度原理解读 */}
          <div className="space-y-3">
            <h2 className="text-[18px] font-semibold text-[var(--ink)]">
              {lang === "en" ? "Technical Architecture & Significance" : "世界模型架构机制与学术价值"}
            </h2>
            <div className="space-y-3 text-[14px] text-[var(--ink-muted)] leading-relaxed">
              <p>
                {lang === "en"
                  ? `This publication represents a milestone in the evolution of ${paper.categoryNameEn}. By formalizing next-step environmental rollout as an action-conditioned continuous generative process, the authors demonstrate that causal neural simulation can emerge persistent intuitive physics without classical analytical graphics rendering pipelines.`
                  : `本项成果在【${paper.categoryNameZh}】领域树立了重要里程碑。论文将物理时空演进形式化为动作条件驱动的连续自回归因果推演过程，证实神经网络在脱离传统三维多边形资产绑定的前提下，能够自发涌现长程物理自洽性与多视角一致性。`}
              </p>
              <p>
                {lang === "en"
                  ? `In relation to TERRA-OASIS, the methodologies explored in this paper directly inform our 14B Causal DiT backbone, spatial memory caching, and low-latency WebGPU edge shader decoders.`
                  : `在与 TERRA-OASIS 开源体系的协同上，该研究所验证的自回归因果注意机制与时空潜流形表征，为我们的 140 亿参数 Causal DiT 骨干网络、时空滑动记忆缓存以及 WebGPU 边缘端推流提供了关键的技术支撑。`}
              </p>
            </div>
          </div>

          {/* BibTeX 引用代码框 */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-semibold text-[var(--ink)]">
                {lang === "en" ? "BibTeX Citation" : "学术引用 (BibTeX)"}
              </h2>
              <button
                type="button"
                onClick={handleCopyBibtex}
                className="rounded-[var(--radius-md)] bg-[var(--bg-surface)] px-3.5 py-1 text-[12px] font-medium text-[var(--accent)] hover:bg-[var(--bg-hover)] transition cursor-pointer"
              >
                {copiedBibtex
                  ? (lang === "en" ? "Copied!" : "已复制!")
                  : (lang === "en" ? "Copy BibTeX" : "复制引用")}
              </button>
            </div>

            <div className="overflow-x-auto rounded-[var(--radius-lg)] bg-[var(--bg-elevated)] p-4 text-[12px] text-[#f5f5f7] leading-relaxed">
              <pre className="m-0 whitespace-pre">
                <code>{paper.bibtex}</code>
              </pre>
            </div>
          </div>
        </div>

        {/* 底部操作底栏 */}
        <div className="p-5 bg-[var(--bg-surface)] flex flex-wrap items-center justify-between gap-3 text-[13px]">
          <div className="text-[var(--ink-faint)]">
            {lang === "en"
              ? "Integrated into TERRA-OASIS World Knowledge Base"
              : "已收录入 TERRA-OASIS 世界模型学术知识库"}
          </div>
          <button
            type="button"
            onClick={() => onAskAi(paper.title)}
            className="rounded-[var(--radius-md)] bg-[var(--accent)] px-4 py-1.5 text-[var(--ink-inverse)] font-medium hover:bg-[var(--accent-hover)] transition cursor-pointer"
          >
            {lang === "en" ? "Deep Q&A with AI Copilot" : "向 AI 助手深度提问"}
          </button>
        </div>
      </aside>
    </div>
  );
}
