"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useLanguage } from "@/lib/language-context";
import { OFFICIAL_DOCS, DocSection } from "@/lib/oasis-docs-data";
import { AppleHeader } from "@/components/apple-header";
import { AppleFooter } from "@/components/apple-footer";
import { CopilotDrawer } from "@/components/copilot-drawer";

function DocsContent() {
  const { lang } = useLanguage();
  const searchParams = useSearchParams();
  const initialSec = searchParams.get("sec") || "getting-started";

  const [activeDocId, setActiveDocId] = useState<string>(initialSec);
  const [activeCodeTab, setActiveCodeTab] = useState<"python" | "typescript" | "bash">("python");
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedDeclaration, setCopiedDeclaration] = useState(false);
  const [filterQuery, setFilterQuery] = useState("");
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [copilotQuery, setCopilotQuery] = useState("");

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
  }, [activeDocId, lang]);

  const currentIndex = OFFICIAL_DOCS.findIndex((d) => d.id === activeDocId);
  const currentDoc: DocSection = currentIndex >= 0 ? OFFICIAL_DOCS[currentIndex] : OFFICIAL_DOCS[0];
  const prevDoc: DocSection | null = currentIndex > 0 ? OFFICIAL_DOCS[currentIndex - 1] : null;
  const nextDoc: DocSection | null = currentIndex < OFFICIAL_DOCS.length - 1 ? OFFICIAL_DOCS[currentIndex + 1] : null;

  const categories = ["Guides", "Architecture", "Protocols", "Deployment"] as const;

  const filteredDocs = OFFICIAL_DOCS.filter((doc) => {
    if (!filterQuery) return true;
    const q = filterQuery.toLowerCase();
    return (
      doc.title.toLowerCase().includes(q) ||
      doc.category.toLowerCase().includes(q) ||
      doc.summaryEn.toLowerCase().includes(q) ||
      doc.summaryZh.toLowerCase().includes(q)
    );
  });

  const activeSnippet =
    currentDoc.codeTabs[activeCodeTab] ||
    currentDoc.codeTabs.python ||
    currentDoc.codeTabs.bash ||
    currentDoc.codeTabs.typescript ||
    "";

  const handleCopySnippet = async () => {
    try {
      await navigator.clipboard.writeText(activeSnippet);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const handleCopyDeclaration = async () => {
    try {
      await navigator.clipboard.writeText(currentDoc.declaration);
      setCopiedDeclaration(true);
      setTimeout(() => setCopiedDeclaration(false), 2000);
    } catch {
      setCopiedDeclaration(true);
      setTimeout(() => setCopiedDeclaration(false), 2000);
    }
  };

  const handleAskAiAboutTopic = () => {
    setCopilotQuery(
      lang === "en"
        ? `Explain the implementation details, signatures, and parameter specifications for "${currentDoc.title}" in TERRA-OASIS`
        : `请系统解析 TERRA-OASIS 开发文档【${currentDoc.title}】的架构设计、接口签名规范与实际调用代码`
    );
    setCopilotOpen(true);
  };

  return (
    <div className="min-h-[100dvh] bg-[var(--bg-ground)] text-[var(--ink)] flex flex-col justify-between overflow-x-hidden selection:bg-[var(--accent)] selection:text-[var(--ink-inverse)]">
      {/* 1. 统一 Apple 白昼磨砂玻璃全局主导航 */}
      <AppleHeader
        onOpenCopilot={() => {
          setCopilotQuery("");
          setCopilotOpen(true);
        }}
      />
      <div className="mx-auto max-w-7xl px-6 sm:px-8 pt-6">
        <Link
          href="/docs/reproducibility"
          className="block rounded-[var(--radius-lg)] border border-[var(--line)] bg-[var(--bg-surface)] p-5 no-underline hover:bg-[var(--bg-hover)]"
        >
          <span className="block text-[12px] font-semibold uppercase tracking-wider text-[var(--accent)]">
            {lang === "en" ? "Reproducibility & Failure Modes" : "可复现性与失败模式"}
          </span>
          <span className="mt-1 block text-[15px] text-[var(--ink)]">
            {lang === "en"
              ? "Rerun the offline scoring scripts, check fixed seeds, and read the failure modes already present in the published outputs."
              : "复跑离线计分脚本，核对固定种子，并阅读已发布输出中的失败模式。"}
          </span>
        </Link>
      </div>

      {/* 2. Apple Developer 级纯净极简面包屑栏 */}
      <div className="bg-[var(--bg-ground)] px-6 sm:px-8 py-3.5 text-[13px] text-[var(--ink-muted)] w-full sticky top-[118px] md:top-[74px] z-20 border-b border-[var(--line-soft)]">
        <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="Breadcrumbs" className="flex flex-wrap items-center gap-2">
            <Link href="/" className="hover:text-[var(--accent)] transition no-underline text-[var(--ink-muted)]">
              TERRA-OASIS
            </Link>
            <span className="text-[var(--line-strong)]">/</span>
            <Link href="/docs" className="hover:text-[var(--accent)] transition no-underline text-[var(--ink-muted)]">
              {lang === "en" ? "Developer Documentation" : "开发者技术文档中心"}
            </Link>
            <span className="text-[var(--line-strong)]">/</span>
            <span className="text-[var(--ink-faint)]">{currentDoc.category}</span>
            <span className="text-[var(--line-strong)]">/</span>
            <span className="text-[var(--ink)] font-semibold">{currentDoc.title}</span>
          </nav>

          <button
            type="button"
            onClick={handleAskAiAboutTopic}
            className="rounded-[var(--radius-md)] bg-[var(--bg-surface)] px-3.5 py-1 text-[12px] font-medium text-[var(--accent)] hover:bg-[var(--bg-hover)] transition flex items-center gap-1.5 cursor-pointer"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
            <span>{lang === "en" ? "Ask AI About This Topic" : "向 AI 询问本篇文档 ↗"}</span>
          </button>
        </div>
      </div>

      {/* 3. 系统级重塑的专业开发者文档阅读系统 (Stripe / Apple Developer 规范) */}
      <main className="flex-1 py-8 sm:py-12 w-full">
        <div className="mx-auto max-w-7xl px-6 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
            {/* 左侧：专业层级目录树 (3 列) */}
            <aside className="lg:col-span-3 space-y-6">
              {/* 文档检索输入框 */}
              <div className="relative">
                <input
                  type="text"
                  value={filterQuery}
                  onChange={(e) => setFilterQuery(e.target.value)}
                  placeholder={lang === "en" ? "Search documentation..." : "搜索章节、接口与协议..."}
                  className="w-full rounded-[var(--radius-md)] bg-[var(--bg-surface)] px-4 py-2.5 text-[13px] text-[var(--ink)] placeholder-[var(--ink-faint)] outline-none transition focus:bg-[var(--bg-ground)] focus:ring-2 focus:ring-[var(--accent)]/30"
                />
              </div>

              {/* 分组目录树导航 */}
              <nav aria-label="Documentation Tree" className="space-y-6">
                {categories.map((cat) => {
                  const docsInCat = filteredDocs.filter((d) => d.category === cat);
                  if (docsInCat.length === 0) return null;
                  return (
                    <div key={cat} className="space-y-1">
                      <div className="px-3 text-[11px] font-semibold text-[var(--ink-faint)] uppercase tracking-wider">
                        {cat}
                      </div>
                      <div className="space-y-0.5">
                        {docsInCat.map((doc) => {
                          const isActive = doc.id === currentDoc.id;
                          return (
                            <button
                              key={doc.id}
                              type="button"
                              onClick={() => {
                                setActiveDocId(doc.id);
                                window.scrollTo({ top: 0, behavior: "smooth" });
                              }}
                              className={`w-full text-left rounded-[var(--radius-sm)] px-3 py-2 text-[13px] transition flex items-center justify-between cursor-pointer ${
                                isActive
                                  ? "bg-[var(--accent-soft)] text-[var(--accent)] font-semibold"
                                  : "text-[var(--ink-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--ink)]"
                              }`}
                            >
                              <span className="leading-snug truncate">{doc.title}</span>
                              {isActive && (
                                <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)] shrink-0 ml-2" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </nav>

              {/* 关联学术星空知识库微卡片 */}
              <div className="rounded-[var(--radius-lg)] bg-[var(--bg-surface)] p-5 space-y-2.5">
                <div className="text-[13px] font-semibold text-[var(--ink)]">
                  {lang === "en" ? "World Model Research" : "前沿世界模型科研星空"}
                </div>
                <p className="text-[12px] text-[var(--ink-muted)] leading-relaxed">
                  {lang === "en"
                    ? "Explore 100+ indexed papers and read full Markdown articles directly in the platform."
                    : "在可交互知识星空中探索 100+ 篇全球前沿世界模型文献，在当前平台直接以 Markdown 风格阅读。"}
                </p>
                <Link
                  href="/research"
                  className="rounded-[var(--radius-md)] bg-[var(--bg-ground)] px-4 py-1.5 text-[12px] font-medium text-[var(--accent)] hover:bg-[var(--bg-hover)] transition w-full text-center block no-underline"
                >
                  {lang === "en" ? "Explore Research Graph ↗" : "前往前沿科研知识库 ↗"}
                </Link>
              </div>
            </aside>

            {/* 中间：以 Apple Developer / Stripe 规范深度重塑的文档正文 (7 列) */}
            <article className="lg:col-span-7 space-y-12 terra-reveal">
              {/* A. 标题与架构导读 */}
              <header id="overview" className="space-y-4">
                <div className="flex items-center gap-2 text-[12px]">
                  <span className="rounded-[var(--radius-md)] bg-[var(--bg-surface)] px-3 py-1 font-medium text-[var(--accent)]">
                    {currentDoc.category}
                  </span>
                </div>

                <h1 className="text-[34px] sm:text-[46px] font-semibold text-[var(--ink)] tracking-tight leading-[1.12]">
                  {currentDoc.title}
                </h1>

                <p className="text-[17px] sm:text-[19px] text-[var(--ink-muted)] leading-relaxed font-normal">
                  {lang === "en" ? currentDoc.summaryEn : currentDoc.summaryZh}
                </p>
              </header>

              {/* B. Apple 风格接口声明框 (Declaration Window) */}
              <section id="declaration" className="space-y-3">
                <div className="flex items-center justify-between text-[12px] text-[var(--ink-faint)]">
                  <span className="font-semibold text-[var(--ink)] uppercase tracking-wider text-[11px]">
                    DECLARATION &amp; PROTOCOL SIGNATURE
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyDeclaration}
                    className="rounded-[var(--radius-md)] bg-[var(--bg-surface)] px-3 py-0.5 font-medium text-[var(--ink)] hover:bg-[var(--bg-hover)] transition cursor-pointer"
                  >
                    {copiedDeclaration
                      ? (lang === "en" ? "Copied!" : "已复制!")
                      : (lang === "en" ? "Copy Declaration" : "复制声明")}
                  </button>
                </div>

                <div className="rounded-[var(--radius-lg)] bg-[var(--bg-surface)] p-5 text-[13px] text-[var(--ink)] leading-relaxed overflow-x-auto whitespace-pre">
                  <code>{currentDoc.declaration}</code>
                </div>
              </section>

              {/* C. 核心架构准则 Callout */}
              <section className="rounded-[var(--radius-lg)] bg-[var(--bg-surface)] p-6 space-y-2 border-l-4 border-[var(--accent)]">
                <div className="text-[13px] font-semibold text-[var(--accent)] uppercase tracking-wider">
                  {lang === "en" ? "CORE ARCHITECTURAL PRINCIPLE" : "核心架构准则与设计初衷"}
                </div>
                <p className="text-[14px] text-[var(--ink)] leading-relaxed">
                  {lang === "en"
                    ? "TERRA-OASIS eliminates rigid polygonal meshes and static vertex buffers. The entire physical world, collision surfaces, and daylight illumination are synthesized autoregressively from continuous action conditioning vectors."
                    : "TERRA-OASIS 彻底摒弃传统游戏引擎中繁复的多边形网格资产绑定，所有刚体物理碰撞与天光太阳高度角演变均由自回归扩散 Transformer 直接基于连续动作向量生成。"}
                </p>
              </section>

              {/* D. 规格参数卡片流 (Stripe API 规范，告别丑陋生硬表格) */}
              <section id="parameters" className="space-y-4" data-ui="true">
                <div className="space-y-1">
                  <h2 className="text-[22px] sm:text-[26px] font-semibold text-[var(--ink)] tracking-tight">
                    {lang === "en" ? "Parameters & Attributes" : "接口参数与属性字段规范"}
                  </h2>
                  <p className="text-[14px] text-[var(--ink-muted)]">
                    {lang === "en"
                      ? "Configuration options and runtime arguments accepted by this module."
                      : "详细说明本模块接收的初始化配置项、动作张量维度与执行参数。"}
                  </p>
                </div>

                <div className="space-y-3">
                  {currentDoc.parameters.map((param, pIdx) => (
                    <div
                      key={pIdx}
                      className="rounded-[var(--radius-lg)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-2 transition hover:bg-[var(--bg-hover)]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <code className="text-[14px] font-semibold text-[var(--accent)]">
                            {param.name}
                          </code>
                          <span className="rounded-[var(--radius-md)] bg-[var(--bg-ground)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-muted)]">
                            {param.type}
                          </span>
                        </div>
                        <span className="text-[11px] font-medium text-[var(--ink-faint)] uppercase tracking-wider">
                          Required
                        </span>
                      </div>
                      <p className="text-[13px] text-[var(--ink-muted)] leading-relaxed">
                        {lang === "en" ? param.descEn : param.descZh}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* E. 交互式代码运行控制台 (Mac 窗口三色圆点高质感代码台) */}
              <section id="code-console" className="space-y-4">
                <div className="space-y-1">
                  <h2 className="text-[22px] sm:text-[26px] font-semibold text-[var(--ink)] tracking-tight">
                    {lang === "en" ? "Code Runner Console" : "可运行代码实现与控制台"}
                  </h2>
                  <p className="text-[14px] text-[var(--ink-muted)]">
                    {lang === "en"
                      ? "Ready-to-run integration snippets across supported languages and execution runtimes."
                      : "开箱即用的跨语言调用示例，可在本地 Python 环境、浏览器 WebGPU 或终端 CLI 中直接运行。"}
                  </p>
                </div>

                <div className="rounded-[var(--radius-lg)] bg-[var(--bg-elevated)] overflow-hidden text-[#f5f5f7]">
                  {/* 控制台顶部标签栏：带 Mac 窗口三色圆点 */}
                  <div className="p-4 bg-[var(--bg-hover)] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1.5">
                        <span className="h-3 w-3 rounded-[var(--radius-md)] bg-[#ff5f56]" />
                        <span className="h-3 w-3 rounded-[var(--radius-md)] bg-[#ffbd2e]" />
                        <span className="h-3 w-3 rounded-[var(--radius-md)] bg-[#27c93f]" />
                      </div>

                      {/* 语言选项切换卡 */}
                      <div className="inline-flex items-center gap-1 rounded-[var(--radius-md)] bg-[var(--bg-ground)]/10 p-0.5">
                        {(["python", "typescript", "bash"] as const).map((tab) => {
                          const isTabActive = activeCodeTab === tab;
                          return (
                            <button
                              key={tab}
                              type="button"
                              onClick={() => setActiveCodeTab(tab)}
                              className={`rounded-[var(--radius-md)] px-3 py-0.5 text-[12px] font-medium transition cursor-pointer ${
                                isTabActive
                                  ? "bg-[var(--bg-ground)] text-[var(--ink)] font-semibold"
                                  : "text-[var(--ink)]/70 hover:text-[var(--ink)]"
                              }`}
                            >
                              {tab === "python"
                                ? "Python SDK"
                                : tab === "typescript"
                                ? "TypeScript (WebGPU)"
                                : "Shell CLI"}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleCopySnippet}
                      className="rounded-[var(--radius-md)] bg-[var(--bg-ground)]/10 px-3.5 py-1 text-[12px] font-medium text-[var(--ink)] hover:bg-[var(--bg-ground)]/20 transition cursor-pointer"
                    >
                      {copiedCode
                        ? (lang === "en" ? "Copied!" : "已复制!")
                        : (lang === "en" ? "Copy Code" : "复制代码")}
                    </button>
                  </div>

                  {/* 代码内容区域 */}
                  <div className="p-5 sm:p-6 text-[13px] leading-relaxed overflow-x-auto whitespace-pre">
                    <code>{activeSnippet}</code>
                  </div>
                </div>
              </section>

              {/* F. 深度架构原理剖析 */}
              <section id="architecture-deepdive" className="space-y-4">
                <h2 className="text-[22px] sm:text-[26px] font-semibold text-[var(--ink)] tracking-tight">
                  {lang === "en" ? "Architecture Deep Dive" : "深度原理解析与架构机制"}
                </h2>
                <div className="rounded-[var(--radius-lg)] bg-[var(--bg-surface)] p-6 sm:p-8 space-y-4 text-[15px] text-[var(--ink-muted)] leading-relaxed">
                  <p>
                    {lang === "en"
                      ? "The core transformer blocks alternate between spatial self-attention and causal temporal attention. When user control inputs arrive via WebSocket or WebRTC data channels, the action conditioning vector is mapped into the continuous latent manifold via MLP projections."
                      : "核心 Transformer 模块在空间自注意力与因果时序注意力之间交替执行。当用户按键与位姿控制向量通过 WebSocket 或 WebRTC 数据通道传入时，动作张量通过多层感知机（MLP）无损投影至连续潜流形空间。"}
                  </p>
                  <p>
                    {lang === "en"
                      ? "By enforcing temporal sliding attention windows of 32 frames and caching key-value memory states, the pipeline achieves constant memory usage regardless of roaming session duration."
                      : "通过强制施加 32 帧的时序滑动注意力窗口与缓存键值（KV）记忆状态，推流管线可在任意时长的连续漫游中维持恒定的显存占用，彻底规避长程时空坍塌。"}
                  </p>
                </div>
              </section>

              {/* G. 导出类与结构体规范 (Associated Topics & Structures) */}
              {currentDoc.topics && currentDoc.topics.length > 0 && (
                <section id="topics-structures" className="space-y-4">
                  <h2 className="text-[22px] sm:text-[26px] font-semibold text-[var(--ink)] tracking-tight">
                    {lang === "en" ? "Exported Classes & Protocols" : "导出类与数据结构协议"}
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {currentDoc.topics.map((top, tIdx) => (
                      <div key={tIdx} className="rounded-[var(--radius-lg)] bg-[var(--bg-surface)] p-5 space-y-1.5">
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="font-semibold text-[var(--ink)] text-[14px]">
                            {top.title}
                          </span>
                          <span className="rounded-[var(--radius-md)] bg-[var(--bg-ground)] px-2 py-0.5 text-[var(--accent)] font-medium">
                            {top.type}
                          </span>
                        </div>
                        <p className="text-[13px] text-[var(--ink-muted)] leading-relaxed">
                          {lang === "en" ? top.descEn : top.descZh}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* H. 流式连贯阅读导航 (Next / Previous Navigation) */}
              <div className="pt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {prevDoc ? (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveDocId(prevDoc.id);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="rounded-[var(--radius-lg)] bg-[var(--bg-surface)] p-5 text-left space-y-1 hover:bg-[var(--bg-hover)] transition cursor-pointer"
                  >
                    <div className="text-[12px] font-semibold text-[var(--ink-faint)]">
                      {lang === "en" ? "← Previous Topic" : "← 上一章节"}
                    </div>
                    <div className="text-[14px] font-semibold text-[var(--ink)]">
                      {prevDoc.title}
                    </div>
                  </button>
                ) : <div />}

                {nextDoc ? (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveDocId(nextDoc.id);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="rounded-[var(--radius-lg)] bg-[var(--bg-surface)] p-5 text-right space-y-1 hover:bg-[var(--bg-hover)] transition cursor-pointer"
                  >
                    <div className="text-[12px] font-semibold text-[var(--ink-faint)]">
                      {lang === "en" ? "Next Topic →" : "下一章节 →"}
                    </div>
                    <div className="text-[14px] font-semibold text-[var(--accent)]">
                      {nextDoc.title}
                    </div>
                  </button>
                ) : <div />}
              </div>
            </article>

            {/* 右侧：On This Page 极简随动目录 (2 列) */}
            <aside className="hidden lg:block lg:col-span-2 space-y-4">
              <div className="sticky top-24 space-y-4">
                <div className="text-[11px] font-semibold text-[var(--ink-faint)] uppercase tracking-wider">
                  {lang === "en" ? "ON THIS PAGE" : "本篇大纲"}
                </div>
                <ul className="space-y-2 text-[13px] p-0 list-none text-[var(--ink-muted)]">
                  <li>
                    <a href="#overview" className="hover:text-[var(--accent)] transition no-underline block">
                      {lang === "en" ? "Overview" : "概述与导读"}
                    </a>
                  </li>
                  <li>
                    <a href="#declaration" className="hover:text-[var(--accent)] transition no-underline block">
                      {lang === "en" ? "Declaration" : "接口签名声明"}
                    </a>
                  </li>
                  <li>
                    <a href="#parameters" className="hover:text-[var(--accent)] transition no-underline block">
                      {lang === "en" ? "Parameters" : "参数与规格"}
                    </a>
                  </li>
                  <li>
                    <a href="#code-console" className="hover:text-[var(--accent)] transition no-underline block">
                      {lang === "en" ? "Code Runner" : "可运行代码控制台"}
                    </a>
                  </li>
                  <li>
                    <a href="#architecture-deepdive" className="hover:text-[var(--accent)] transition no-underline block">
                      {lang === "en" ? "Architecture" : "深度原理解析"}
                    </a>
                  </li>
                  <li>
                    <a href="#topics-structures" className="hover:text-[var(--accent)] transition no-underline block">
                      {lang === "en" ? "Structures & Topics" : "导出类与协议"}
                    </a>
                  </li>
                </ul>

                <div className="pt-4">
                  <button
                    type="button"
                    onClick={handleAskAiAboutTopic}
                    className="w-full rounded-[var(--radius-lg)] bg-[var(--bg-surface)] p-3.5 text-left space-y-1 hover:bg-[var(--bg-hover)] transition cursor-pointer"
                  >
                    <div className="text-[12px] font-semibold text-[var(--accent)]">
                      {lang === "en" ? "Have questions?" : "有技术疑问？"}
                    </div>
                    <div className="text-[13px] text-[var(--ink)]">
                      {lang === "en" ? "Ask Copilot AI >" : "咨询 AI 智能助手 >"}
                    </div>
                  </button>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </main>

      {/* 4. 统一 Apple 浅灰单层页脚 */}
      <AppleFooter />

      {/* 5. 论文快速抽屉 (支持需要时唤出) */}
      <CopilotDrawer
        isOpen={copilotOpen}
        onClose={() => setCopilotOpen(false)}
        initialQuery={copilotQuery}
      />
    </div>
  );
}

export default function DocsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[100dvh] bg-[var(--bg-ground)] flex items-center justify-center text-[var(--ink-muted)] text-[15px]">
          Loading Developer Documentation...
        </div>
      }
    >
      <DocsContent />
    </Suspense>
  );
}
