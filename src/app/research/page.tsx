"use client";

import React, { useState, useEffect, Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLanguage } from "@/lib/language-context";
import {
  WORLD_MODEL_PAPERS_100,
  WORLD_MODEL_CATEGORIES,
  WorldModelPaper,
} from "@/lib/world-model-papers-100";
import {
  WORLD_MODEL_BLOG_ARTICLES,
  PaperBlogArticle,
  getPaperBlog,
} from "@/lib/world-model-blogs-rich";
import { AppleHeader } from "@/components/apple-header";
import { AppleFooter } from "@/components/apple-footer";
import { CopilotDrawer } from "@/components/copilot-drawer";
import { WorldModelKnowledgeGraph } from "@/components/world-model-knowledge-graph";
import { PaperReaderDrawer } from "@/components/paper-reader-drawer";
import { PaperBlogViewer } from "@/components/paper-blog-viewer";

function ResearchContent() {
  const { lang } = useLanguage();
  const searchParams = useSearchParams();
  const initialBlogParam = searchParams.get("blog");
  const initialPaperParam = searchParams.get("paper");

  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [viewMode, setViewMode] = useState<"graph" | "blogs" | "papers">("graph");

  // 深度论文博客全屏研读状态
  const [activeBlog, setActiveBlog] = useState<PaperBlogArticle | null>(() => {
    if (initialPaperParam) {
      const p = WORLD_MODEL_PAPERS_100.find((item) => item.id === initialPaperParam);
      if (p) return getPaperBlog(p);
    }
    if (initialBlogParam) {
      return WORLD_MODEL_BLOG_ARTICLES.find((b) => b.id === initialBlogParam) || null;
    }
    return null;
  });

  // 图谱当前选中的论文 (用于下方 Markdown 风格即时研读)
  const [selectedGraphPaper, setSelectedGraphPaper] = useState<WorldModelPaper>(
    WORLD_MODEL_PAPERS_100[0]
  );

  // 论文轻量抽屉状态
  const [readingPaper, setReadingPaper] = useState<WorldModelPaper | null>(null);
  const [readerOpen, setReaderOpen] = useState<boolean>(false);

  // AI 助手抽屉联动状态
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [copilotQuery, setCopilotQuery] = useState("");

  const [copiedBibtexId, setCopiedBibtexId] = useState<string | null>(null);

  useEffect(() => {
    if (initialPaperParam) {
      const p = WORLD_MODEL_PAPERS_100.find((item) => item.id === initialPaperParam);
      if (p) {
        const timer = setTimeout(() => {
          setActiveBlog(getPaperBlog(p));
        }, 0);
        return () => clearTimeout(timer);
      }
    }
    if (initialBlogParam) {
      const target = WORLD_MODEL_BLOG_ARTICLES.find((b) => b.id === initialBlogParam);
      if (target) {
        const timer = setTimeout(() => {
          setActiveBlog(target);
        }, 0);
        return () => clearTimeout(timer);
      }
    }
  }, [initialPaperParam, initialBlogParam]);

  useEffect(() => {
    const nodes = document.querySelectorAll(".terra-reveal");
    if (!("IntersectionObserver" in window)) {
      nodes.forEach((n) => n.classList.add("is-visible"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
          }
        });
      },
      { threshold: 0.08 }
    );
    nodes.forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, [selectedCategory, searchQuery, viewMode, activeBlog, lang]);

  const filteredPapers = WORLD_MODEL_PAPERS_100.filter((paper) => {
    const matchCategory = selectedCategory === "all" || paper.category === selectedCategory;
    if (!matchCategory) return false;
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      paper.title.toLowerCase().includes(q) ||
      paper.titleZh.toLowerCase().includes(q) ||
      paper.org.toLowerCase().includes(q) ||
      paper.venue.toLowerCase().includes(q) ||
      paper.arxiv.toLowerCase().includes(q) ||
      paper.abstract.toLowerCase().includes(q) ||
      paper.abstractZh.toLowerCase().includes(q)
    );
  });

  const featuredPaper = WORLD_MODEL_PAPERS_100[0];

  const handleCopyBibtex = async (paperId: string, bibtex: string) => {
    try {
      await navigator.clipboard.writeText(bibtex);
      setCopiedBibtexId(paperId);
      setTimeout(() => setCopiedBibtexId(null), 2000);
    } catch {
      setCopiedBibtexId(paperId);
      setTimeout(() => setCopiedBibtexId(null), 2000);
    }
  };

  const handleOpenPaper = (paper: WorldModelPaper) => {
    setReadingPaper(paper);
    setActiveBlog(getPaperBlog(paper));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleOpenBlogFromDrawer = (blog: PaperBlogArticle) => {
    setReaderOpen(false);
    setActiveBlog(blog);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleAskAiAboutPaper = (paperTitle: string) => {
    setReaderOpen(false);
    setCopilotQuery(
      lang === "en"
        ? `Explain the core architecture, mathematical breakthrough, and impact of "${paperTitle}"`
        : `深度解析论文《${paperTitle}》的核心架构机制、数学突破与技术价值`
    );
    setCopilotOpen(true);
  };

  return (
    <div className="min-h-[100dvh] bg-[var(--bg-ground)] text-[var(--ink)] flex flex-col justify-between overflow-x-hidden selection:bg-[var(--accent)] selection:text-[var(--ink-inverse)]">
      {/* 1. 统一 Apple 磨砂玻璃主导航 */}
      <AppleHeader
        onOpenCopilot={() => {
          setCopilotQuery("");
          setCopilotOpen(true);
        }}
      />

      {/* 2. Apple 极简纯净副导航 (彻底取消厚重灰横条，采用白底自然留白) */}
      <div className="bg-[var(--bg-ground)] px-6 sm:px-8 py-3 text-[13px] text-[var(--ink-muted)] w-full sticky top-[118px] md:top-[68px] z-20 border-b border-[var(--line-soft)]">
        <div className="mx-auto max-w-6xl flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <nav aria-label="Breadcrumbs" className="flex flex-wrap items-center gap-2">
            <Link href="/" className="hover:text-[var(--accent)] transition no-underline text-[var(--ink-muted)] whitespace-nowrap">
              TERRA
            </Link>
            <span className="text-[var(--line-strong)]">/</span>
            <button
              type="button"
              onClick={() => {
                setActiveBlog(null);
                setViewMode("graph");
              }}
              className="hover:text-[var(--accent)] transition cursor-pointer text-[var(--ink-muted)]"
            >
              {lang === "en" ? "Research & Knowledge Base" : "前沿科研与学术知识库"}
            </button>
            {activeBlog ? (
              <>
                <span className="text-[var(--line-strong)]">/</span>
                <span className="text-[var(--ink)] font-medium truncate max-w-xs sm:max-w-md">
                  {lang === "en" ? activeBlog.title : activeBlog.titleZh}
                </span>
              </>
            ) : (
              <>
                <span className="text-[var(--line-strong)]">/</span>
                <span className="text-[var(--ink)] font-medium">
                  {viewMode === "graph"
                    ? (lang === "en" ? "Knowledge Graph" : "学术知识图谱")
                    : viewMode === "blogs"
                    ? (lang === "en" ? "Deep-Dive Blogs" : "深度论文博客")
                    : (lang === "en" ? "Paper index" : "文献索引")}
                </span>
              </>
            )}
          </nav>

          {/* 顶层视图切换胶囊 (Apple 纯白悬浮药丸) */}
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            {!activeBlog && (
              <div className="inline-flex max-w-full items-center gap-1 overflow-x-auto scrollbar-none rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--line)] p-1">
                <button
                  type="button"
                  onClick={() => setViewMode("graph")}
                  className={`rounded-[var(--radius-md)] px-3 py-1 text-[12px] font-medium transition cursor-pointer whitespace-nowrap ${
                    viewMode === "graph"
                      ? "bg-[var(--bg-ground)] text-[var(--ink)] font-semibold"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  {lang === "en" ? "Knowledge Graph" : "知识图谱"}
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("blogs")}
                  className={`rounded-[var(--radius-md)] px-3 py-1 text-[12px] font-medium transition cursor-pointer whitespace-nowrap ${
                    viewMode === "blogs"
                      ? "bg-[var(--bg-ground)] text-[var(--ink)] font-semibold"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  {lang === "en" ? "Deep-Dive Blogs" : "精选论文博客"}
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("papers")}
                  className={`rounded-[var(--radius-md)] px-3 py-1 text-[12px] font-medium transition cursor-pointer whitespace-nowrap ${
                    viewMode === "papers"
                      ? "bg-[var(--bg-ground)] text-[var(--ink)] font-semibold"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  {lang === "en" ? "Papers" : "文献"}
                </button>
              </div>
            )}

            {activeBlog ? (
              <button
                type="button"
                onClick={() => setActiveBlog(null)}
                className="rounded-[var(--radius-md)] bg-[var(--bg-surface)] px-3.5 py-1 text-[12px] font-medium text-[var(--ink)] hover:bg-[var(--bg-hover)] transition cursor-pointer"
              >
                {lang === "en" ? "← Back to Hub" : "← 返回知识库主页"}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setCopilotQuery("");
                  setCopilotOpen(true);
                }}
                className="rounded-[var(--radius-md)] bg-[var(--accent)] px-3.5 py-1 text-[12px] font-medium text-[var(--ink-inverse)] hover:bg-[var(--accent-hover)] transition cursor-pointer flex items-center gap-1.5"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--bg-ground)]" />
                <span>{lang === "en" ? "Ask Copilot AI" : "AI 智能问答"}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <main className="flex-1 py-10 sm:py-16 w-full">
        <div className="mx-auto max-w-6xl px-6 sm:px-8 space-y-16 w-full box-border">
          {/* =====================================================================
              A. 模式一：如果选中了具体某篇论文博客，全景沉浸研读
             ===================================================================== */}
          {activeBlog ? (
            <section className="terra-reveal">
              <PaperBlogViewer
                article={activeBlog}
                onBackToGraph={() => {
                  setActiveBlog(null);
                  setViewMode("graph");
                }}
                onSelectArticle={(other) => {
                  setActiveBlog(other);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                onAskAi={handleAskAiAboutPaper}
              />
            </section>
          ) : (
            <>
              {/* =====================================================================
                  B. 模式二：知识图谱视图 (Knowledge Graph)
                 ===================================================================== */}
              {viewMode === "graph" && (
                <section className="space-y-8 terra-reveal">
                  <div className="grid gap-6 md:grid-cols-[1fr_340px] md:items-center">
                    <div className="space-y-3">
                      <h1 className="text-[32px] sm:text-[42px] font-semibold tracking-tight leading-[1.12]">
                        {lang === "en" ? "World model research" : "世界模型研究"}
                      </h1>
                      <p className="text-[16px] text-[var(--ink-muted)] leading-relaxed">
                        {lang === "en"
                          ? "Select a node to read the notes. This index is a work in progress; check the original paper before citing."
                          : "选择图谱节点查看阅读笔记。索引仍在校对中，引用前请核对论文原文。"}
                      </p>
                    </div>
                    <Link href="/research/dreamer" className="block rounded-[var(--radius-lg)] border border-[var(--line)] bg-[var(--bg-ground)] p-5 text-[var(--accent)] hover:bg-[var(--bg-surface)]">
                      <strong>DreamerV3 vs PPO →</strong><span className="block text-sm mt-1">{lang === 'en' ? 'Atari 100k · 26 games · 260 published runs' : 'Atari 100k · 26 款游戏 · 260 条公开记录'}</span>
                    </Link>
                    <Link href="/research/rollouts" className="rounded-[var(--radius-lg)] bg-[var(--bg-surface)] border border-[var(--line)] p-5 hover:bg-[var(--bg-hover)] transition-colors">
                      <span className="block text-[var(--accent)] text-sm font-semibold">{lang === "en" ? "Experiment 085 · Spatial memory" : "实验 085 · 空间记忆"}</span>
                      <span className="block mt-1 font-semibold">{lang === "en" ? "When routes change →" : "当记忆里的路变了 →"}</span>
                    </Link>
                  </div>

                  {/* 交互知识图谱 */}
                  <WorldModelKnowledgeGraph
                    onSelectPaper={(paper) => {
                      setSelectedGraphPaper(paper);
                    }}
                    selectedPaperId={selectedGraphPaper.id}
                  />

                  {/* 图谱选中文献精炼卡片 (Apple 官方风格，点击直接全屏沉浸研读) */}
                  <div className="rounded-[var(--radius-lg)] bg-[var(--bg-surface)] border border-[var(--line)] shadow-[var(--shadow-card)] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 transition">
                    <div className="space-y-3 max-w-3xl">
                      <div className="flex flex-wrap items-center gap-2 text-[12px]">
                        <span className="rounded-[var(--radius-md)] bg-[var(--bg-ground)] px-3 py-0.5 font-semibold text-[var(--accent)]">
                          {lang === "en" ? selectedGraphPaper.categoryNameEn : selectedGraphPaper.categoryNameZh}
                        </span>
                        <span className="text-[var(--ink-faint)]">{selectedGraphPaper.venue} · {selectedGraphPaper.year}</span>
                        <span className="text-[var(--ink-faint)]">·</span>
                        <span className="text-[var(--ink-muted)] font-medium">{selectedGraphPaper.org}</span>
                      </div>

                      <h3 className="text-[20px] sm:text-[24px] font-semibold text-[var(--ink)] tracking-tight leading-snug">
                        {lang === "en" ? selectedGraphPaper.title : selectedGraphPaper.titleZh}
                      </h3>

                      <p className="text-[14px] sm:text-[15px] text-[var(--ink-muted)] leading-relaxed line-clamp-2 font-normal">
                        {selectedGraphPaper.highlight}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveBlog(getPaperBlog(selectedGraphPaper));
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className="rounded-[var(--radius-md)] bg-[var(--accent)] px-5 py-2 text-[13px] font-medium text-[var(--ink-inverse)] hover:bg-[var(--accent-hover)] active:scale-[0.98] transition cursor-pointer flex items-center gap-1.5"
                      >
                        <span>{lang === "en" ? "Read Full Article" : "研读学术深度长文"}</span>
                        <span>→</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleAskAiAboutPaper(selectedGraphPaper.title)}
                        className="rounded-[var(--radius-md)] bg-[var(--bg-ground)] px-4 py-2 text-[13px] font-medium text-[var(--ink)] hover:bg-[var(--bg-hover)] active:scale-[0.98] transition cursor-pointer"
                      >
                        {lang === "en" ? "Ask AI" : "咨询 AI"}
                      </button>
                    </div>
                  </div>
                </section>
              )}

              {/* =====================================================================
                  C. 模式三：精选深度论文博客画廊 (Deep-Dive Paper Blogs Gallery)
                 ===================================================================== */}
              {viewMode === "blogs" && (
                <section className="space-y-8 terra-reveal">
                  <div className="max-w-3xl space-y-2">
                    <div className="inline-flex items-center gap-2 rounded-[var(--radius-md)] bg-[var(--bg-surface)] px-3.5 py-1 text-[13px] font-medium text-[var(--accent)]">
                      <span>Peer-Reviewed Deep Dives</span>
                      <span>·</span>
                      <span>Integrated Blog Knowledge Base</span>
                    </div>
                    <h1 className="text-[32px] sm:text-[46px] font-semibold text-[var(--ink)] tracking-tight leading-[1.12]">
                      {lang === "en"
                        ? "Curated World Model Paper Blogs"
                        : "精选前沿世界模型深度研读长文"}
                    </h1>
                    <p className="text-[16px] text-[var(--ink-muted)] leading-relaxed">
                      {lang === "en"
                        ? "Read long-form architectural breakdowns, mathematical equations, code implementations, and empirical benchmark tables directly within the TERRA platform."
                        : "在平台中直接全景研读全球 Top 论文的深度博客：涵盖架构推导、可运行伪代码、消融实验表与工程启示，支持随时唤醒 AI 助手智能问答。"}
                    </p>
                  </div>

                  {/* 精选论文博客网格卡片 */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {WORLD_MODEL_BLOG_ARTICLES.map((blog) => (
                      <article
                        key={blog.id}
                        onClick={() => {
                          setActiveBlog(blog);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className="group rounded-[var(--radius-lg)] bg-[var(--bg-surface)] border border-[var(--line)] shadow-[var(--shadow-card)] overflow-hidden p-6 sm:p-8 flex flex-col justify-between space-y-6 hover:bg-[var(--bg-hover)] transition cursor-pointer"
                      >
                        <div className="space-y-4">
                          <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[var(--radius-lg)] bg-[var(--bg-ground)]">
                            <Image
                              src={blog.coverImage}
                              alt={blog.title}
                              fill
                              sizes="(max-width: 768px) 100vw, 50vw"
                              className="object-cover group-hover:scale-105 transition duration-500"
                            />
                            <div className="absolute top-3 left-3 rounded-[var(--radius-md)] bg-[var(--bg-ground)]/90 px-3 py-1 text-[12px] font-semibold text-[var(--accent)]">
                              {blog.category}
                            </div>
                          </div>

                          <div className="space-y-2">
                            <div className="flex items-center gap-2 text-[12px] text-[var(--ink-faint)]">
                              <span className="font-semibold text-[var(--ink)]">{blog.venue}</span>
                              <span>·</span>
                              <span>{blog.date}</span>
                              <span>·</span>
                              <span>{blog.readTime}</span>
                            </div>

                            <h2 className="text-[20px] sm:text-[22px] font-semibold text-[var(--ink)] tracking-tight leading-snug group-hover:text-[var(--accent)] transition">
                              {lang === "en" ? blog.title : blog.titleZh}
                            </h2>

                            <p className="text-[14px] text-[var(--ink-muted)] line-clamp-3 leading-relaxed">
                              {lang === "en" ? blog.summaryEn : blog.summaryZh}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-2 text-[13px]">
                          <span className="text-[var(--ink-faint)]">{blog.org}</span>
                          <span className="text-[var(--accent)] font-medium flex items-center gap-1">
                            <span>{lang === "en" ? "Read Full Blog" : "研读深度长文"}</span>
                            <span>→</span>
                          </span>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              )}

              {/* =====================================================================
                  D. 模式四：100 篇前沿文献库列表 (Indexed 100 Papers)
                 ===================================================================== */}
              {viewMode === "papers" && (
                <section className="space-y-6 terra-reveal">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <h2 className="text-[26px] sm:text-[34px] font-semibold text-[var(--ink)] tracking-tight">
                        {lang === "en" ? "Indexed 100 World Model Papers" : "收录的 100 篇前沿世界模型文献"}
                      </h2>
                      <p className="text-[14px] text-[var(--ink-muted)]">
                        {lang === "en"
                          ? "Filter by domain, search authors, copy BibTeX, or ask Copilot AI."
                          : "按 6 大领域结构化分类，支持全文快速检索与 BibTeX 引用。"}
                      </p>
                    </div>

                    {/* 实时搜索框 */}
                    <div className="w-full md:w-72">
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={lang === "en" ? "Filter by title, org, or arXiv..." : "检索论文、机构或主题..."}
                        className="w-full rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--line)] px-4 py-2.5 text-[14px] text-[var(--ink)] placeholder-[var(--ink-faint)] outline-none transition"
                      />
                    </div>
                  </div>

                  {/* 6 大分类过滤 Pills */}
                  <div className="flex flex-wrap items-center gap-2 pb-2">
                    <button
                      type="button"
                      onClick={() => setSelectedCategory("all")}
                      className={`rounded-[var(--radius-md)] px-4 py-1.5 text-[13px] font-medium transition shrink-0 cursor-pointer ${
                        selectedCategory === "all"
                          ? "bg-[var(--accent)] text-[var(--ink-inverse)]"
                          : "bg-[var(--bg-surface)] border border-[var(--line)] text-[var(--ink-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink)]"
                      }`}
                    >
                      {lang === "en" ? "All (100)" : "全部 (100)"}
                    </button>
                    {WORLD_MODEL_CATEGORIES.map((cat) => {
                      const count = WORLD_MODEL_PAPERS_100.filter((p) => p.category === cat.id).length;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setSelectedCategory(cat.id)}
                          className={`rounded-[var(--radius-md)] px-4 py-1.5 text-[13px] font-medium transition shrink-0 cursor-pointer ${
                            selectedCategory === cat.id
                              ? "bg-[var(--accent)] text-[var(--ink-inverse)]"
                              : "bg-[var(--bg-surface)] border border-[var(--line)] text-[var(--ink-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink)]"
                          }`}
                        >
                          <span>{lang === "en" ? cat.name : cat.nameZh}</span>
                          <span className="ml-1.5 opacity-75">({count})</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* 文献卡片流 */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredPapers.map((paper) => (
                      <div
                        key={paper.id}
                        className="rounded-[var(--radius-lg)] bg-[var(--bg-surface)] border border-[var(--line)] shadow-[var(--shadow-card)] p-5 sm:p-6 flex flex-col justify-between space-y-4 hover:bg-[var(--bg-hover)] transition"
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between text-[12px] text-[var(--ink-faint)]">
                            <span className="rounded-[var(--radius-md)] bg-[var(--bg-ground)] px-2.5 py-0.5 font-medium text-[var(--accent)]">
                              {lang === "en" ? paper.categoryNameEn : paper.categoryNameZh}
                            </span>
                            <span>{paper.venue} · {paper.year}</span>
                          </div>

                          <h3
                            onClick={() => handleOpenPaper(paper)}
                            className="text-[17px] font-semibold text-[var(--ink)] tracking-tight leading-snug cursor-pointer hover:text-[var(--accent)] transition"
                          >
                            {paper.title}
                          </h3>

                          <div className="text-[14px] text-[var(--ink-muted)]">
                            {paper.titleZh}
                          </div>

                          <p className="text-[13px] text-[var(--ink-muted)] line-clamp-3 leading-relaxed">
                            {lang === "en" ? paper.abstract : paper.abstractZh}
                          </p>
                        </div>

                        <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-[12px]">
                          <span className="text-[var(--ink-faint)] truncate max-w-[200px]">{paper.org}</span>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleCopyBibtex(paper.id, paper.bibtex)}
                              className="rounded-[var(--radius-md)] bg-[var(--bg-ground)] px-3 py-1 font-medium text-[var(--ink)] hover:bg-[#d2d2d7]/50 transition cursor-pointer"
                            >
                              {copiedBibtexId === paper.id
                                ? (lang === "en" ? "Copied" : "已复制")
                                : "BibTeX"}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleOpenPaper(paper)}
                              className="rounded-[var(--radius-md)] bg-[var(--accent)] px-3 py-1 font-medium text-[var(--ink-inverse)] hover:bg-[var(--accent-hover)] transition cursor-pointer"
                            >
                              {lang === "en" ? "Read" : "阅读"}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* 精选封面展台 (当未打开具体博客时，展示在最底部作为学术引领) */}
              <section className="rounded-[var(--radius-lg)] bg-[var(--bg-surface)] border border-[var(--line)] shadow-[var(--shadow-card)] p-8 sm:p-12 terra-reveal w-full box-border">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  <div className="lg:col-span-7 space-y-4">
                    <div className="inline-flex items-center gap-2 rounded-[var(--radius-md)] bg-[var(--bg-ground)] px-3.5 py-1 text-[13px] font-medium text-[var(--accent)]">
                      <span>Featured Milestone Publication</span>
                      <span>·</span>
                      <span>{featuredPaper.venue}</span>
                    </div>

                    <h2 className="text-[28px] sm:text-[38px] font-semibold text-[var(--ink)] tracking-tight leading-[1.12]">
                      {lang === "en" ? featuredPaper.title : featuredPaper.titleZh}
                    </h2>

                    <p className="text-[15px] sm:text-[17px] text-[var(--ink-muted)] leading-relaxed">
                      {lang === "en" ? featuredPaper.abstract : featuredPaper.abstractZh}
                    </p>

                    <div className="text-[13px] text-[var(--ink-faint)]">
                      <span className="font-medium text-[var(--ink)]">Organizations: </span>
                      {featuredPaper.org}
                    </div>

                    <div className="pt-2 flex flex-wrap items-center gap-3 text-[14px]">
                      <button
                        type="button"
                        onClick={() => handleOpenPaper(featuredPaper)}
                        className="rounded-[var(--radius-md)] bg-[var(--accent)] px-5 py-2 text-[var(--ink-inverse)] font-medium hover:bg-[var(--accent-hover)] transition cursor-pointer"
                      >
                        {lang === "en" ? "Read Milestone Paper" : "阅读里程碑论文"}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopyBibtex(featuredPaper.id, featuredPaper.bibtex)}
                        className="rounded-[var(--radius-md)] bg-[var(--bg-ground)] px-5 py-2 text-[var(--ink)] font-medium hover:bg-[var(--bg-hover)] transition cursor-pointer"
                      >
                        {copiedBibtexId === featuredPaper.id
                          ? (lang === "en" ? "BibTeX Copied!" : "已复制 BibTeX!")
                          : (lang === "en" ? "Copy BibTeX" : "复制 BibTeX")}
                      </button>
                    </div>
                  </div>

                  <div className="lg:col-span-5">
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[var(--radius-lg)] bg-[var(--bg-ground)]">
                      <Image
                        src="/images/beijing-pulse/hero-beijing.jpg"
                        alt={featuredPaper.titleZh}
                        fill
                        sizes="(max-width: 1024px) 100vw, 40vw"
                        className="object-cover"
                      />
                    </div>
                  </div>
                </div>
              </section>
            </>
          )}
        </div>
      </main>

      {/* 4. 统一 Apple 浅灰底脚 */}
      <AppleFooter omitRollouts />

      {/* 5. 论文轻量快速抽屉 */}
      <PaperReaderDrawer
        paper={readingPaper}
        isOpen={readerOpen}
        onClose={() => setReaderOpen(false)}
        onAskAi={handleAskAiAboutPaper}
        onOpenBlog={handleOpenBlogFromDrawer}
      />

      {/* 6. AI 智能问答侧边抽屉 */}
      <CopilotDrawer
        isOpen={copilotOpen}
        onClose={() => setCopilotOpen(false)}
        initialQuery={copilotQuery}
      />
    </div>
  );
}

export default function ResearchPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[100dvh] bg-[var(--bg-ground)] flex items-center justify-center text-[var(--ink-muted)] text-[15px]">
          Loading Research &amp; Knowledge Base...
        </div>
      }
    >
      <ResearchContent />
    </Suspense>
  );
}
