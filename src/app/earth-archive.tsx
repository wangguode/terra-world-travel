"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import earth from "@/components/earth.module.css";
import True3DWorldGame from "@/components/true-3d-world-game";
import { useLanguage } from "@/lib/language-context";
import { AppleHeader } from "@/components/apple-header";
import { AppleFooter } from "@/components/apple-footer";
import { CopilotDrawer } from "@/components/copilot-drawer";
import { WorldModelKnowledgeGraph } from "@/components/world-model-knowledge-graph";
import { PaperReaderDrawer } from "@/components/paper-reader-drawer";
import { WORLD_MODEL_PAPERS_100, WorldModelPaper } from "@/lib/world-model-papers-100";

export default function EarthArchive() {
  // The original hash target may have been requested before this chunk arrived.
  React.useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView({ behavior: "instant" });
  }, []);
  const router = useRouter();
  const { lang } = useLanguage();
  const t = (en: string, zh: string) => lang === "en" ? en : zh;
  const studies = [
    {
      href: "/research/dreamer",
      label: t("Published benchmark", "公开基准"),
      title: t("DreamerV3 vs PPO", "DreamerV3 与 PPO"),
      detail: t("Atari 100k · 26 games", "Atari 100k · 26 款游戏的训练曲线"),
    },
    {
      href: "/research/rollouts",
      label: t("Experiment 085", "合成实验 085"),
      title: t("When routes change", "当记忆里的路变了"),
      detail: t("3 strategies · 64 worlds", "在 64 个环境中比较三种记忆策略"),
    },
    {
      href: "/research/rollouts#sampling",
      label: t("Experiment 086", "合成实验 086"),
      title: t("How much to sample?", "需要多少新观测？"),
      detail: t("Accuracy at 5 sampling rates", "五种采样频率下的预测准确率"),
    },
    {
      href: "/research/observation",
      label: t("Experiment 088", "合成实验 088"),
      title: t("One last look?", "出发前再看一眼？"),
      detail: t("Replay two routes · 3 strategies", "回放两条路径，比较三种采样策略"),
    },
  ];

  // AI 助手抽屉状态
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [copilotQuery, setCopilotQuery] = useState("");

  // 图谱当前选中的论文
  const [selectedPaper, setSelectedPaper] = useState<WorldModelPaper>(WORLD_MODEL_PAPERS_100[0]);
  const [readingPaper, setReadingPaper] = useState<WorldModelPaper | null>(null);
  const [readerOpen, setReaderOpen] = useState(false);

  const handleSelectPaperFromGraph = (paper: WorldModelPaper) => {
    setSelectedPaper(paper);
    setReadingPaper(paper);
    const el = document.getElementById("selected-paper-card");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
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
    <div className="min-h-[100dvh] bg-[var(--bg-ground)] text-[var(--ink)] overflow-x-hidden selection:bg-[var(--accent)] selection:text-[var(--ink-inverse)]">
      {/* 1. 深空通透悬浮顶栏（零割裂，与 100dvh 地球视口一体成型） */}
      <AppleHeader
        variant="overlay"
        onOpenCopilot={() => {
          setCopilotQuery("");
          setCopilotOpen(true);
        }}
      />

      <main lang={lang} className={earth.explorer}>
        {/* 2. 地球与实景飞行 */}
        <section id="hero-3d-world" className="relative w-full bg-[#030712]">
          <True3DWorldGame
            onToggleSpecs={() => {
              const el = document.getElementById("knowledge-graph");
              el?.scrollIntoView({ behavior: "smooth" });
            }}
          />
        </section>

        <nav id="ecosystem-pillars" className={earth.studies} aria-label={t("Benchmark and experiments", "基准与实验")}>
          {studies.map(({ href, label, title, detail }) => (
            <Link key={href} href={href} prefetch={false}>
              <span>{label}</span>
              <strong>{title}</strong>
              <small>{detail}</small>
              <ArrowRight aria-hidden size={18} />
            </Link>
          ))}
        </nav>

        {/* 4. 极简白昼编辑区：100+ 篇世界模型交互式学术知识图谱 */}
        <section id="knowledge-graph" className="bg-[var(--bg-ground)] py-20 sm:py-28 w-full box-border">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 space-y-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="max-w-3xl space-y-3">
                <div className="inline-flex items-center gap-2 rounded-[var(--radius-md)] bg-[var(--bg-surface)] px-3.5 py-1 text-[12px] font-semibold text-[var(--accent)]">
                  <span>100+ Papers Indexed</span>
                  <span>·</span>
                  <span>2024–2026</span>
                </div>
                <h2 className="text-[30px] sm:text-[44px] font-semibold text-[var(--ink)] tracking-tight leading-[1.1]">
                  {lang === "en"
                    ? "Explore the World Models Knowledge Graph"
                    : "世界模型前沿学术星空与文献图谱"}
                </h2>
                <p className="text-[15px] sm:text-[17px] text-[var(--ink-muted)] leading-relaxed">
                  {lang === "en"
                    ? "Drag nodes, zoom the citation network, click any milestone paper to inspect details, or jump directly to the full research reader."
                    : "自由拖拽节点与缩放画布，点击任意文献即可查看核心贡献，或直接进入学术专刊视图与 AI Copilot 深度研读。"}
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <Link
                  href="/research"
                  className="rounded-[var(--radius-md)] bg-[var(--bg-elevated)] px-5 py-2.5 text-[13px] font-medium text-[var(--ink)] hover:bg-[var(--bg-hover)] transition no-underline"
                >
                  {lang === "en" ? "All Research Papers →" : "进入学术专刊 →"}
                </Link>
                <Link
                  href="/docs"
                  className="rounded-[var(--radius-md)] bg-[var(--bg-surface)] px-5 py-2.5 text-[13px] font-medium text-[var(--ink)] hover:bg-[var(--bg-hover)] transition no-underline"
                >
                  {lang === "en" ? "Developer Docs" : "开发者文档"}
                </Link>
              </div>
            </div>

            <WorldModelKnowledgeGraph
              onSelectPaper={handleSelectPaperFromGraph}
              selectedPaperId={selectedPaper.id}
            />

            {/* 选中文献精炼卡片 */}
            <div id="selected-paper-card" className="pt-2">
              <div className="rounded-[var(--radius-lg)] border border-black/5 bg-[var(--bg-surface)] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2.5 max-w-3xl">
                  <div className="flex flex-wrap items-center gap-2 text-[12px]">
                    <span className="rounded-[var(--radius-md)] bg-[var(--bg-ground)] px-3 py-0.5 font-semibold text-[var(--accent)]">
                      {lang === "en" ? selectedPaper.categoryNameEn : selectedPaper.categoryNameZh}
                    </span>
                    <span className="text-[var(--ink-faint)]">
                      {selectedPaper.venue} · {selectedPaper.year}
                    </span>
                    <span className="text-[var(--ink-faint)]">·</span>
                    <span className="text-[var(--ink)] font-medium">{selectedPaper.org}</span>
                  </div>

                  <h3 className="text-[20px] sm:text-[24px] font-semibold text-[var(--ink)] tracking-tight leading-snug">
                    {lang === "en" ? selectedPaper.title : selectedPaper.titleZh}
                  </h3>

                  <p className="text-[14px] text-[var(--ink-muted)] leading-relaxed line-clamp-2">
                    {selectedPaper.highlight}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => router.push(`/research?paper=${selectedPaper.id}`)}
                    className="rounded-[var(--radius-md)] bg-[var(--accent)] px-5 py-2.5 text-[13px] font-medium text-[var(--ink-inverse)] hover:bg-[var(--accent-hover)] transition cursor-pointer"
                  >
                    {lang === "en" ? "Read Full Article →" : "研读学术长文 →"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAskAiAboutPaper(selectedPaper.title)}
                    className="rounded-[var(--radius-md)] bg-[var(--bg-ground)] px-4 py-2.5 text-[13px] font-medium text-[var(--ink)] hover:bg-[var(--bg-hover)] transition cursor-pointer"
                  >
                    {lang === "en" ? "Ask AI Copilot" : "咨询 AI"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <div className="bg-[var(--bg-ground)]">
        <AppleFooter />
      </div>

      <CopilotDrawer
        isOpen={copilotOpen}
        onClose={() => setCopilotOpen(false)}
        initialQuery={copilotQuery}
      />

      <PaperReaderDrawer
        paper={readingPaper}
        isOpen={readerOpen}
        onClose={() => setReaderOpen(false)}
        onAskAi={handleAskAiAboutPaper}
      />
    </div>
  );
}
