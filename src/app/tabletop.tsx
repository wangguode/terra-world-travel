"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownToLine, ArrowUpRight, ArrowDown, ChevronLeft, ChevronRight,
  Database, Info, Maximize, Pause, Play,
  ScanLine, Target,
} from "lucide-react";
import { useLanguage } from "@/lib/language-context";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { CiteBlock } from "@/components/cite-block";
import Image from "next/image";
import { scenes, folder, type Scene, type OpenReplay } from "./experiment";
import { EarthAtlas } from "./earth-atlas";
import { WorldGuide } from "./world-guide";
import { ComparisonExplorer } from "./comparison-explorer";
import data from "../../public/experiments/089/trajectories.json";
import { evaluate, gain, horizons, toCSV } from "../../public/experiments/089/score.mjs";
import s from "./tabletop.module.css";

type Result = ReturnType<typeof evaluate>;
const { fps, episodes } = data;
const source = `${data.source}/tree/${data.revision}`;
const email = "hello@statementflow.win";
const frameCount = Object.values(episodes).reduce((sum, rows) => sum + rows.length, 0);

function download(result: Result, scene: string, h: number) {
  const url = URL.createObjectURL(new Blob([toCSV(result, scene)], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `terra-089-${scene}-ep0-h${h}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function ErrorPlot({ result, index, seek }: { result: Result; index: number; seek: (frame: number) => void }) {
  const { lang } = useLanguage();
  const { windows } = result;
  const last = windows.length - 1;
  const { max, tracking, hold } = useMemo(() => {
    const peak = Math.max(...windows.map(w => Math.max(w.error, w.holdError)));
    const tick = peak < 20 ? 4 : 20;
    const max = Math.ceil(peak / tick) * tick;
    const line = (key: "error" | "holdError") => windows.map((w, i) =>
      `${(i * 500 / last).toFixed(2)},${(140 - w[key] * 140 / max).toFixed(2)}`).join(" ");
    return { max, tracking: line("error"), hold: line("holdError") };
  }, [windows, last]);
  const w = windows[index];
  return (
    <div className={s.plot}>
      {[0, 1, 2, 3, 4].map(i => (
        <div className={s.gridLine} style={{ bottom: 0, top: `${i * 25}%` }} key={i}>
          <span>{max * (4 - i) / 4}</span>
          <small style={{ left: `${i * 25}%` }}>{((windows[0].end + i * last / 4) / fps).toFixed(i === 0 ? 2 : 1)}s</small>
        </div>
      ))}
      <svg aria-hidden="true" viewBox="0 0 500 140" preserveAspectRatio="none">
        <defs><linearGradient id="trace" x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".24"/><stop offset="1" stopColor="currentColor" stopOpacity=".01"/>
        </linearGradient></defs>
        <polygon points={`0,140 ${tracking} 500,140`} fill="url(#trace)" />
        <polyline points={hold} fill="none" stroke="var(--violet)" vectorEffect="non-scaling-stroke" strokeWidth="1.7" />
        <polyline points={tracking} fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke" strokeWidth="2" />
      </svg>
      <div className={s.cursor} style={{ left: `${100 * index / last}%` }}>
        <i style={{ bottom: `${w.holdError * 100 / max}%`, color: "var(--violet)" }}/>
        <i style={{ bottom: `${w.error * 100 / max}%` }}/>
      </div>
      <input type="range" min={windows[0].end} max={windows[last].end} value={w.end}
        aria-label={lang === "en" ? "Error chart · end frame" : "误差图 · 终点帧"}
        onChange={e => seek(e.target.valueAsNumber)} />
    </div>
  );
}

function Workbench({ scene, initialFrame, h, setH }: { scene: Scene; initialFrame: number; h: number; setH: (h: number) => void }) {
  const { lang } = useLanguage();
  const t = (en: string, zh: string) => lang === "en" ? en : zh;
  const frames = episodes[scene.id];
  const last = frames.length - 1;
  const result = useMemo(() => evaluate(frames, h), [frames, h]);
  const { windows, mean, holdMean, worst } = result;
  const closer = useMemo(() => [
    windows.filter(w => w.error < w.holdError),
    windows.filter(w => w.holdError < w.error),
  ], [windows]);
  const [end, setEnd] = useState<number>(initialFrame);
  const [playing, setPlaying] = useState(false);
  const [ready, setReady] = useState(false);
  const requested = useRef<number>(initialFrame);
  const [failed, setFailed] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const w = windows[end - h];
  const positions = [
    [t("Last target", "末条指令"), frames[end - 1].slice(3)],
    [t("Tracking", "动作跟随"), w.prediction],
    [t("Hold (start)", "位置保持（起点）"), w.hold],
    [t("Observed", "实际记录"), w.actual],
  ] as const;

  useEffect(() => {
    const player = video.current!;
    // The static host may ignore Range. These short, curated clips (<3 MB)
    // must be fully seekable so the first displayed frame matches the chart.
    const controller = new AbortController();
    let objectURL: string | undefined;
    async function loadClip() {
      try {
        const response = await fetch(`${folder}/${scene.id}.mp4`, { signal: controller.signal });
        if (!response.ok) throw new Error("Clip unavailable");
        const clip = await response.blob();
        if (controller.signal.aborted) return;
        objectURL = URL.createObjectURL(clip);
        player.src = objectURL;
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }
    void loadClip();
    return () => {
      controller.abort();
      player.pause();
      player.removeAttribute("src");
      player.load();
      if (objectURL) URL.revokeObjectURL(objectURL);
    };
  }, [scene]);

  useEffect(() => {
    if (!playing) return;
    const player = video.current!;
    let id: number;
    function tick() {
      if (player.paused) return;
      setEnd(Math.max(h, Math.min(last, Math.floor(player.currentTime * fps))));
      id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [playing, h, last]);

  function seek(frame: number) {
    const player = video.current!;
    player.pause();
    setPlaying(false);
    setEnd(frame);
    requested.current = frame;
    if (player.readyState >= 1) player.currentTime = (frame + 0.5) / fps;
  }
  function toggle() {
    const player = video.current!;
    if (!player.paused) return player.pause();
    if (end === last) seek(h);
    player.play().catch(error => { if (error.name !== "AbortError") setFailed(true); });
  }
  const change = (1 - mean / holdMean) * 100;
  return (
    <>
      <div className={s.columns}>
        <div className={s.viewer}>
          <div className={s.movie}>
            <video ref={video} data-scene={scene.id} poster={ready || end === scene.start ? `${folder}/${scene.id}.jpg` : undefined} muted playsInline preload="auto"
              onLoadedMetadata={e => { e.currentTarget.currentTime = (requested.current + 0.5) / fps; }}
              onSeeked={() => setReady(true)}
              aria-label={scene.task[lang === "en" ? 0 : 1]} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
              onEnded={() => setEnd(last)} onError={() => setFailed(true)} />
            <button className={s.surface} onClick={toggle} disabled={!ready || failed} tabIndex={-1} aria-hidden="true" />
            <div className={s.camera}><span><i/>{failed ? t("Offline", "不可用") : ready ? t("Recorded", "真机录像") : t("Loading", "加载中")} · SO-101</span><span>{t("Right rear", "右后视角")} &nbsp; / &nbsp; 30 FPS</span></div>
            {failed && <p role="status">{t("Video unavailable. The trajectory still works.", "视频不可用，仍可查看轨迹。")}</p>}
            <div className={s.controls}>
              <input type="range" min={h} max={last} value={end} onChange={e => seek(e.target.valueAsNumber)}
                aria-label={t("Playback frame", "回放帧")} style={{ backgroundSize: `${100 * (end - h) / (last - h)}% 100%` }} />
              <button className={s.play} disabled={!ready || failed} onClick={toggle} aria-label={playing ? t("Pause", "暂停") : t("Play", "播放")}>
                {playing ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
              </button>
              <button disabled={end === h} onClick={() => seek(end - 1)} aria-label={t("Previous frame", "上一帧")}><ChevronLeft size={19}/></button>
              <button disabled={end === last} onClick={() => seek(end + 1)} aria-label={t("Next frame", "下一帧")}><ChevronRight size={19}/></button>
              <span>{(end / fps).toFixed(2)} <em>/ {(last / fps).toFixed(2)} s</em></span>
              <button aria-label={t("Fullscreen", "全屏")} onClick={() => {
                const host = video.current!.parentElement!;
                if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
                else if (host.requestFullscreen) host.requestFullscreen().catch(() => {});
                else {
                  const player = video.current as HTMLVideoElement & { webkitEnterFullscreen?: () => void };
                  player.webkitEnterFullscreen?.();
                }
              }}><Maximize size={16}/></button>
            </div>
          </div>
          <p className={s.caption}><Target size={16}/>{scene.task[lang === "en" ? 0 : 1]}</p>
          <p className={s.scope}>{t("Recorded motion and two fixed rules. No VLA inference or simulation.", "真机记录对比两种固定规则，未运行 VLA 推理或仿真。")}</p>
        </div>
        <div className={s.metrics}>
          <div className={s.horizon}>
            <span>{t("Look ahead", "预测时长")} <small>{Math.round(h * 1000 / fps)} ms</small></span>
            <div>{horizons.map(n => <button key={n} aria-pressed={n === h} onClick={() => {
              if (end < n) seek(n);
              setH(n);
            }}>{n}{t("f", " 帧")}</button>)}</div>
          </div>
          <div className={s.heading}><h2>{t("Mean gripper error · lower is better", "夹爪位置平均误差 · 越小越准")}</h2><small>{windows.length} {t("windows", "个窗口")}</small></div>
          <div className={s.values}>
            {[t("Action tracking", "动作跟随"), t("Hold position", "位置保持")].map((label, i) => {
              const matches = closer[i];
              return (
                <div key={label}>
                  <span>{label}</span><strong>{(i === 0 ? mean : holdMean).toFixed(2)}</strong> mm
                  <button disabled={!matches.length} onClick={() => seek((matches.find(m => m.end > end) ?? matches[0]).end)}
                    aria-label={t(`Next window where ${label.toLowerCase()} is closer (${matches.length})`, `查看下一个${label}更准的窗口（共 ${matches.length} 个）`)}>
                    {t(`Closer in ${matches.length}`, `${matches.length} 个窗口更准`)}<ChevronRight size={14}/>
                  </button>
                </div>
              );
            })}
          </div>
          <ErrorPlot result={result} index={end - h} seek={seek} />
          <div className={s.frame}><span>{t("Frame", "帧")} {w.start} → {end}</span><b>{w.error.toFixed(2)} mm</b><b>{w.holdError.toFixed(2)} mm</b></div>
          <details className={s.audit}>
            <summary><Info size={15}/>{t("Inspect XYZ coordinates", "核对三维坐标")}</summary>
            <p>{t(`Both start at frame ${w.start}. Hold stays there. Tracking moves ${gain * 100}% toward each recorded target (frames ${w.start}–${end - 1}). Compare each prediction with the observed XYZ at frame ${end}.`,
              `两者从第 ${w.start} 帧实测位置出发。位置保持不动；动作跟随按第 ${w.start} 至 ${end - 1} 帧的指令，每步向目标移动剩余距离的 ${gain * 100}%。分别与第 ${end} 帧实测位置计算三维距离。`)}</p>
            <table>
              <thead><tr><th>{t("Gripper", "夹爪位置")} · mm</th><th>X</th><th>Y</th><th>Z</th></tr></thead>
              <tbody>{positions.map(([name, vec]) =>
                <tr key={name}><th>{name}</th>{vec.map((v, i) => <td key={i}>{v.toFixed(2)}</td>)}</tr>)}</tbody>
            </table>
          </details>
        </div>
      </div>
      <div className={s.summary}>
        <span>{t(`Tracking error is ${Math.abs(change).toFixed(1)}% ${change > 0 ? "lower" : "higher"} than hold at ${h} frame${h === 1 ? "" : "s"}.`,
          `预测 ${h} 帧后的位置，动作跟随的平均误差比位置保持${change > 0 ? "低" : "高"} ${Math.abs(change).toFixed(1)}%。`)}</span>
        <button onClick={() => seek(worst.end)}><ScanLine size={16}/>{t("Jump to worst tracking error", "定位最大跟随误差")} · {worst.error.toFixed(2)} mm</button>
        <button onClick={() => download(result, scene.id, h)}><ArrowDownToLine size={16}/>{t("Export CSV", "导出 CSV")}</button>
      </div>
    </>
  );
}

export default function Tabletop() {
  const { lang } = useLanguage();
  const t = (en: string, zh: string) => lang === "en" ? en : zh;
  const [replay, setReplay] = useState<{ scene: Scene; frame: number; version: number }>({
    scene: scenes[0], frame: scenes[0].start, version: 0,
  });
  const { scene } = replay;
  const openReplay: OpenReplay = (id, horizon, frame) => {
    const next = scenes.find(item => item.id === id);
    if (!next || frame < horizon || frame >= episodes[id].length) return;
    setH(horizon);
    setReplay(previous => ({ scene: next, frame, version: previous.version + 1 }));
  };
  const [h, setH] = useState(15);
  const subject = t("Tabletop evaluation pilot", "桌面操作评测试点");
  const brief = t("Robot and task:\nLog format and rate:\nCandidates to compare:\nAcceptable error and horizon:",
    "机器人与任务：\n日志格式与频率：\n希望对比的方案：\n可接受的误差和预测步长：");

  useEffect(() => {
    const land = () => {
      const id = window.location.hash.slice(1);
      if (!id) {
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
        return;
      }
      document.getElementById(id)?.scrollIntoView({ block: "start", behavior: "instant" });
    };
    const frame = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(land);
    });
    const later = window.setTimeout(land, 120);
    window.addEventListener("hashchange", land);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(later);
      window.removeEventListener("hashchange", land);
    };
  }, []);

  return (
    <>
    <SiteHeader />
    <main lang={lang} className={s.page}>
      <div className={s.wrap}>
        <div id="earth" className={s.intro}>
          <div>
            <div className={s.kicker}>{t("World models", "世界模型")} <span>/</span> {t("Spatial intelligence", "空间智能")}</div>
            <h1>{t("What happens ", "如果这样做，")}<em>{t("next?", "接下来会怎样？")}</em></h1>
            <p>{t("A photograph shows what happened. A world model learns to predict what happens next. If a robot tries to lift a block, where will its gripper be half a second later?",
              "照片记录的是过去。世界模型从数据中学习环境如何变化，预测行动的后果。比如，机械臂试着抬起积木，半秒后夹爪会在哪里？")}</p>
            <div className={s.entry}>
              <a className={s.cta} href="#guide">{t("Try a prediction", "试着预测一次")} <ArrowDown size={17}/></a>
              <a href="#applications">{t("Where is this used?", "有哪些方向和应用？")}</a>
            </div>
          </div>
          <EarthAtlas />
        </div>
        <section id="evaluation" tabIndex={-1} className={s.panel} aria-label={t("Action-conditioned prediction", "动作条件预测")}>
          <div className={s.tasks}>
            {scenes.map(item => <button key={item.id} onClick={() => {
              if (item !== scene) setReplay({ scene: item, frame: item.start, version: 0 });
            }} aria-pressed={scene === item} aria-label={item.label[lang === "en" ? 0 : 1]}>
              <Image src={`${folder}/${item.id}.jpg`} width={56} height={42} alt=""/>
              <span>{item.label[lang === "en" ? 0 : 1]}<small>{(episodes[item.id].length / fps).toFixed(1)} s</small></span>
            </button>)}
            <a href={`${source}/${scene.id}`} target="_blank" rel="noreferrer"><Database size={15}/> PBench-Real <ArrowUpRight size={14}/></a>
          </div>
          <Workbench key={`${scene.id}-${replay.version}`} scene={scene} initialFrame={replay.frame} h={h} setH={setH} />
        </section>
        <WorldGuide onOpenReplay={openReplay} />
        <ComparisonExplorer onOpenReplay={openReplay} />
        <section id="method" className={s.method}>
          <div className={s.kicker}>{t("Method", "研究方法")}</div>
          <h2>{t("What changes when you know the commands?", "知道动作指令，预测就一定更准吗？")}</h2>
          <p>{t("Select the count under either rule to see where it was closer. Counts are overlapping windows, not task successes. Try one frame, then 15. Holding still wins at one frame in all four clips. At half a second the ranking reverses. These are four examples, not a benchmark-wide result.", "点击任一规则下方的窗口数，查看它更准的窗口。窗口彼此重叠，计数不代表任务成功次数。再把步长从 1 帧切到 15 帧。四条轨迹在 1 帧时都是保持不动更准，半秒时则是动作跟随更准。这只描述选取的四个样本，不能外推到整个数据集。")}</p>
          <div className={s.notes}>
            <div><h3>{t("01  /  Recorded input", "01  /  真机输入")}</h3>
              <p>{t("Episode 0 from each PBench-Real scene, SO-101 at 30 Hz. We use gripper tool center XYZ in the robot base frame, not object positions. The video shows the window’s final frame and is not a predictor input.", "取 PBench-Real 四个场景各第 0 条 SO-101 记录（30 Hz）。只评测基座坐标系下夹爪工具中心的 XYZ，不预测物体位置。录像对应窗口终点帧，不作为预测输入。")}</p></div>
            <div><h3>{t("02  /  Two baselines", "02  /  两种基线")}</h3>
              <p>{t(`Both start at the observed position at t. Hold freezes it. Tracking moves ${gain * 100}% toward each recorded target from t to t+h−1, with no state updates from the log. The gain is fixed, not learned.`,
                `从 t 帧实测位置出发，位置保持不动；动作跟随依次读取 t 到 t+h−1 的已记录目标，每步走完剩余距离的 ${gain * 100}%，不读取中间实测位置。系数固定，未经训练。`)}</p></div>
            <div><h3>{t("03  /  Scoring", "03  /  计算误差")}</h3>
              <p>{t("The chart plots 3D distance to the recorded position at t+h in mm. Average over all N−h overlapping windows, stride 1. This measures offline command tracking, not task success or closed-loop VLA performance.", "曲线表示预测终点与 t+h 帧实测位置的三维欧氏距离（毫米）。步幅为 1，对 N−h 个重叠窗口取均值。仅衡量离线指令跟随误差，不代表操作成功率或 VLA 闭环能力。")}</p></div>
          </div>
          <div className={s.links}>
            <span>{scenes.length} {t("clips", "段录像")} · {frameCount.toLocaleString("en-US")} {t("frames", "帧")} · {fps} Hz</span>
            <a href={source}>PBench-Real · Xia et al. · {data.revision.slice(0, 7)} <ArrowUpRight size={14}/></a>
            <a href={`${folder}/LICENSE.txt`}>Apache-2.0</a>
            <a download href={`${folder}/trajectories.json`}>{t("Trajectories", "轨迹数据")} ↓ JSON</a>
            <a download href={`${folder}/score.mjs`}>{t("Scoring code", "计分代码")} ↓ JS</a>
          </div>
        </section>
        <section id="teams" className={s.teams}>
          <div>
            <div className={s.kicker}>{t("For robotics teams", "机器人团队评估")}</div>
            <h2>{t("Compare two versions on your logs", "用团队自己的日志做一次对比评估")}</h2>
            <p>{t("Scope a pilot for one task and two policy versions. Start with the log schema, sampling rate and tolerance, not private data. Agree on data handling and a quote before sharing traces.", "先选一个任务、两个策略版本。邮件中说明日志字段、采样率和误差容限即可，请勿附私有数据。确认数据处理方式与报价后，再共享轨迹。")}</p>
            <a className={s.cta} href={`mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(brief)}`}>{t("Request an evaluation", "咨询评估方案")} <ArrowUpRight size={17}/></a>
            <span>{email}</span>
          </div>
          <div><h3>{t("Proposed deliverables", "试点评估交付物")}</h3>
            <ul><li>{t("Action and observation alignment audit", "指令与观测时序、单位和缺帧审计")}</li>
              <li>{t("Per-horizon mean and P95 errors by version", "按策略版本、预测步长拆分的均值与 P95 误差")}</li>
              <li>{t("Worst-window replays, CSV and rerun script", "高误差片段回放、逐窗口 CSV 和复算脚本")}</li></ul>
          </div>
        </section>
        <CiteBlock />
        <SiteFooter />
      </div>
    </main>
    </>
  );
}
