"use client";

import React, { useState, useCallback, useEffect } from "react";
import { useLanguage } from "@/lib/language-context";
import { WORLD_MODEL_PAPERS_100, WorldModelPaper } from "@/lib/world-model-papers-100";

interface CopilotDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  initialQuery?: string;
}

interface ChatMessage {
  sender: "user" | "ai";
  text: string;
  matchedPapers?: WorldModelPaper[];
}

export function CopilotDrawer({ isOpen, onClose, initialQuery }: CopilotDrawerProps) {
  const { lang } = useLanguage();

  const initialGreeting =
    lang === "en"
      ? "I can look up notes from the World Models reading index and point you to TERRA’s published experiments. The current verifiable result is 089 gripper motion prediction. This site does not run a VLA, generate video, or provide a model SDK."
      : "我可以检索世界模型阅读索引中的笔记，并指向 TERRA 已发布实验。当前可核验结果是 089 夹爪运动预测。本站不运行 VLA、不生成视频，也不提供模型 SDK。";

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    { sender: "ai", text: initialGreeting },
  ]);
  const [inputQuery, setInputQuery] = useState("");
  const [isAiTyping, setIsAiTyping] = useState(false);

  const handleSendQuery = useCallback(
    (queryText?: string) => {
      const q = (queryText || inputQuery).trim();
      if (!q) return;

      setChatMessages((prev) => [...prev, { sender: "user", text: q }]);
      setInputQuery("");
      setIsAiTyping(true);

      setTimeout(() => {
        const lowerQ = q.toLowerCase();
        const scoredPapers = WORLD_MODEL_PAPERS_100.map((p) => {
          let score = 0;
          const fullText = `${p.title} ${p.titleZh} ${p.org} ${p.category} ${p.abstract} ${p.abstractZh}`.toLowerCase();
          lowerQ.split(/\s+/).forEach((kw) => {
            if (kw.length >= 2 && fullText.includes(kw)) score += 3;
          });
          if (lowerQ.includes(p.title.toLowerCase().slice(0, 10))) score += 10;
          if (p.titleZh && lowerQ.includes(p.titleZh.slice(0, 4))) score += 10;
          return { paper: p, score };
        });

        scoredPapers.sort((a, b) => b.score - a.score);
        const matchedPapers = scoredPapers.filter((s) => s.score > 0).slice(0, 3).map((s) => s.paper);

        let responseText = "";
        if (lowerQ.includes("089") || lowerQ.includes("gripper") || lowerQ.includes("夹爪") || lowerQ.includes("reproduc")) {
          responseText =
            lang === "en"
              ? "089 replays four recorded SO-101 clips and scores two fixed rules: action tracking and hold. Desk01 at 15 frames is 12.12 mm tracking vs 36.16 mm hold. Commands, seeds, and failure modes are on /docs and /docs/reproducibility. No VLA inference."
              : "089 回放四段 SO-101 真机录像，并给动作跟随和位置保持两种固定规则计分。积木分拣在 15 帧时为 12.12 mm 对 36.16 mm。复跑命令、种子和失败模式见 /docs 与 /docs/reproducibility。未运行 VLA。";
        } else if (matchedPapers.length > 0) {
          const topP = matchedPapers[0];
          responseText =
            lang === "en"
              ? `Reading-index match: "${topP.title}" (${topP.org}, ${topP.year}).\n\n${topP.abstract}\n\nNote: ${topP.highlight}\n\nThis is an external paper note, not a TERRA experiment.`
              : `阅读索引匹配：《${topP.titleZh}》（${topP.org}，${topP.venue}）。\n\n${topP.abstractZh}\n\n笔记：${topP.highlight}\n\n这是外部论文笔记，不是 TERRA 实验。`;
        } else {
          responseText =
            lang === "en"
              ? "I can discuss the 089 evaluation, archive experiments 085–088, DreamerV3 vs PPO, or a paper in the reading index. I cannot provide SDK, cluster, or model-weight instructions because those artifacts are not part of this site."
              : "我可以说明 089 评测、归档实验 085–088、DreamerV3 与 PPO，或阅读索引中的论文。本站没有 SDK、集群或模型权重，因此无法提供这类说明。";
        }

        setChatMessages((prev) => [
          ...prev,
          {
            sender: "ai",
            text: responseText,
            matchedPapers: matchedPapers.length > 0 ? matchedPapers : undefined,
          },
        ]);
        setIsAiTyping(false);
      }, 380);
    },
    [inputQuery, lang],
  );

  useEffect(() => {
    if (isOpen && initialQuery) {
      const timer = setTimeout(() => {
        handleSendQuery(initialQuery);
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen, initialQuery, handleSendQuery]);

  if (!isOpen) return null;

  const PRESET_QUERIES = [
    lang === "en" ? "What does the 089 gripper evaluation measure?" : "089 夹爪评测测量的是什么？",
    lang === "en" ? "How do I rerun the offline scoring checks?" : "如何复跑离线计分核对？",
    lang === "en" ? "What is archived in DreamerV3 vs PPO?" : "DreamerV3 与 PPO 归档了什么？",
    lang === "en" ? "What did spatial memory experiments 085–087 test?" : "空间记忆实验 085–087 检验了什么？",
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-black/50 transition-opacity" onClick={onClose} aria-hidden="true" />
      <aside
        data-ui="copilot-drawer"
        aria-label={lang === "en" ? "TERRA notes assistant" : "TERRA 笔记助手"}
        className="relative z-10 w-full max-w-md sm:max-w-xl h-full bg-[var(--bg-ground)] flex flex-col justify-between"
      >
        <div className="p-6 bg-[var(--bg-surface)] flex items-center justify-between">
          <div>
            <div className="text-[17px] font-semibold text-[var(--ink)] tracking-tight">
              {lang === "en" ? "TERRA notes" : "TERRA 笔记"}
            </div>
            <div className="text-[13px] text-[var(--ink-muted)]">
              {lang === "en" ? "089 evaluation, archive experiments, and reading notes" : "089 评测、归档实验与阅读笔记"}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[var(--radius-md)] bg-[var(--bg-ground)] px-3.5 py-1 text-[13px] font-medium text-[var(--ink)] hover:bg-[var(--bg-hover)] transition cursor-pointer"
          >
            {lang === "en" ? "Close" : "关闭"}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {chatMessages.map((msg, index) => (
            <div key={index} className={`flex flex-col ${msg.sender === "user" ? "items-end" : "items-start"}`}>
              <div className="text-[11px] font-medium text-[var(--ink-faint)] mb-1 px-1">
                {msg.sender === "user" ? (lang === "en" ? "You" : "提问") : lang === "en" ? "TERRA notes" : "TERRA 笔记"}
              </div>
              <div
                className={`max-w-[92%] rounded-[var(--radius-lg)] px-5 py-3.5 text-[14px] leading-relaxed ${
                  msg.sender === "user" ? "bg-[var(--accent)] text-[var(--ink-inverse)]" : "bg-[var(--bg-surface)] text-[var(--ink)]"
                }`}
              >
                <div className="whitespace-pre-wrap">{msg.text}</div>
                {msg.matchedPapers && msg.matchedPapers.length > 0 && (
                  <div className="mt-4 pt-3 space-y-2">
                    {msg.matchedPapers.map((paper) => (
                      <div key={paper.id} className="rounded-[var(--radius-md)] bg-[var(--bg-ground)] p-3 space-y-1 text-[13px] text-[var(--ink)]">
                        <div className="font-semibold text-[var(--accent)]">{paper.title}</div>
                        <div className="text-[12px] text-[var(--ink-muted)]">{paper.org} · {paper.venue}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          {isAiTyping && (
            <div className="flex items-center gap-2 text-[13px] text-[var(--ink-muted)] bg-[var(--bg-surface)] w-fit px-4 py-2 rounded-[var(--radius-md)]">
              {lang === "en" ? "Looking through published notes…" : "正在查阅已发布笔记…"}
            </div>
          )}
        </div>

        <div className="px-6 py-2 bg-[var(--bg-ground)]">
          <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
            {PRESET_QUERIES.map((pq) => (
              <button
                key={pq}
                type="button"
                onClick={() => handleSendQuery(pq)}
                className="rounded-[var(--radius-md)] bg-[var(--bg-surface)] px-3 py-1 text-[12px] text-[var(--ink-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink)] transition text-left cursor-pointer"
              >
                {pq}
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 bg-[var(--bg-surface)]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendQuery();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={inputQuery}
              onChange={(e) => setInputQuery(e.target.value)}
              placeholder={lang === "en" ? "Ask about 089, the archive, or a paper" : "询问 089、归档实验或一篇论文"}
              className="flex-1 rounded-[var(--radius-md)] bg-[var(--bg-ground)] px-4 py-2.5 text-[14px] text-[var(--ink)] placeholder-[var(--ink-faint)] outline-none transition"
            />
            <button
              type="submit"
              className="rounded-[var(--radius-md)] bg-[var(--accent)] px-5 py-2.5 text-[14px] font-medium text-[var(--ink-inverse)] hover:bg-[var(--accent-hover)] transition shrink-0 cursor-pointer"
            >
              {lang === "en" ? "Send" : "发送"}
            </button>
          </form>
        </div>
      </aside>
    </div>
  );
}
