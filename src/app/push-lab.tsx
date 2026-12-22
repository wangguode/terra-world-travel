import { useEffect, useState } from "react";
import { Download, Play, RotateCcw } from "lucide-react";
import { useLanguage } from "@/lib/language-context";
import { forecast, push, setup } from "@/lib/push";
import s from "./push-lab.module.css";

type Run = Awaited<ReturnType<typeof push>>;
const { barrier, target, hz, radius } = setup;
const points = (run: Run, count?: number) => run.trace.slice(0, count).map(p => `${p.x},${p.y}`).join(" ");

function save(runs: Run[]) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([JSON.stringify(runs)], { type: "application/json" }));
  link.download = "terra-push.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export function PushLab() {
  const { lang } = useLanguage();
  const t = (en: string, zh: string) => lang === "en" ? en : zh;
  const [angle, setAngle] = useState(14);
  const [runs, setRuns] = useState<Run[]>([]);
  const [frame, setFrame] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const current = runs.find(r => r.angle === angle);
  const previous = runs.find(r => r.angle !== angle);
  const playing = Boolean(current && frame < current.trace.length - 1);
  const preview = forecast(angle);
  const puck = current?.trace[frame] ?? { x: 0, y: 0 };
  const busy = loading || playing;
  useEffect(() => {
    if (!playing || !current) return;
    const start = performance.now();
    const last = current.trace.length - 1;
    let timer: number;
    function tick(now: number) {
      const index = Math.max(0, Math.min(last, Math.floor((now - start) * hz / 1000)));
      setFrame(index);
      if (index < last) timer = requestAnimationFrame(tick);
    }
    timer = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(timer);
  }, [current, playing]);

  async function launch() {
    setLoading(true);
    setError(false);
    try {
      const next = await push(angle);
      setFrame(window.matchMedia("(prefers-reduced-motion: reduce)").matches ? next.trace.length - 1 : 0);
      setRuns(previous ? [next, previous] : [next]);
    } catch {
      setError(true);
    } finally { setLoading(false); }
  }

  const outcome = (r: Run) => r.hit ? t("On target", "命中目标") : r.contactStep !== null ? t("Deflected", "碰撞偏转") : t("Missed", "错过目标");
  return <section id="simulate" className={s.section} aria-labelledby="push-title">
    <div className={s.label}>{t("Physics simulation", "物理仿真")} · 1 s</div>
    <h2 id="push-title">{t("Can one degree change the outcome?", "只差一度，结果会怎样？")}</h2>
    <div className={s.layout}>
      <figure className={s.board}>
        <svg viewBox="-110 -610 1230 930" role="img" aria-label={t("Top view of a ball, a barrier and a circular target", "俯视图：小球、挡板和圆形目标")}>
          <defs>
            <pattern id="grid" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M100 0H0V100" stroke="#b7cedf" strokeWidth="2" fill="none" /></pattern>
            <radialGradient id="ball" cx="32%" cy="74%" r="73%"><stop stopColor="#7fcbff"/><stop offset=".55" stopColor="#2067eb"/><stop offset="1" stopColor="#102f97"/></radialGradient>
          </defs>
          <rect x="-110" y="-610" width="1230" height="930" fill="url(#grid)"/>
          <g transform="scale(1000 -1000)">
            <circle cx={target.x} cy={target.y} r={target.radius} fill="#00ad8c22" stroke="#00876b" strokeWidth=".005"/>
            <circle cx={target.x} cy={target.y} r=".012" fill="#00876b"/>
            <path d={`M0 0L${preview.x} ${preview.y}`} stroke="#475671" strokeWidth=".005" strokeDasharray=".012 .011"/>
            <circle cx={preview.x} cy={preview.y} r={radius} stroke="#475671" strokeWidth=".004" fill="none"/>
            {previous && <polyline points={points(previous)} fill="none" stroke="#9260cb" strokeWidth=".006" strokeDasharray=".028 .009"/>}
            {current && <polyline points={points(current,frame+1)} fill="none" stroke="#155dd9" strokeWidth=".007"/>}
            <rect x={barrier.x-barrier.width/2} y={barrier.y-barrier.height/2} width={barrier.width} height={barrier.height} fill="#ff813c" stroke="#c64e1d" strokeWidth=".003"/>
            <circle cx={puck.x} cy={puck.y} r={radius} fill="url(#ball)"/>
          </g>
        </svg>
        <figcaption>
          <span>{t("Forecast", "匀速预测")}</span>
          {current && <span className={s.current}>{current.angle}°</span>}
          {previous && <span className={s.previous}>{previous.angle}°</span>}
          {t("10 cm per square", "每格 10 厘米")}
        </figcaption>
      </figure>
      <div className={s.controls}>
        <h3>{t("Land inside the green circle", "让小球落在绿圈里")}</h3>
        <p>{t("Start at 14°, then try 15°. Only the direction changes. Where will the ball be after one second?", "先试 14°，再试 15°。起点和冲量不变，只改方向。一秒后，小球会在哪里？")}</p>
        <div className={s.choices}>{[0,14,15,20].map(a => <button key={a} disabled={busy} aria-pressed={a === angle} onClick={() => setAngle(a)}>{a}°</button>)}</div>
        <div className={s.row}>
          <button className={s.run} disabled={busy} onClick={launch}><Play size={16}/>{busy ? t("Running…", "计算中…") : t("Run simulation", "运行仿真")}</button>
          {runs.length > 0 && <button disabled={busy} onClick={() => {setRuns([]); setFrame(0); setAngle(14); setError(false);}}><RotateCcw size={16}/>{t("Reset", "重置")}</button>}
        </div>
        {error && <p role="alert">{t("Simulation unavailable. Check your connection and retry.", "仿真加载失败，请检查网络后重试。")}</p>}
        <div role="status" className={s.results}>
          {[current,previous].map((run,index) => run && (index || !busy) ? <div key={run.angle} data-run={run.angle}>
            <b style={{color:index ? "#7840b6" : "#155dd9"}}>{run.angle}° · {outcome(run)}</b>
            <span>{t("Error", "预测误差")} {(run.errorM*100).toFixed(1)} cm</span>
          </div> : null)}
        </div>
        {runs.length > 0 && !busy && <button className={s.export} onClick={() => save(runs)}><Download size={15}/>{t("Download runs", "导出实验记录")} · JSON</button>}
      </div>
    </div>
    <p>{t("The forecast ignores the barrier. The physics engine checks for contact 120 times a second. A small change in direction can turn a glancing collision into a clean pass.", "虚线只考虑初速度，不考虑挡板。物理引擎每秒检查 120 次碰撞。方向只差一度，小球就可能从擦到边角变成刚好绕过。")}</p>
    <small>cannon-es · {t("Frictionless simulation, not a trained model or a robot recording.", "无摩擦仿真，不是训练模型推理或真机记录。")}</small>
  </section>;
}
