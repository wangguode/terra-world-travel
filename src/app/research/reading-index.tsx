"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLanguage } from "@/lib/language-context";
import { WORLD_MODEL_PAPERS_100, WORLD_MODEL_CATEGORIES, WorldModelPaper } from "@/lib/world-model-papers-100";
import { WORLD_MODEL_BLOG_ARTICLES, PaperBlogArticle, getPaperBlog } from "@/lib/world-model-blogs-rich";
import { WorldModelKnowledgeGraph } from "@/components/world-model-knowledge-graph";
import { PaperBlogViewer } from "@/components/paper-blog-viewer";
import { CopilotDrawer } from "@/components/copilot-drawer";
import s from "./archive.module.css";

export function ReadingIndex() {
  const { lang } = useLanguage();
  const t = (en: string, zh: string) => (lang === "en" ? en : zh);
  const searchParams = useSearchParams();
  const initialPaper = searchParams.get("paper");
  const initialBlog = searchParams.get("blog");

  const [viewMode, setViewMode] = useState<"graph" | "blogs" | "papers">("graph");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedGraphPaper, setSelectedGraphPaper] = useState<WorldModelPaper>(WORLD_MODEL_PAPERS_100[0]);
  const [activeBlog, setActiveBlog] = useState<PaperBlogArticle | null>(() => {
    if (initialPaper) {
      const paper = WORLD_MODEL_PAPERS_100.find((item) => item.id === initialPaper);
      if (paper) return getPaperBlog(paper);
    }
    if (initialBlog) return WORLD_MODEL_BLOG_ARTICLES.find((item) => item.id === initialBlog) ?? null;
    return null;
  });
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [copilotQuery, setCopilotQuery] = useState("");

  const filteredPapers = useMemo(() => {
    return WORLD_MODEL_PAPERS_100.filter((paper) => {
      if (selectedCategory !== "all" && paper.category !== selectedCategory) return false;
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return [paper.title, paper.titleZh, paper.org, paper.venue, paper.arxiv, paper.abstract]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [searchQuery, selectedCategory]);

  if (activeBlog) {
    return (
      <section id="reading" className={s.reading}>
        <PaperBlogViewer
          article={activeBlog}
          onBackToGraph={() => setActiveBlog(null)}
          onSelectArticle={setActiveBlog}
          onAskAi={(title) => {
            setCopilotQuery(title);
            setCopilotOpen(true);
          }}
        />
        <CopilotDrawer isOpen={copilotOpen} onClose={() => setCopilotOpen(false)} initialQuery={copilotQuery} />
      </section>
    );
  }

  return (
    <section id="reading" className={s.reading}>
      <p className={s.kicker}>{t("Reading index · work in progress", "阅读索引 · 整理中")}</p>
      <h2>{t("World Models reading graph", "世界模型阅读图谱")}</h2>
      <p className={s.readingLead}>
        {t(
          "This is a secondary index of external papers, not a TERRA experiment. Notes are incomplete; check the original paper before citing.",
          "这是外部论文的辅助阅读索引，不是 TERRA 实验。笔记仍在校对，引用前请核对原文。",
        )}
      </p>
      <div className={s.toolbar}>
        <div role="tablist" aria-label={t("Reading views", "阅读视图")}>
          {([
            ["graph", t("Graph", "图谱")],
            ["papers", t("Papers", "文献")],
            ["blogs", t("Notes", "笔记")],
          ] as const).map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={viewMode === id} onClick={() => setViewMode(id)}>
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            setCopilotQuery("");
            setCopilotOpen(true);
          }}
        >
          {t("Ask about a paper", "询问一篇论文")}
        </button>
      </div>

      {viewMode === "graph" && (
        <>
          <WorldModelKnowledgeGraph
            onSelectPaper={setSelectedGraphPaper}
            selectedPaperId={selectedGraphPaper.id}
          />
          <article className={s.paper} style={{ marginTop: 16 }}>
            <span>{selectedGraphPaper.venue} · {selectedGraphPaper.year}</span>
            <h3>{lang === "en" ? selectedGraphPaper.title : selectedGraphPaper.titleZh}</h3>
            <p>{selectedGraphPaper.highlight}</p>
            <button type="button" onClick={() => setActiveBlog(getPaperBlog(selectedGraphPaper))}>
              {t("Read notes", "阅读笔记")}
            </button>
          </article>
        </>
      )}

      {viewMode === "papers" && (
        <>
          <div className={s.toolbar}>
            <input
              className={s.search}
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={t("Filter by title, org, or arXiv", "按标题、机构或 arXiv 筛选")}
            />
            <button type="button" aria-pressed={selectedCategory === "all"} onClick={() => setSelectedCategory("all")}>
              {t("All", "全部")}
            </button>
            {WORLD_MODEL_CATEGORIES.map((category) => (
              <button
                key={category.id}
                type="button"
                aria-pressed={selectedCategory === category.id}
                onClick={() => setSelectedCategory(category.id)}
              >
                {lang === "en" ? category.name : category.nameZh}
              </button>
            ))}
          </div>
          <div className={s.papers}>
            {filteredPapers.map((paper) => (
              <article className={s.paper} key={paper.id}>
                <span>{paper.org} · {paper.year}</span>
                <h3 onClick={() => setActiveBlog(getPaperBlog(paper))}>{paper.title}</h3>
                <p>{lang === "en" ? paper.abstract : paper.abstractZh}</p>
              </article>
            ))}
          </div>
        </>
      )}

      {viewMode === "blogs" && (
        <div className={s.papers}>
          {WORLD_MODEL_BLOG_ARTICLES.map((blog) => (
            <article className={s.paper} key={blog.id}>
              <span>{blog.venue}</span>
              <h3 onClick={() => setActiveBlog(blog)}>{lang === "en" ? blog.title : blog.titleZh}</h3>
              <p>{lang === "en" ? blog.summaryEn : blog.summaryZh}</p>
            </article>
          ))}
        </div>
      )}

      <CopilotDrawer isOpen={copilotOpen} onClose={() => setCopilotOpen(false)} initialQuery={copilotQuery} />
    </section>
  );
}
