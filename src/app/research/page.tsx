"use client";

import { Suspense } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ArchiveBanner, ArchiveReturn } from "@/components/archive-chrome";
import { useLanguage } from "@/lib/language-context";
import { ReadingIndex } from "./reading-index";
import s from "./archive.module.css";

function ArchiveIndex() {
  const { lang } = useLanguage();
  const t = (en: string, zh: string) => (lang === "en" ? en : zh);

  const studies = [
    {
      href: "/research/dreamer",
      label: t("Published benchmark", "公开基准"),
      title: "DreamerV3 vs PPO",
      question: t(
        "Does learning from imagined experience help an agent score higher than PPO?",
        "从想象经验中学习，是否比 PPO 得分更高？",
      ),
      scope: t(
        "Uses the authors’ published Atari 100k runs across 26 games. Alien’s last interval is 1,007.7 vs 275.4. These are not new training runs.",
        "复用作者公布的 26 款游戏 Atari 100k 记录。Alien 最后一档是 1,007.7 对 275.4。不是新训练。",
      ),
    },
    {
      href: "/research/rollouts",
      label: t("Spatial memory · 085–087", "空间记忆 · 085–087"),
      title: t("When routes change", "当记忆里的路变了"),
      question: t(
        "When a remembered route changes, should a model trust yesterday’s map or later observations?",
        "记忆中的路线改变后，模型该相信旧地图，还是后来的观测？",
      ),
      scope: t(
        "Synthetic worlds only. In 085, recent-first voting got 1,592 of 2,048 paths entirely right, versus 1,070 for pooled voting. 086 varies the observation budget; 087 varies sampling time.",
        "仅合成环境。085 中近期优先完整猜对 2,048 条路径中的 1,592 条，合并投票为 1,070 条。086 改变观测预算，087 改变采样时机。",
      ),
    },
    {
      href: "/research/observation",
      label: t("Observation · 088", "主动观测 · 088"),
      title: t("One last look before departure", "出发前，还要再看一眼吗？"),
      question: t(
        "If only one observation remains, should it follow the original schedule or check a disputed turn?",
        "只剩最后一次观测时，该按原计划采样，还是复查争议路口？",
      ),
      scope: t(
        "Exploratory reuse of the same 64 synthetic worlds as 087. Equal-mix full-path hit rate: 71.29% targeted, 66.60% random, 64.82% fixed. Not held-out navigation.",
        "探索性复用 087 的 64 个合成环境。等权混合整条路径命中率：定向 71.29%、随机 66.60%、固定 64.82%。不是独立导航基准。",
      ),
    },
    {
      href: "/earth",
      label: t("3D Earth flight", "三维地球飞行"),
      title: t("Fly over recorded terrain", "飞越真实地形"),
      question: t(
        "What does a spatial viewer show when it renders satellite imagery and elevation, without generating video?",
        "在不生成视频的前提下，空间浏览器如何呈现卫星影像和高程？",
      ),
      scope: t(
        "MapLibre renders Esri World Imagery, Mapterhorn DEM, and OpenStreetMap data. The camera moves over historical imagery; no future frames are predicted.",
        "MapLibre 渲染 Esri 卫星影像、Mapterhorn 高程和 OpenStreetMap 数据。移动的是历史影像上的相机视角，并没有预测未来。",
      ),
    },
  ];

  return (
    <>
      <SiteHeader />
      <ArchiveBanner />
      <main className={s.page} lang={lang}>
        <div className={s.wrap}>
          <p className={s.kicker}>{t("Archive", "归档")}</p>
          <h1>{t("Earlier World Models research", "早期世界模型研究")}</h1>
          <p className={s.lead}>
            {t(
              "TERRA’s current verifiable experiment is 089 gripper motion prediction. The studies below belong to the same World Models and Spatial Intelligence line. Each card states the research question and the published scope boundary.",
              "TERRA 当前可核验实验是 089 夹爪运动预测。下列研究属于同一条世界模型与空间智能路线。每张卡片写明研究问题和已发布的范围边界。",
            )}
          </p>
          <div className={s.grid}>
            {studies.map((study) => (
              <Link className={s.card} href={study.href} key={study.href}>
                <span>{study.label}</span>
                <strong>{study.title}</strong>
                <p>{study.question}</p>
                <p>{study.scope}</p>
              </Link>
            ))}
          </div>
          <ReadingIndex />
          <ArchiveReturn current="index" />
          <SiteFooter />
        </div>
      </main>
    </>
  );
}

export default function ResearchPage() {
  return (
    <Suspense fallback={<div className="terra-page"><p className="terra-wrap">{/* static export */}Loading archive…</p></div>}>
      <ArchiveIndex />
    </Suspense>
  );
}
