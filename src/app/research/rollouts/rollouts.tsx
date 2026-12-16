"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, Globe2, Languages } from "lucide-react";
import { useLanguage } from "@/lib/language-context";
import report from "../../../../public/experiments/085.json";
import sampling from "../../../../public/experiments/086.json";
import Timing from "./timing";
import s from "./report.module.css";

type Scenario = keyof typeof report.conditions;
const { shift, stable } = sampling.conditions;
const signed = (value: number) => (value > 0 ? "+" : "") + value.toFixed(2);
const n = report.test_paths_per_condition;
const percent = (count: number) => ((100 * count) / n).toFixed(2) + "%";

export default function Rollouts() {
  const { lang, toggleLang } = useLanguage();
  const t = (en: string, zh: string) => (lang === "en" ? en : zh);
  const [scenario, select] = useState<Scenario>("noisy_shift");
  const choices: [Scenario, string, string][] = [
    [
      "clean",
      t("Stable", "静态环境"),
      t(
        "No noise or detours. The last observation is enough.",
        "路线不变且没有噪声，只记住最后一次观测就够了。",
      ),
    ],
    [
      "noisy",
      t("Noisy", "静态有噪声"),
      t(
        "With 10% label noise and no detours, pooling all observations wins narrowly.",
        "路线不变，探索标签有 10% 的概率出错。合并两轮观测略胜。",
      ),
    ],
    [
      "noisy_shift",
      t("Detour, then explore", "改道后再探索"),
      t(
        "Two routes change before the last eight exploration paths. Labels have a 10% error probability.",
        "两条路线在最后 8 条探索路径之前改变，探索标签有 10% 的概率出错。",
      ),
    ],
    [
      "noisy_late_shift",
      t("Unseen detour", "改道后无观测"),
      t(
        "Both routes change after exploration. With 10% label noise and no fresh evidence, recent votes lose their advantage.",
        "两条路线在探索结束后才改变，标签噪声为 10%。缺少新证据，近期投票不再占优。",
      ),
    ],
  ];
  const {
    models,
    recent_first_vs: { pooled },
  } = report.conditions[scenario];
  const a = models.recent_first.open_loop;
  const b = models.pooled.open_loop;
  const { wins, ties, losses } = pooled.by_scene;
  const rows = [
    ["recent_first", t("Recent first", "近期优先")],
    ["pooled", t("Pooled votes", "合并投票")],
    ["last", t("Last observed", "末次观测")],
  ] as const;
  return (
    <main lang={lang} className={s.page}>
      <div className={s.wrap}>
        <nav className={s.nav}>
          <Link href="/" prefetch={false}>
            <Globe2 size={24} />
            TERRA-OASIS
          </Link>
          <Link href="/research" prefetch={false}>
            <ArrowLeft size={16} />
            {t("Research", "研究")}
          </Link>
          <button onClick={toggleLang}>
            <Languages size={17} />
            {t("中文", "English")}
          </button>
        </nav>
        <header className={s.hero}>
          <div>
            <div className={s.kicker}>
              {t("Experiment 085  /  Spatial memory", "实验 085  /  空间记忆")}
            </div>
            <h1>{t("When routes change", "当记忆里的路变了")}</h1>
            <p>
              {t(
                "Should a model trust yesterday’s map or its latest observations? We tested both on 64 synthetic worlds.",
                "地图和最新观测发生冲突时，模型该相信哪一个？我们在 64 个合成环境中比较了三种策略。",
              )}
            </p>
            <div className={s.jump}>
              <a href="#sampling">{t("086 · How much new evidence is enough? ↓", "086 · 需要多少新观测？ ↓")}</a>
              <a href="#timing">{t("087 · When should we sample? ↓", "087 · 何时采样？ ↓")}</a>
              <Link href="/research/observation">{t("088 · One last look? →", "088 · 出发前再看一眼？ →")}</Link>
            </div>
          </div>
          <svg
            viewBox="0 0 320 148"
            aria-hidden="true"
            fill="none"
            strokeLinecap="round"
          >
            <defs>
              <pattern
                id="grid"
                width="16"
                height="16"
                patternUnits="userSpaceOnUse"
              >
                <circle cx="8" cy="8" r="1" fill="#b9d4fa" />
              </pattern>
            </defs>
            <rect width="320" height="148" fill="url(#grid)" />
            <g stroke="#a1bfee" strokeWidth="3" strokeDasharray="5 7">
              <path d="M104 88H155Q168 88 181 101L192 112Q200 120 215 120H280" />
            </g>
            <path
              stroke="#2067ed"
              strokeWidth="5"
              d="M24 120L48 96Q56 88 68 88H116Q132 88 142 78L186 34Q196 24 211 24H280"
            />
            <g stroke="#2067ed" fill="white" strokeWidth="4">
              <circle cx="24" cy="120" r="7" />
              <circle cx="104" cy="88" r="7" />
              <circle cx="280" cy="24" r="8" />
              <circle cx="280" cy="120" r="6" stroke="#a1bfee" />
            </g>
            <circle cx="280" cy="24" r="19" fill="#2067ed" opacity=".12" />
          </svg>
        </header>
        <section className={s.panel}>
          <div
            className={s.controls}
            role="group"
            aria-label={t("Environment", "实验环境")}
          >
            {choices.map(([id, name]) => (
              <button
                key={id}
                aria-pressed={scenario === id}
                onClick={() => select(id)}
              >
                {name}
              </button>
            ))}
          </div>
          <div aria-live="polite" aria-atomic="true">
            <p className={s.context}>
              {choices.find(([id]) => scenario === id)?.[2]}
            </p>
            <div className={s.figure}>
              <div>
                <h2>{t("All 16 steps correct", "16 步全部预测正确")}</h2>
                <p>
                  {t(
                    "Exact paths out of 2,048. Unknown steps count as misses.",
                    "共 2,048 条测试路径。任何一步未知也算失败。",
                  )}
                </p>
                {rows.map(([id, name]) => (
                  <div className={s.row} key={id}>
                    <span>{name}</span>
                    <div aria-hidden="true">
                      <i style={{ width: percent(models[id].exact) }} />
                    </div>
                    <small>{models[id].exact.toLocaleString("en-US")}</small>
                    <b>{percent(models[id].exact)}</b>
                  </div>
                ))}
              </div>
              <aside>
                {t("Recent first vs. pooled", "近期优先对比合并投票")}
                <strong>
                  {pooled.delta_pp > 0 ? "+" : ""}
                  {pooled.delta_pp.toFixed(2)}{" "}
                  <small>{t("pp", "个百分点")}</small>
                </strong>
                {t(
                  `${wins} wins · ${ties} ties · ${losses} losses`,
                  `${wins} 胜 · ${ties} 平 · ${losses} 负`,
                )}
                <p>{t("Paired across 64 worlds", "按 64 个环境逐一比较")}</p>
              </aside>
            </div>
          </div>
        </section>
        <section className={s.method}>
          <h2>{t("Step audit", "逐步复核")}</h2>
          <p aria-live="polite">
            {t(`Recent first minus pooled across ${report.test_steps_per_condition.toLocaleString("en-US")} steps: correct ${a.correct - b.correct}, wrong ${a.wrong - b.wrong}, unknown ${a.unknown - b.unknown}.`,
              `近期优先减去合并投票（共 ${report.test_steps_per_condition.toLocaleString("en-US")} 步）：正确 ${a.correct - b.correct}，错误 ${a.wrong - b.wrong}，未知 ${a.unknown - b.unknown}。`)}
          </p>
          <p>{t("These are net differences, not matched step transitions. Download the counts below and the script into one folder. Run node audit-085.mjs to verify totals and recompute all four comparisons. Our local rerun with seeds 8500–8563 matched the published JSON byte for byte. This download checks the counts, not individual paths.",
            "这些是净差，不能还原单步变化。把下方计数和脚本下载到同一目录，运行 node audit-085.mjs 可检查总数并重算四组比较。本地用种子 8500–8563 重跑，结果与已发布的 JSON 逐字节一致。下载脚本仅复核计数，不生成原始路径。")}</p>
          <a href="../experiments/audit-085.mjs" download><Download size={16}/>{t("Download analysis script", "下载复核脚本")}</a>
        </section>
        <section className={s.method}>
          <h2>{t("How we tested", "实验方法")}</h2>
          <p>
            {t(
              "Each world has 24 places and 48 directed routes. We hide 12 routes. Each method sees the same 16 early and 8 recent exploration paths, then predicts 32 new paths from only a starting point and a sequence of actions.",
              "每个环境有 24 个地点、48 条有向路线，隐藏其中 12 条。三种策略共用前 16 条和最近 8 条探索路径。测试时只给出起点和动作序列，独立预测 32 条新路径。",
            )}
          </p>
          <p>
            {t(
              "Recent-first voting accepts a destination when it has at least two recent votes and a strict majority. Otherwise it applies the same rule to both rounds combined. No ground-truth positions are fed back during prediction.",
              "近期优先策略要求终点在近期至少获得两票且超过半数，否则合并两轮，按同一规则判断。预测途中不使用真实位置纠偏。",
            )}
          </p>
          <p>
            {t(
              "This measures symbolic route recovery on the same maps, not video generation, navigation in real streets or performance on unseen maps.",
              "这项实验只评估同一张地图中的符号路线恢复，不验证视频生成、真实街道导航或跨地图泛化。",
            )}
          </p>
          <a download href="../experiments/085.json">
            <Download size={16} />
            {t("Download aggregate counts (JSON)", "下载聚合计数（JSON）")}
          </a>
        </section>
        <section id="sampling" className={s.sampling} aria-labelledby="sampling-title">
          <div className={s.kicker}>{t("Experiment 086  /  Sampling", "实验 086  /  观测抽样")}</div>
          <h2 id="sampling-title">{t("How much new evidence is enough?", "需要多少新观测？")}</h2>
          <p>{t(
            "After a detour, recent-first voting gained 25.49 percentage points with 128 new observations, but just 0.34 with eight. On unchanged routes it never outperformed pooling.",
            "改道后，保留 128 条新观测时，近期优先比合并投票高出 25.49 个百分点。只留 8 条时，优势缩小到 0.34 个百分点。路线不变时，近期优先在五档中都没有胜出。",
          )}</p>
          <div className={s.panel}>
            <table className={s.results}>
              <caption>{t("16-step paths predicted exactly after a detour", "改道后，16 步全部预测正确的路径占比")}</caption>
              <thead><tr>
                <th scope="col">{t("New labels", "新观测数")}</th>
                <th scope="col">{t("Pooled", "合并投票")}</th>
                <th scope="col">{t("Recent first", "近期优先")}</th>
                <th scope="col" className={s.interval}>{t("Gain · 95% CI (pp)", "提升与 95% 置信区间（百分点）")}</th>
                <th scope="col">{t("Gain (pp)", "提升（百分点）")}</th>
                <th scope="col">{t("95% CI", "95% 置信区间")}</th>
                <th scope="col">{t("Stable Δ (pp)", "未改道差值（百分点）")}</th>
              </tr></thead>
              <tbody>{shift.map(({ retained, exact_pct, paired_scene_delta_pp: delta, bootstrap95_pp: [lo, hi] }, i) => (
                <tr key={retained}>
                  <th scope="row">{retained}</th>
                  <td>{exact_pct.pooled.toFixed(2)}%</td>
                  <td>{exact_pct.recent_first.toFixed(2)}%</td>
                  <td className={s.interval} aria-hidden="true">
                    <div><span style={{ left: `${lo / 30 * 100}%`, width: `${(hi - lo) / 30 * 100}%` }} />
                      <i style={{ left: `${delta / 30 * 100}%` }} /></div>
                  </td>
                  <td className={s.gain}>{signed(delta)}</td>
                  <td>{lo.toFixed(2)}–{hi.toFixed(2)}</td>
                  <td>{signed(stable[i].paired_scene_delta_pp)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          <div className={s.method}>
            <h2>{t("Paired comparison", "配对比较")}</h2>
            <p>{t(
              "We reused the 64 synthetic worlds from 085, with 2,048 distinct paths per condition, 256 historical observations and 10% label noise. We kept every 1st, 2nd, 4th, 8th or 16th recent label and averaged over all starting offsets.",
              "沿用实验 085 的 64 个合成环境，每个条件测试 2,048 条不同路径。固定 256 条历史观测，标签错误概率为 10%。对近期标签分别按 1、2、4、8、16 的步幅抽样，再对所有起始偏移取平均。",
            )}</p>
            <p>{t(
              "Differences are recent first minus pooled, computed before rounding. The 95% intervals use 2,000 paired bootstrap resamples of worlds, not steps or offsets. The stable control uses the same sampling without detours.",
              "差值为近期优先减去合并投票，在四舍五入前计算。以环境为单位做 2,000 次配对自助重采样，估计 95% 置信区间，不把各步或各偏移视为独立样本。未改道组采用相同抽样方法。",
            )}</p>
            <p>{t("This varies the number of symbolic observations, not elapsed time or video frame rate.", "这里改变的是符号观测数量，不是时间间隔或视频帧率。")}</p>
            <a download href="/experiments/086.json"><Download size={16} />{t("Download 086 results (JSON)", "下载 086 聚合结果（JSON）")}</a>
          </div>
        </section>
        <Timing t={t} />
      </div>
    </main>
  );
}
