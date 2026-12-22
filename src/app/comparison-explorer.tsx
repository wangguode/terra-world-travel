"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ScanLine } from "lucide-react";
import { useLanguage } from "@/lib/language-context";
import data from "../../public/experiments/089/trajectories.json";
import { evaluate, gain, horizons } from "../../public/experiments/089/score.mjs";
import { scenes, type OpenReplay } from "./experiment";
import s from "./comparison-explorer.module.css";

type SceneId = (typeof scenes)[number]["id"];
type Series = "all" | "truth" | "tracking" | "hold";
type Frames = number[][];

const { fps, episodes } = data as { fps: number; episodes: Record<SceneId, Frames> };

function trackingPath(frames: Frames, start: number, h: number) {
  const path = [frames[start].slice(0, 3)];
  const prediction = [...path[0]];
  for (let i = start; i < start + h; i++) {
    for (let axis = 0; axis < 3; axis++) {
      prediction[axis] += gain * (frames[i][axis + 3] - prediction[axis]);
    }
    path.push([...prediction]);
  }
  return path;
}

function observedPath(frames: Frames, start: number, h: number) {
  return frames.slice(start, start + h + 1).map((row) => row.slice(0, 3));
}

function project(points: number[][], bounds: { minX: number; maxX: number; minY: number; maxY: number }) {
  const pad = 18;
  const width = 420;
  const height = 240;
  const spanX = Math.max(bounds.maxX - bounds.minX, 1);
  const spanY = Math.max(bounds.maxY - bounds.minY, 1);
  const scale = Math.min((width - pad * 2) / spanX, (height - pad * 2) / spanY);
  return points
    .map(([x, y]) => {
      const px = width / 2 + (x - (bounds.minX + bounds.maxX) / 2) * scale;
      const py = height / 2 - (y - (bounds.minY + bounds.maxY) / 2) * scale;
      return `${px.toFixed(1)},${py.toFixed(1)}`;
    })
    .join(" ");
}

