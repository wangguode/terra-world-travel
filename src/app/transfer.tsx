"use client";

import { useState } from "react";
import Image from "next/image";
import { ArrowDownToLine, CirclePlay } from "lucide-react";
import { useLanguage } from "@/lib/language-context";
import data from "../../public/experiments/089/trajectories.json";
import { crossValidate, gain, horizons, transferCSV } from "../../public/experiments/089/score.mjs";
import { folder, scenes, type OpenReplay } from "./experiment";
import s from "./transfer.module.css";

const results = crossValidate(data.episodes);
const csv = `data:text/csv;charset=utf-8,${encodeURIComponent(transferCSV(results))}`;
const methods = ["fitted", "fixed", "hold"] as const;

export function Transfer({ onOpenReplay }: { onOpenReplay: OpenReplay }) {
  const { lang } = useLanguage();
  const t = (en: string, zh: string) => lang === "en" ? en : zh;
  const [h, setH] = useState(6);
  const rows = results.filter(r => r.h === h);
  const max = Math.max(...rows.flatMap(r => methods.map(key => r[key])));
  const winner = methods.find(key => rows.every(r => r[key] === Math.min(...methods.map(k => r[k]))));
  const labels = { fitted: t("Fitted tracking", "拟合跟随"), fixed: t("Fixed tracking", "固定跟随"), hold: t("Hold", "保持不动") };
  const duration = (frames: number) => `${Math.round(frames * 1000 / data.fps)} ms`;

  return <section id="transfer" className={s.section} aria-labelledby="transfer-title">
    <div className={s.kicker}>089 &nbsp; / &nbsp; {t("Held-out recordings", "跨场景验证")}</div>
    <h2 id="transfer-title">{t("Does a better fit last a full second?", "短期预测更准，一秒后呢？")}</h2>
    <p>{t("Fit one tracking rate on three recordings. Test it on the fourth, then rotate the test clip. Each prediction uses recorded commands, not video.",
      "每次用三段轨迹拟合跟随系数，在第四段上测试。预测只用起点位置和已记录的指令。")}</p>
    <div className={s.controls}>
      <div role="group" aria-label={t("Prediction time", "预测时长")}>
        {horizons.map(n => <button key={n} aria-pressed={h === n} onClick={() => setH(n)}>{duration(n)}</button>)}
      </div>
      <a download="terra-089-transfer.csv" href={csv}><ArrowDownToLine size={16}/>{t("All horizons", "全部步长")} · CSV</a>
    </div>
    <div className={s.frame}>
      <table>
        <caption aria-live="polite">{winner ? t(
          `${labels[winner]} has the lowest mean error in all ${rows.length} clips at ${duration(h)}.`,
          `预测 ${duration(h)} 后的位置，${labels[winner]}在全部 ${rows.length} 段录像中平均误差最低。`,
        ) : t("The best method varies by recording.", "不同片段的最佳方法不同。")}</caption>
        <thead><tr>
          <th scope="col">{t("Test clip", "测试片段")}</th><th scope="col">{t("Fitted rate", "拟合系数")}</th>
          <th scope="col">{t("Fitted", "拟合跟随")}</th><th scope="col">{t("Fixed", "固定跟随")} · {gain}</th>
          <th scope="col">{t("Hold", "保持不动")}</th><th scope="col">{t("Worst fit", "拟合误差最大帧")}</th>
        </tr></thead>
        <tbody>{rows.map(row => {
          const scene = scenes.find(item => item.id === row.id)!;
          const name = scene.label[lang === "en" ? 0 : 1];
          const best = Math.min(...methods.map(key => row[key]));
          return <tr key={row.id}>
            <th scope="row"><div className={s.clip}>
              <Image src={`${folder}/${row.id}.jpg`} width={56} height={42} alt=""/>
              <div>{name}<small>{row.count} {t("windows", "个窗口")}</small></div>
            </div></th>
            <td>{row.coefficient.toFixed(4)}</td>
            {methods.map(key => <td key={key} data-method={key}>
              <div className={s.value} data-best={row[key] === best}>
                <span aria-hidden="true"><i style={{width: `${row[key] / max * 100}%`}} /></span>{row[key].toFixed(2)}
              </div>
            </td>)}
            <td><a href="#evaluation" aria-label={`${name} · ${t("Replay frame", "回放帧")} ${row.worstEnd}`}
              onClick={() => onOpenReplay(scene.id, h, row.worstEnd)}><CirclePlay size={17}/> {row.worstEnd}</a></td>
          </tr>;
        })}</tbody>
      </table>
    </div>
    <div className={s.note}>{t("Mean 3D endpoint error in mm. Bold marks the lowest error per clip. Replay opens the recorded frame in the fixed-baseline viewer.",
      "三维终点平均误差（毫米），每行最低值加粗。点击帧号，在原始基线回放中查看对应的真机画面。")}</div>
  </section>;
}
