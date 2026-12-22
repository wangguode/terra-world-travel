"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Download,
  MoveRight,
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useLanguage } from "@/lib/language-context";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ArchiveBanner, ArchiveReturn } from "@/components/archive-chrome";
import scores from "../../../../public/experiments/dreamer/atari.json";
import s from "./explorer.module.css";

const source = `https://github.com/danijar/dreamerv3/tree/${scores.revision}`;
const names = { dreamerv3: "DreamerV3", ppo_fixhp: "PPO · FixHP" };
const keys = ["dreamerv3", "ppo_fixhp"] as const;
const label = (id: string) =>
  id
    .split("_")
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
function subscribe(fn: () => void) {
  window.addEventListener("hashchange", fn);
  return () => window.removeEventListener("hashchange", fn);
}
const selected = () => window.location.hash.slice(1);
const format = (v: number | null) =>
  v === null
    ? "—"
    : v.toLocaleString("en-US", {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      });
function summarize(runs: (number | null)[][], bin: number) {
  const values = runs.map((r) => r[bin]).filter((v) => v !== null);
  return {
    mean: values.length
      ? values.reduce((a, b) => a + b, 0) / values.length
      : null,
    n: values.length,
  };
}

export default function Explorer() {
  const { lang } = useLanguage();
  const t = (en: string, zh: string) => (lang === "en" ? en : zh);
  const id = useSyncExternalStore(subscribe, selected, () => "alien");
  const task = scores.tasks.find((row) => row.task === id) ?? scores.tasks[0];
  const [index, setIndex] = useState(scores.ends.length - 1);
  const data = scores.ends.map((end, i) => ({
    end: end / 1000,
    dreamerv3: summarize(task.dreamerv3, i).mean,
    ppo_fixhp: summarize(task.ppo_fixhp, i).mean,
  }));
  const at = data[index];
  const interval = `${at.end - 20}k – ${at.end}k`;
  const picks = [
    ["alien", t("A widening gap", "差距扩大")],
    ["freeway", t("PPO leads late", "PPO 后期领先")],
    ["up_n_down", t("Missing runs", "样本缺失")],
  ];
  return (
    <>
    <SiteHeader />
    <ArchiveBanner />
    <main className={s.page} lang={lang}>
      <div className={s.wrap}>
        <header>
          <div className={s.eyebrow}>
            Atari 100k　/　{t("Published runs", "公开实验记录")}
          </div>
          <h1>
            {t(
              "Does imagination help an agent learn?",
              "让智能体先在脑中演练，学得会更快吗？",
            )}
          </h1>
          <p>
            {t(
              "DreamerV3 learns from imagined trajectories. Compare it with PPO in 26 games, using scores published by the Dreamer team.",
              "DreamerV3 会在学到的世界模型里模拟未来，再练习决策。用团队公布的 26 款游戏记录，看看它和 PPO 的差距如何变化。",
            )}
          </p>
        </header>
        <div className={s.grid}>
          <section className={s.board}>
            <div className={s.bar}>
              <h2>{label(task.task)}</h2>
              <label>
                {t("Game", "任务")}
                <select
                  value={task.task}
                  onChange={(e) => {
                    window.location.hash = e.target.value;
                  }}
                >
                  {scores.tasks.map((row) => (
                    <option value={row.task} key={row.task}>
                      {label(row.task)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className={s.legend}>
              {keys.map((k) => (
                <span key={k}>
                  <i />
                  {names[k]}
                </span>
              ))}
              <small>{t("Mean game score", "原始得分均值")}</small>
            </div>
            <div className={s.plot}>
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <LineChart
                  data={data}
                  margin={{ top: 12, left: 0, right: 23, bottom: 0 }}
                  accessibilityLayer
                >
                  <CartesianGrid
                    vertical={false}
                    stroke="rgba(15, 23, 42, 0.07)"
                    strokeDasharray="3 4"
                  />
                  <XAxis
                    dataKey="end"
                    tickFormatter={(x) => `${x}k`}
                    ticks={[20, 100, 200, 300, 400]}
                    axisLine={false}
                    tickLine={false}
                    tickMargin={9}
                    tick={{ fill: "#64748b" }}
                  />
                  <YAxis
                    width={53}
                    tickFormatter={(x) => Number(x).toLocaleString("en-US")}
                    axisLine={false}
                    tickLine={false}
                    tickMargin={8}
                    tick={{ fill: "#64748b" }}
                  />
                  <Tooltip
                    formatter={(v) => format(Number(v))}
                    labelFormatter={(x) => `${Number(x) - 20}k – ${x}k`}
                    contentStyle={{ borderRadius: 12, background: "#ffffff", border: "1px solid rgba(15, 23, 42, 0.08)", color: "#0f172a", boxShadow: "0 8px 24px -4px rgba(15,23,42,0.08)" }}
                  />
                  <ReferenceLine
                    x={at.end}
                    stroke="#94a3b8"
                    strokeDasharray="4 4"
                  />
                  {keys.map((k, i) => (
                    <Line
                      key={k}
                      dataKey={k}
                      name={names[k]}
                      stroke={i ? "#7c3aed" : "#2563eb"}
                      strokeWidth={3}
                      strokeDasharray={i ? "7 4" : undefined}
                      dot={false}
                      isAnimationActive={false}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
            <label className={s.range}>
              {t("Training interval · frames", "训练区间 · 帧")}
              <strong>{interval}</strong>
              <input
                type="range"
                min="0"
                max={data.length - 1}
                value={index}
                aria-valuetext={interval}
                onChange={(e) => setIndex(Number(e.target.value))}
              />
            </label>
          </section>
          <aside>
            <section className={s.score} aria-live="polite">
              <h3>
                {t("Mean score", "平均得分")} <span>{interval}</span>
              </h3>
              {keys.map((k) => {
                const { mean, n } = summarize(task[k], index);
                return (
                  <div key={k}>
                    <span>
                      {names[k]}
                      <small>
                        {n}/5 {t("seeds", "个种子")}
                      </small>
                    </span>
                    <b>{format(mean)}</b>
                  </div>
                );
              })}
              {keys.some((k) => summarize(task[k], index).n < 5) && (
                <p>
                  {t(
                    "Incomplete coverage. Missing runs are excluded, not zeroed.",
                    "本区间记录不全。缺失项不计入均值，不补零。",
                  )}
                </p>
              )}
            </section>
            <section className={s.picks}>
              <h3>{t("Three patterns to inspect", "三个值得看的现象")}</h3>
              {picks.map(([key, note]) => (
                <a
                  key={key}
                  aria-current={key === task.task ? "true" : undefined}
                  href={"#" + key}
                  onClick={() => setIndex(data.length - 1)}
                >
                  <span>
                    {label(key)}
                    <small>{note}</small>
                  </span>
                  <MoveRight size={18} />
                </a>
              ))}
            </section>
          </aside>
        </div>
        <details>
          <summary>
            {t(
              "Inspect the 20 intervals and seed counts",
              "核对 20 个区间的得分与样本量",
            )}
          </summary>
          <table>
            <thead>
              <tr>
                <th>{t("Frames", "帧")}</th>
                {keys.map((k) => (
                  <th key={k}>{names[k]} (n)</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((row, i) => (
                <tr key={row.end}>
                  <td>
                    {row.end - 20}–{row.end}k
                  </td>
                  {keys.map((k) => (
                    <td key={k}>
                      {format(row[k])} ({summarize(task[k], i).n})
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </details>
        <footer>
          <h2>{t("How to read the evidence", "如何解读这些数据")}</h2>
          <p>
            {t(
              "260 published runs, not a new training run. The upstream bin_runs function groups raw scores into 20,000-frame intervals. We average within each seed, then give available seeds equal weight. Scores are game-specific. This comparison does not isolate the effect of imagination.",
              "这里重新汇总了 260 条公开运行记录，没有重新训练模型。沿用上游 bin_runs，每 2 万帧为一区间，先对单个种子求均值，再对有记录的种子等权平均。不同游戏的分数不能直接比较，算法差异也不能单独归因于想象训练。",
            )}
          </p>
          <div>
            <a href={`${source}/scores`}>
              DreamerV3 · {scores.revision.slice(0, 7)}{" "}
              <ArrowUpRight size={14} />
            </a>
            <a href="https://arxiv.org/abs/2301.04104">
              Hafner et al. <ArrowUpRight size={14} />
            </a>
            <a href="/experiments/dreamer/atari.json" download>
              <Download size={14} />
              {t("Binned data", "分箱数据")}
            </a>
            <a href="https://github.com/wangguode/terra-world-travel/blob/main/scripts/dreamer.py">
              {t("Reproduce", "复算脚本")} ↗
            </a>
            <a href="/experiments/dreamer/LICENSE.txt">MIT</a>
            <Link href="/research/rollouts">
              {t("Spatial memory experiments", "空间记忆实验")} →
            </Link>
          </div>
        </footer>
        <ArchiveReturn current="dreamer" />
        <SiteFooter />
      </div>
    </main>
    </>
  );
}
