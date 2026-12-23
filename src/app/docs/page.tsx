"use client";

import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { CiteBlock } from "@/components/cite-block";
import { useLanguage } from "@/lib/language-context";
import s from "./reproducibility/repro.module.css";

export default function DocsPage() {
  const { lang } = useLanguage();
  const t = (en: string, zh: string) => (lang === "en" ? en : zh);

  return (
    <>
      <SiteHeader />
      <main className={s.page} lang={lang}>
        <div className={s.wrap}>
          <p className={s.kicker}>{t("Docs", "文档")} / TERRA</p>
          <h1>{t("Documentation & reproducibility", "文档与可复现说明")}</h1>
          <p className={s.lead}>
            {t(
              "TERRA is a World Models and Spatial Intelligence research showcase. The current verifiable experiment is 089 gripper motion prediction: recorded SO-101 replay, two fixed rules and a tracking rate fitted on separate clips. This site does not run a VLA, generate video, or ship a model SDK.",
              "TERRA 是世界模型与空间智能研究展示。当前可核验实验是 089 夹爪运动预测：真机 SO-101 回放、两种固定规则，以及在其他片段上拟合的跟随系数。本站不运行 VLA、不生成视频，也不提供模型 SDK。",
            )}
          </p>

          <section>
            <h2>{t("What you can verify", "可以核对的内容")}</h2>
            <ul>
              <li>
                <Link href="/">{t("089 evaluation replay", "089 评测回放")}</Link>
                {" · "}
                <Link href="/#compare">{t("comparison explorer", "对比浏览器")}</Link>
                {" · "}
                <Link href="/#transfer">{t("held-out recordings", "跨场景验证")}</Link>
                {" · "}
                <Link href="/#method">{t("method", "方法")}</Link>
              </li>
              <li>
                <Link href="/docs/reproducibility">{t("Reproducibility notes and failure modes", "可复现说明与失败模式")}</Link>
              </li>
              <li>
                <Link href="/research">{t("Archive of earlier world-model experiments", "早期世界模型实验归档")}</Link>
              </li>
            </ul>
          </section>

          <section id="reproducibility">
            <h2>{t("How to rerun the offline checks", "如何复跑离线核对")}</h2>
            <p>{t("From the repository root, after npm ci. These commands recompute published files; they do not download model weights.", "在仓库根目录执行 npm ci 后运行。这些命令复算已发布文件，不下载模型权重。")}</p>
            <pre>{`node --test scripts/verify-089.mjs
python3 scripts/verify-dreamer-data.py
node public/experiments/audit-085.mjs
node --test scripts/verify-rollouts-087.mjs
node public/experiments/run-087.mjs | cmp - public/experiments/087.json
node --test scripts/verify-rollouts-088.mjs
node public/experiments/run-088.mjs | cmp - public/experiments/088.json`}</pre>
            <p>{t("Browser checks need Chrome and a running app:", "浏览器核对需要 Chrome 和已启动的应用：")}</p>
            <pre>{`npm run dev
WORLD_URL=http://localhost:3000 node scripts/verify-tabletop.mjs
WORLD_URL=http://localhost:3000 node scripts/verify-transfer.mjs
WORLD_URL=http://localhost:3000 node scripts/verify-flight-start.mjs
WORLD_URL=http://localhost:3000 node scripts/verify-atlas.mjs
WORLD_URL=http://localhost:3000 node scripts/verify-world.mjs
WORLD_URL=http://localhost:3000 node scripts/verify-dreamer.mjs
WORLD_URL=http://localhost:3000 node scripts/verify-rollouts.mjs
WORLD_URL=http://localhost:3000 node scripts/verify-observation.mjs`}</pre>
          </section>

          <section>
            <h2>{t("Data and license boundaries", "数据与许可边界")}</h2>
            <ul>
              <li>{t("089 uses PBench-Real revision 67f2def, episode 0 of desk01, tic_tac_toe, microwave and toaster. Trajectories remain Apache-2.0. TERRA code is MIT.", "089 使用 PBench-Real 修订 67f2def，四个场景各取第 0 条。轨迹仍为 Apache-2.0。TERRA 代码为 MIT。")}</li>
              <li>{t("Dreamer plots reuse the authors’ published Atari 100k runs at revision e01491f. They are not new training runs.", "Dreamer 图复用作者在修订 e01491f 公布的 Atari 100k 记录，不是新训练。")}</li>
              <li>{t("085–088 are synthetic spatial-memory experiments. They are not real navigation tests.", "085–088 是合成空间记忆实验，不是实地导航测试。")}</li>
              <li>{t("The homepage uses NASA Blue Marble and dated ISS photographs. Flights use separate Esri imagery and Mapterhorn elevation data, not live footage or predictions.", "首页使用 NASA 地球合成影像和空间站照片。飞行页使用独立的 Esri 影像与 Mapterhorn 高程，不是实时录像或模型预测。")}</li>
            </ul>
          </section>

          <section>
            <h2>{t("Failure modes already visible in the outputs", "输出中已经能看到的失败模式")}</h2>
            <div className={s.cards}>
              <article>
                <h3>{t("089 · ranking reverses with horizon", "089 · 排名随步长反转")}</h3>
                <p>{t("On desk01, 15-frame mean error is 12.12 mm tracking vs 36.16 mm hold. At 1 frame the same clip is 4.26 mm vs 2.57 mm. All four clips reverse.", "积木分拣在 15 帧时，动作跟随 12.12 mm、位置保持 36.16 mm。改为 1 帧则是 4.26 mm 对 2.57 mm。四段样本都出现排名反转。")}</p>
              </article>
              <article>
                <h3>{t("089 · overlapping windows are not trials", "089 · 重叠窗口不是独立试验")}</h3>
                <p>{t("The scorer averages N−h stride-1 windows. It measures open-loop gripper XYZ error, not object placement, task success, or a learned policy.", "计分对 N−h 个步幅为 1 的窗口取均值。它衡量的是开环夹爪 XYZ 误差，不是物体摆放、任务成功或已学习策略。")}</p>
              </article>
              <article>
                <h3>{t("Dreamer · missing runs and ranking changes", "Dreamer · 缺失记录与排名变化")}</h3>
                <p>{t("Alien’s last interval is 1,007.7 vs 275.4. Freeway ends at 0.0 vs 2.2, so PPO leads. 29 of 5,200 seed-intervals are missing and stay excluded.", "Alien 最后一档是 1,007.7 对 275.4。Freeway 结束时是 0.0 对 2.2，PPO 领先。5,200 个种子区间中有 29 个缺失，不补零。")}</p>
              </article>
              <article>
                <h3>{t("088 · a useful check can miss this trip", "088 · 查到了也可能帮不上这趟")}</h3>
                <p>{t("Equal-mix full-path hit rate is 71.29% targeted, 66.60% random and 64.82% fixed. In the paired replay, the check finds a change on a road this trip never takes.", "等权混合下整条路径命中率为定向 71.29%、随机 66.60%、固定 64.82%。成对回放里，复查发现的是这趟行程不会经过的路。")}</p>
              </article>
            </div>
          </section>

          <p className={s.links}>
            <Link href="/docs/reproducibility">{t("Open the full reproducibility notes", "打开完整可复现说明")}</Link>
            <Link href="/#compare">{t("Open the comparison explorer", "打开对比浏览器")}</Link>
            <Link href="/">{t("Open the evaluation replay", "打开评测回放")}</Link>
          </p>

          <CiteBlock />
          <SiteFooter />
        </div>
      </main>
    </>
  );
}
