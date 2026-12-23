"use client";

import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { CiteBlock } from "@/components/cite-block";
import { useLanguage } from "@/lib/language-context";
import s from "./repro.module.css";

export default function ReproducibilityPage() {
  const { lang } = useLanguage();
  const t = (en: string, zh: string) => (lang === "en" ? en : zh);

  return (
    <>
      <SiteHeader />
      <main className={s.page} lang={lang}>
        <div className={s.wrap}>
          <p className={s.kicker}>{t("Docs", "文档")} / {t("Reproducibility", "可复现性")}</p>
          <h1>{t("Reproducibility & Failure Modes", "可复现性与失败模式")}</h1>
          <p className={s.lead}>
            {t(
              "Every number on this page is taken from files already in the repository. TERRA does not run a VLA, generate video, or claim closed-loop robot success.",
              "本页数字均来自仓库内已有文件。TERRA 不运行 VLA、不生成视频，也不声称闭环操作成功。",
            )}
          </p>

          <section>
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
WORLD_URL=http://localhost:3000 node scripts/verify-dreamer.mjs
WORLD_URL=http://localhost:3000 node scripts/verify-rollouts.mjs
WORLD_URL=http://localhost:3000 node scripts/verify-observation.mjs`}</pre>
            <p>
              {t("Optional 089 source audit:", "可选的 089 源数据审计：")}{" "}
              <code>uv run --with duckdb python scripts/prepare-089.py --check</code>
              {t(". Dreamer rebuild:", "。Dreamer 重建：")}{" "}
              <code>uv run --with pandas python scripts/dreamer.py</code>
            </p>
          </section>

          <section>
            <h2>{t("Fixed samples, seeds, and datasets", "固定样本、种子与数据集")}</h2>
            <ul>
              <li>{t("089 uses PBench-Real revision 67f2def, episode 0 of desk01, tic_tac_toe, microwave and toaster. 1,707 frames at 30 Hz. Scoring is deterministic: gain 0.35, horizons 1/6/15/30, overlapping windows with stride 1.", "089 使用 PBench-Real 修订 67f2def，四个场景各取第 0 条。共 1,707 帧、30 Hz。计分是确定的：增益 0.35，步长 1/6/15/30，窗口步幅为 1。")}</li>
              <li>{t("Held-out test: exclude one complete recording. On the other three, regress the next XYZ displacement on the current target minus observed XYZ, with no intercept and one shared coefficient clipped to [0, 1]. Reuse it for every horizon. Repeat for each recording. The fitted rate beats both baselines at 1 and 6 frames, but loses to fixed tracking at 15 and 30 on these clips.", "跨场景测试每次留出一整段，其余三段以目标减实测位置为输入，下一帧位移为输出，合并 XYZ 三轴做无截距最小二乘，系数限制在 [0, 1]。所有步长共用该系数，轮换测试四次。这四段中，拟合方法在 1、6 帧时优于两条基线，在 15、30 帧时落后于固定跟随。")}</li>
              <li>{t("Dreamer plots reuse the authors’ published Atari 100k runs at revision e01491f. Missing intervals stay null. They are not new training runs.", "Dreamer 图复用作者在修订 e01491f 公布的 Atari 100k 记录。缺失区间保持为空，不是新训练。")}</li>
              <li>{t("085 uses seeds 8500–8563. The public audit checks aggregate counts; the original generator is not in this package.", "085 使用种子 8500–8563。公开审计核对汇总计数，原始生成器不在本包中。")}</li>
              <li>{t("087 and 088 use seeds 8700–8763. 087 bootstrap: 2,000 draws, seed 870087. 088 bootstrap: 10,000 draws, seed 153971.", "087 与 088 使用种子 8700–8763。087 自助法 2,000 次、种子 870087。088 自助法 10,000 次、种子 153971。")}</li>
            </ul>
          </section>

          <section>
            <h2>{t("Failure modes already visible in the outputs", "输出中已经能看到的失败模式")}</h2>
            <div className={s.cards}>
              <article>
                <h3>{t("089 · ranking reverses with horizon", "089 · 排名随步长反转")}</h3>
                <p>{t("On desk01, 15-frame mean error is 12.12 mm tracking vs 36.16 mm hold. At 1 frame the same clip is 4.26 mm vs 2.57 mm. All four clips reverse. At 15 frames, hold is still closer in 132 of 550 desk01 windows.", "积木分拣在 15 帧时，动作跟随 12.12 mm、位置保持 36.16 mm。改为 1 帧则是 4.26 mm 对 2.57 mm。四段样本都出现排名反转。15 帧时，550 个窗口中仍有 132 个是位置保持更近。")}</p>
              </article>
              <article>
                <h3>{t("089 · worst windows stay large", "089 · 最差窗口误差仍然很大")}</h3>
                <p>{t("The worst 15-frame tracking error is 32.39 mm on desk01 (frames 257→272), 36.32 mm on tic_tac_toe, 21.30 mm on microwave and 33.23 mm on toaster. Mean error hides those spikes.", "15 帧最大跟随误差：积木分拣 32.39 mm（257→272 帧），方块摆放 36.32 mm，打开炉门 21.30 mm，按下按钮 33.23 mm。均值会掩盖这些尖峰。")}</p>
              </article>
              <article>
                <h3>{t("089 · overlapping windows are not trials", "089 · 重叠窗口不是独立试验")}</h3>
                <p>{t("The scorer averages N−h stride-1 windows. It measures open-loop gripper XYZ error, not object placement, task success, or a learned policy.", "计分对 N−h 个步幅为 1 的窗口取均值。它衡量的是开环夹爪 XYZ 误差，不是物体摆放、任务成功或已学习策略。")}</p>
              </article>
              <article>
                <h3>{t("Dreamer · missing runs and ranking changes", "Dreamer · 缺失记录与排名变化")}</h3>
                <p>{t("Alien’s last interval is 1,007.7 vs 275.4. Freeway ends at 0.0 vs 2.2, so PPO leads. 29 of 5,200 seed-intervals are missing and stay excluded. Up n Down’s last Dreamer mean uses 2 of 5 seeds.", "Alien 最后一档是 1,007.7 对 275.4。Freeway 结束时是 0.0 对 2.2，PPO 领先。5,200 个种子区间中有 29 个缺失，不补零。Up n Down 最后一档 Dreamer 均值只用了 5 个种子中的 2 个。")}</p>
              </article>
              <article>
                <h3>{t("087 · late sampling is not always better", "087 · 晚采样并不总是更好")}</h3>
                <p>{t("With a persistent midway detour, late sampling beat spaced sampling by 9.13 percentage points. When the detour reverted, late sampling lost by 5.42 points.", "中途改道持续时，晚采样比隔步采样高 9.13 个百分点。改道恢复后，晚采样低 5.42 个百分点。")}</p>
              </article>
              <article>
                <h3>{t("088 · a useful check can miss this trip", "088 · 查到了也可能帮不上这趟")}</h3>
                <p>{t("Equal-mix full-path hit rate is 71.29% targeted, 66.60% random and 64.82% fixed. Targeted vs fixed is +6.47 points (95% interval 4.74–8.13). With no detour it is −0.34 points (−1.76 to 0.98). In the paired replay, the check finds a change on a road this trip never takes.", "等权混合下整条路径命中率为定向 71.29%、随机 66.60%、固定 64.82%。定向相对固定为 +6.47 个百分点（95% 区间 4.74–8.13）。从未改道时为 −0.34 个百分点（−1.76 至 0.98）。成对回放里，复查发现的是这趟行程不会经过的路。")}</p>
              </article>
            </div>
          </section>

          <p className={s.links}>
            <Link href="/docs">{t("Documentation hub", "文档首页")}</Link>
            <Link href="/#compare">{t("Open the comparison explorer", "打开对比浏览器")}</Link>
            <Link href="/">{t("Open the evaluation replay", "打开评测回放")}</Link>
            <a href="https://github.com/wangguode/terra-world-travel">{t("Source", "源码")}</a>
          </p>

          <CiteBlock />
          <SiteFooter />
        </div>
      </main>
    </>
  );
}
