"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ScanLine } from "lucide-react";
import { useLanguage } from "@/lib/language-context";
import data from "../../public/experiments/089/trajectories.json";
import { evaluate, gain, horizons } from "../../public/experiments/089/score.mjs";
import s from "./comparison-explorer.module.css";

const scenes = [
  { id: "desk01", label: ["Sort blocks", "积木分拣"], start: 202 },
  { id: "tic_tac_toe", label: ["Place cube", "方块摆放"], start: 180 },
  { id: "microwave", label: ["Open door", "打开炉门"], start: 237 },
  { id: "toaster", label: ["Press button", "按下按钮"], start: 166 },
] as const;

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
  return points
    .map(([x, y]) => {
      const px = pad + ((x - bounds.minX) / spanX) * (width - pad * 2);
      const py = height - pad - ((y - bounds.minY) / spanY) * (height - pad * 2);
      return `${px.toFixed(1)},${py.toFixed(1)}`;
    })
    .join(" ");
}

export function ComparisonExplorer({
  onOpenReplay,
}: {
  onOpenReplay?: (sceneId: SceneId, horizon: number) => void;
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

  const takeaway =
    h === 1
      ? t(
          "At 1 frame, holding still has the lower mean error on all four clips.",
          "预测 1 帧时，四段录像都是位置保持的平均误差更低。",
        )
      : t(
          `At ${h} frames (${Math.round((h * 1000) / fps)} ms), action tracking has the lower mean error on all four clips.`,
          `预测 ${h} 帧（${Math.round((h * 1000) / fps)} ms）时，四段录像都是动作跟随的平均误差更低。`,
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
      <h2 id="compare-title">{t("Ground truth against two fixed rules", "实测轨迹对照两种固定规则")}</h2>
      <p className={s.lead}>
        {t(
          "Pick a clip and a horizon. The matrix is scored from the same recorded XYZ as the replay. These four episodes are examples, not a dataset-wide ranking.",
          "选择一段录像和一个预测步长。矩阵与回放使用同一份实测 XYZ。这四条轨迹只是样本，不能外推到整个数据集。",
        )}
      </p>
      <p className={s.takeaway} role="status">{takeaway}</p>

      <div className={s.toolbar}>
        <div className={s.group} role="group" aria-label={t("Comparison horizon", "对比步长")}>
          {horizons.map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={n === h}
              onClick={() => selectView(sceneId, n)}
            >
              {t(`${n} frame${n === 1 ? "" : "s"}`, `${n} 帧`)}
            </button>
          ))}
        </div>
        <div className={s.group} role="group" aria-label={t("Comparison clip", "对比片段")}>
          {scenes.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={item.id === sceneId}
              onClick={() => selectView(item.id, h)}
            >
              {t(`Compare ${item.label[0]}`, `对比${item.label[1]}`)}
            </button>
          ))}
        </div>
      </div>

      <div className={s.matrixWrap} ref={matrixWrap}>
        <table className={s.matrix}>
          <caption>
            {t("Mean endpoint error, mm · tracking / hold", "平均终点误差，毫米 · 动作跟随 / 位置保持")}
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
                        className={active ? s.cellActive : s.cell}
                        aria-pressed={active}
                        onClick={() => {
                          selectView(row.id, cell.horizon);
                        }}
                      >
                        <span>{cell.track.toFixed(2)}</span>
                        <span>{cell.hold.toFixed(2)}</span>
                        <small>{cell.winner === "tracking" ? t("Tracking closer", "跟随更近") : t("Hold closer", "保持更近")}</small>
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
          {onOpenReplay && (
            <button type="button" className={s.replay} onClick={() => onOpenReplay(sceneId, h)}>
              {t("Open this clip in the replay", "在回放中打开这段录像")}
            </button>
          )}
          <p className={s.note}>
            {t(
              "Hold stays at the observed start. Tracking applies the recorded targets with a fixed 35% gain and never reads intermediate observations. The plot is gripper XY in millimetres, not object motion.",
              "位置保持停在窗口起点。动作跟随按已记录目标以固定 35% 系数推进，不读取中间观测。图中是夹爪 XY 毫米坐标，不是物体运动。",
            )}
          </p>
        </div>
      </div>
    </section>
  );
}