export function ComparisonExplorer({
  onOpenReplay,
}: {
  onOpenReplay: OpenReplay;
}) {
  const { lang } = useLanguage();
  const t = (en: string, zh: string) => (lang === "en" ? en : zh);
  const [sceneId, setSceneId] = useState<SceneId>("desk01");
  const [h, setH] = useState(15);
  const [series, setSeries] = useState<Series>("all");
  const matrixWrap = useRef<HTMLDivElement>(null);
  const skipMatrixCenter = useRef(true);
  const scene = scenes.find((item) => item.id === sceneId) ?? scenes[0];
  const frames = episodes[sceneId];
  const result = useMemo(() => evaluate(frames, h), [frames, h]);
  const defaultIndex = Math.max(0, Math.min(result.windows.length - 1, scene.start - h));
  const [index, setIndex] = useState(defaultIndex);
  const safeIndex = Math.min(index, result.windows.length - 1);
  const window = result.windows[safeIndex];

  const matrix = useMemo(
    () =>
      scenes.map((item) => ({
        id: item.id,
        label: item.label,
        cells: horizons.map((horizon) => {
          const scored = evaluate(episodes[item.id], horizon);
          return {
            horizon,
            track: scored.mean,
            hold: scored.holdMean,
            winner: scored.mean < scored.holdMean ? "tracking" : "hold",
          };
        }),
      })),
    [],
  );

  const truth = observedPath(frames, window.start, h);
  const tracking = trackingPath(frames, window.start, h);
  const hold = truth.map(() => window.hold);
  const bounds = useMemo(() => {
    const pts = [...truth, ...tracking, ...hold];
    return {
      minX: Math.min(...pts.map((p) => p[0])),
      maxX: Math.max(...pts.map((p) => p[0])),
      minY: Math.min(...pts.map((p) => p[1])),
      maxY: Math.max(...pts.map((p) => p[1])),
    };
  }, [truth, tracking, hold]);

  const wins = matrix.filter(row => row.cells.some(cell => cell.horizon === h && cell.winner === "tracking")).length;
  const takeaway = t(
    `At ${Math.round(h * 1000 / fps)} ms, tracking has lower mean error in ${wins} of ${matrix.length} clips.`,
    `预测 ${Math.round(h * 1000 / fps)} 毫秒后的位置，在 ${matrix.length} 段录像中有 ${wins} 段的动作跟随平均误差更低。`,
  );

  function selectView(id: SceneId, horizon: number) {
    const next = scenes.find((item) => item.id === id) ?? scenes[0];
    setSceneId(id);
    setH(horizon);
    setIndex(Math.max(0, next.start - horizon));
  }

  const showTruth = series === "all" || series === "truth";
  const showTracking = series === "all" || series === "tracking";
  const showHold = series === "all" || series === "hold";
  const holdPoint = project([window.hold], bounds).split(",");

  useEffect(() => {
    if (skipMatrixCenter.current) {
      skipMatrixCenter.current = false;
      return;
    }
    const wrap = matrixWrap.current;
    const active = wrap?.querySelector<HTMLElement>("[aria-pressed='true']");
    if (!wrap || !active) return;
    // Keep centering inside the matrix scroller. scrollIntoView also moves the page.
    const wrapBox = wrap.getBoundingClientRect();
    const cellBox = active.getBoundingClientRect();
    const delta = cellBox.left + cellBox.width / 2 - (wrapBox.left + wrapBox.width / 2);
    wrap.scrollTo({ left: Math.max(0, wrap.scrollLeft + delta), behavior: "smooth" });
  }, [sceneId, h]);

  return (
    <section id="compare" className={s.section} aria-labelledby="compare-title">
      <div className={s.kicker}>{t("Comparison explorer", "对比浏览器")} <span>/</span> 089</div>
      <h2 id="compare-title">{t("Does looking further ahead change the result?", "预测得更远，结果会变吗？")}</h2>
      <p className={s.takeaway} role="status">{takeaway}</p>
      <div className={s.matrixWrap} ref={matrixWrap}>
        <table className={s.matrix}>
          <caption>
            {t("Choose a cell to inspect a path · Mean error (mm): tracking / hold · Lower in bold", "点选单元格查看轨迹 · 平均误差（毫米）：跟随 / 保持 · 较低值加粗")}
          </caption>
          <thead>
            <tr>
              <th scope="col">{t("Clip", "片段")}</th>
              {horizons.map((n) => (
                <th key={n} scope="col">{n}{t("f", " 帧")}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.map((row) => (
              <tr key={row.id}>
                <th scope="row">{row.label[lang === "en" ? 0 : 1]}</th>
                {row.cells.map((cell) => {
                  const active = row.id === sceneId && cell.horizon === h;
                  return (
                    <td key={cell.horizon}>
                      <button
                        type="button"
                        className={s.cell}
                        data-winner={cell.winner}
                        aria-label={`${row.label[lang === "en" ? 0 : 1]} · ${cell.horizon}${t("f", " 帧")} · ${cell.track.toFixed(2)} / ${cell.hold.toFixed(2)} mm`}
                        aria-pressed={active}
                        onClick={() => {
                          selectView(row.id, cell.horizon);
                        }}
                      >
                        <span>{cell.track.toFixed(2)}</span>
                        <span>{cell.hold.toFixed(2)}</span>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className={s.stage}>
        <div className={s.plotCard}>
          <div className={s.series} role="group" aria-label={t("Trajectory series", "轨迹系列")}>
            {([
              ["all", t("All three", "三条一起")],
              ["truth", t("Ground truth", "实测轨迹")],
              ["tracking", t("Tracking", "动作跟随")],
              ["hold", t("Hold", "位置保持")],
            ] as const).map(([id, label]) => (
              <button key={id} type="button" aria-pressed={series === id} onClick={() => setSeries(id)}>
                {label}
              </button>
            ))}
          </div>
          <svg viewBox="0 0 420 240" role="img" aria-label={t("XY gripper path for the selected window", "当前窗口夹爪 XY 路径")}>
            <rect x="0" y="0" width="420" height="240" rx="12" fill="#f8fafc" />
            {showHold && <circle cx={holdPoint[0]} cy={holdPoint[1]} r="7" fill="#7c3aed" />}
            {showTracking && <polyline points={project(tracking, bounds)} fill="none" stroke="#2563eb" strokeWidth="2.4" />}
            {showTruth && <polyline points={project(truth, bounds)} fill="none" stroke="#0f172a" strokeWidth="2.2" />}
          </svg>
          <ul className={s.legend}>
            <li><i className={s.truth} />{t("Ground truth", "实测轨迹")}</li>
            <li><i className={s.track} />{t("Tracking", "动作跟随")}</li>
            <li><i className={s.hold} />{t("Hold", "位置保持")}</li>
          </ul>
        </div>
        <div className={s.readout}>
          <div className={s.kicker}>{t("Selected window", "当前窗口")}</div>
          <p className={s.windowMeta}>
            {scene.label[lang === "en" ? 0 : 1]} · {t("frames", "帧")} {window.start} → {window.end} · {h}{t("f", " 帧")}
          </p>
          <dl>
            <div><dt>{t("Tracking error", "跟随误差")}</dt><dd>{window.error.toFixed(2)} mm</dd></div>
            <div><dt>{t("Hold error", "保持误差")}</dt><dd>{window.holdError.toFixed(2)} mm</dd></div>
            <div><dt>{t("Clip mean · tracking", "片段均值 · 跟随")}</dt><dd>{result.mean.toFixed(2)} mm</dd></div>
            <div><dt>{t("Clip mean · hold", "片段均值 · 保持")}</dt><dd>{result.holdMean.toFixed(2)} mm</dd></div>
          </dl>
          <div className={s.stepper}>
            <button type="button" disabled={safeIndex === 0} onClick={() => setIndex(safeIndex - 1)} aria-label={t("Previous comparison window", "上一个对比窗口")}>
              <ChevronLeft size={16} />
            </button>
            <span>{safeIndex + 1} / {result.windows.length}</span>
            <button type="button" disabled={safeIndex === result.windows.length - 1} onClick={() => setIndex(safeIndex + 1)} aria-label={t("Next comparison window", "下一个对比窗口")}>
              <ChevronRight size={16} />
            </button>
            <button type="button" onClick={() => setIndex(result.windows.findIndex((item) => item.end === result.worst.end))}>
              <ScanLine size={15} />
              {t("Worst tracking window", "最大跟随误差窗口")}
            </button>
          </div>
          <a href="#evaluation" className={s.replay} onClick={() => onOpenReplay(sceneId, h, window.end)}>
            {t("Replay this window", "回放当前窗口")}
          </a>
          <p className={s.note}>
            {t(
              "The plot shows the gripper from above (XY). Errors also include height (Z). Each window is scaled to fit.",
              "图中是夹爪的俯视路径（XY），误差还计入高度（Z）。每个窗口按自身范围等比例缩放。",
            )}
          </p>
        </div>
      </div>
    </section>
  );
}
