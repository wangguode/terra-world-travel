import { Download } from "lucide-react";
import experiment from "../../../../public/experiments/087.json";
import s from "./report.module.css";

const { conditions, worlds, tests, budget, bootstrap } = experiment;
const { halfway, temporary, finalPath } = conditions;
const signed = (n: number) => (n > 0 ? "+" : "") + n.toFixed(2);
const schedules = ["early", "spaced", "late"] as const;
const position = (pp: number) => `${50 + (pp / 15) * 50}%`;

type Translate = (en: string, zh: string) => string;

export default function Timing({ t }: { t: Translate }) {
  const labels = { early: t("Early", "前半"), spaced: t("Spaced", "隔步"), late: t("Late", "后半") };
  const rows = [
    ["stable", t("Stable", "未改道")],
    ["before", t("At start", "采样前")],
    ["halfway", t("After step 64", "第 64 步后")],
    ["finalPath", t("After step 112", "第 112 步后")],
    ["unseen", t("After step 128", "第 128 步后")],
    ["temporary", t("Reverted", "临时改道")],
  ] as const;
  const gain = halfway.late_vs_spaced.delta_pp;
  const loss = temporary.late_vs_spaced.delta_pp;
  const recovered = finalPath.models.late.target_edges_correct;
  const paths = (worlds * tests).toLocaleString("en-US");
  return (
    <section id="timing" className={s.sampling} aria-labelledby="timing-title">
      <div className={s.kicker}>{t("Experiment 087  /  Timing", "实验 087  /  采样时机")}</div>
      <h2 id="timing-title">{t("When should we sample?", "何时采样？")}</h2>
      <p>{t(
        `We fixed ${budget} of 128 steps in advance. Late sampling beat spaced sampling when a midway detour lasted (${signed(gain)} pp), but lost when it reversed before testing (${signed(loss)} pp).`,
        `从 128 步中预先选定 ${budget} 步。中途改道并延续到测试时，后半段集中采样比隔步采样高 ${gain.toFixed(2)} 个百分点。若测试前恢复原路，反而低 ${Math.abs(loss).toFixed(2)} 个百分点。`,
      )}</p>
      <div className={`${s.panel} ${s.timingPanel}`}>
        <table className={`${s.results} ${s.timing}`}>
          <caption>{t(`16-step exact match (%) · n = ${paths}`, `16 步全对率（%）· 每组 ${paths} 条`)}</caption>
          <thead>
            <tr>
              <th scope="col">{t("Detour", "改道时点")}</th>
              {schedules.map(key => (
                <th scope="col" key={key}>
                  <span className={s[key]} aria-hidden="true" />{labels[key]}
                </th>
              ))}
              <th scope="col" className={s.interval} aria-hidden="true">
                <div className={s.scale}><span>−15</span><span>0</span><span>+15</span></div>
              </th>
              <th scope="col">
                {t("Late − spaced", "后半 − 隔步")}
                <small>{t("pp · 95% CI", "百分点 · 95% 区间")}</small>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([id, label]) => {
              const { models, late_vs_spaced: { delta_pp, bootstrap95_pp: [lo, hi] } } = conditions[id];
              return (
                <tr key={id} className={delta_pp < 0 ? s.negative : undefined}>
                  <th scope="row">{label}</th>
                  {schedules.map(key => <td key={key}>{models[key].exact_pct.toFixed(2)}</td>)}
                  <td className={s.interval} aria-hidden="true">
                    <div>
                      <span style={{ left: position(lo), width: `${((hi - lo) / 30) * 100}%` }} />
                      <i style={{ left: position(delta_pp) }} />
                    </div>
                  </td>
                  <td><strong>{signed(delta_pp)}</strong><small>[{lo.toFixed(2)}, {hi.toFixed(2)}]</small></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className={s.boundary}>{t(
          `With 16 steps left, late sampling recovered ${recovered} of ${2 * worlds} changed routes. The ${finalPath.models.late.exact_pct.toFixed(2)}% of paths it got right avoided both detours.`,
          `改道后只剩 16 步时，后半段采样对改道路线的识别率为 ${recovered}/${2 * worlds}。仍有 ${finalPath.models.late.exact_pct.toFixed(2)}% 的路径预测全对，因为它们没经过改道路段。`,
        )}</p>
      </div>
      <details className={s.protocol}>
        <summary>{t("Sampling rules & reproduction", "采样规则与复算方法")}</summary>
        <p>{t(
          "Before generating the maps, we fixed three schedules: steps 1–64, even steps, or 65–128. None sees the change time, skipped labels or test paths. A detour swaps two hidden destinations. The temporary swap lasts from step 65 through 128.",
          "生成环境前就定好采样表：第 1–64 步、所有偶数步，或第 65–128 步。采样时不知道何时改道，也看不到跳过的标签和测试路径。改道时交换两条隐藏路线的终点，临时改道只持续第 65–128 步。",
        )}</p>
        <p>{t(
          `A new generator (seeds 8700–8763) follows 085’s design, not its original maps. All schedules share 256 historical observations, the same walks, 10% label noise, recent-first voting and open-loop tests. Differences use unrounded counts. Pointwise 95% intervals use ${bootstrap.draws.toLocaleString("en-US")} paired bootstrap draws of ${worlds} worlds.`,
          `新生成器（种子 8700–8763）沿用 085 的设计，不复用原地图。三组共用 256 条历史观测、探索路径、10% 标签噪声、近期优先投票和开环测试。按原始计数求差，以 ${worlds} 个环境为单位配对重采样 ${bootstrap.draws.toLocaleString("en-US")} 次，逐行估计 95% 置信区间。`,
        )}</p>
        <p>{t("Recompute offline with Node.js 20+:", "用 Node.js 20+ 离线复算：")} <code>node run-087.mjs &gt; rerun.json</code></p>
      </details>
      <div className={s.files}>
        <a download href="../experiments/087.json"><Download size={16} />{t("087 results by world (JSON)", "087 逐环境结果（JSON）")}</a>
        <a download href="../experiments/run-087.mjs"><Download size={16} />{t("087 script (Node.js)", "087 复算脚本（Node.js）")}</a>
      </div>
    </section>
  );
}
