"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUpRight, Expand, MoveHorizontal, X } from "lucide-react";
import { EARTH_PRESETS } from "@/lib/earth-presets";
import { useLanguage } from "@/lib/language-context";
import s from "./earth-atlas.module.css";

const nasa = "https://science.nasa.gov/earth/earth-observatory/";
const photos = [
  { id: "fuji", date: "2016-02-08", source: "mount-fuji-87766", frame: "ISS046-E-35820",
    detail: ["The crater casts a shadow across the snow. How would the shadow move as the sun rises?", "积雪映出火山口的阴影。太阳继续升高，阴影会怎样移动？"] },
  { id: "venice", date: "2014-05-09", source: "venice-lagoon-83793", frame: "ISS039-E-19482",
    detail: ["Boats leave white trails in the lagoon. Where would the wake spread if a boat turned?", "船只在潟湖里留下白色尾迹。如果一艘船转弯，水波会向哪里扩散？"] },
  { id: "manhattan", date: "2014-05-05", source: "new-york-city-83828", frame: "ISS039-E-18538",
    detail: ["Bridges connect the island to its neighbors. If one closed, where might traffic build up?", "桥梁把曼哈顿岛与周边地区连在一起。如果一座桥封闭，哪里可能出现拥堵？"] },
].map(photo => ({ ...photo, place: EARTH_PRESETS.find(p => p.id === photo.id)! }));

const rad = Math.PI / 180;
const tilt = 20 * rad;
const sin = Math.sin(tilt), cos = Math.cos(tilt);

// Orthographic projection of NASA's equirectangular composite. With a fixed
// latitude we can precompute the lookup once and only shift longitude on drag.
function projector(canvas: HTMLCanvasElement, image: HTMLImageElement) {
  const context = canvas.getContext("2d");
  const source = document.createElement("canvas");
  const w = source.width = image.naturalWidth, h = source.height = image.naturalHeight;
  const texture = source.getContext("2d");
  if (!context || !texture) return null;
  texture.drawImage(image, 0, 0);
  const pixels = new Uint32Array(texture.getImageData(0, 0, w, h).data.buffer);
  const size = canvas.width;
  const frame = context.createImageData(size, size);
  const output = new Uint32Array(frame.data.buffer);
  const offsets = new Int32Array(output.length).fill(-1);
  for (let i = 0; i < offsets.length; i++) {
    const x = (i % size + .5) * 2 / size - 1;
    const y = 1 - (Math.floor(i / size) + .5) * 2 / size;
    const z2 = 1 - x*x - y*y;
    if (z2 < 0) continue;
    const z = Math.sqrt(z2);
    const lat = Math.asin(y*cos + z*sin);
    const lon = Math.atan2(x, z*cos - y*sin);
    const row = Math.min(h - 1, Math.floor((.5 - lat / Math.PI) * h));
    offsets[i] = row*w + Math.floor((.5 + lon / (2*Math.PI)) * w) % w;
  }
  return (longitude: number) => {
    const shift = ((Math.round(longitude * w / 360) % w) + w) % w;
    for (let i = 0; i < offsets.length; i++) {
      const index = offsets[i];
      if (index >= 0) output[i] = pixels[index + shift - (index % w + shift >= w ? w : 0)];
    }
    context.putImageData(frame, 0, 0);
  };
}

export function EarthAtlas() {
  const { lang } = useLanguage();
  const t = (en: string, zh: string) => lang === "en" ? en : zh;
  const [photo, setPhoto] = useState(photos[0]);
  const [longitude, setLongitude] = useState(photo.place.center[0] - 24);
  const [available, setAvailable] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const drag = useRef({ x: 0, longitude: 0 });
  const draw = useRef<ReturnType<typeof projector>>(null);
  const [lng, lat] = photo.place.center;
  const angle = (lng - longitude) * rad;
  const x = Math.cos(lat*rad) * Math.sin(angle);
  const y = cos * Math.sin(lat*rad) - sin * Math.cos(lat*rad) * Math.cos(angle);
  const visible = sin * Math.sin(lat*rad) + cos * Math.cos(lat*rad) * Math.cos(angle) > .08;
  const name = t(photo.place.english, photo.place.label);
  const open = () => setExpanded(true);
  useEffect(() => {
    if (expanded) dialog.current?.showModal();
  }, [expanded]);

  useEffect(() => {
    const image = new window.Image();
    image.onload = () => {
      if (!canvas.current) return;
      draw.current = projector(canvas.current, image);
      if (!draw.current) setAvailable(false);
      else draw.current(Number(canvas.current.dataset.longitude));
    };
    image.onerror = () => setAvailable(false);
    image.src = "/atlas/blue-marble.webp";
    return () => { image.onload = image.onerror = null; draw.current = null; };
  }, []);
  useEffect(() => {
    const id = requestAnimationFrame(() => draw.current?.(longitude));
    return () => cancelAnimationFrame(id);
  }, [longitude]);

  return <section className={s.atlas} aria-label={t("Earth observations", "地球观测")}>
    <div className={s.stage}>
      <div className={s.copy}>
        <div className={s.subject}>{t("World models", "世界模型")}</div>
        <h1>{t("What happens", "如果这样做，")}<br/>{t("next?", "接下来会怎样？")}</h1>
        <p>{t("A photo captures a moment. A world model learns how a scene changes when you act.", "照片记录眼前的世界。世界模型从数据中学习，预测一个动作会带来什么变化。")}</p>
        <aside className={s.primary} aria-labelledby="hero-089-title">
          <div className={s.kicker}>{t("Experiment 089 · primary result", "实验 089 · 当前主结果")}</div>
          <p id="hero-089-title">{t(
            "Can recorded gripper commands predict the next 500 ms better than holding still?",
            "已记录的夹爪指令，能否比保持不动更准地预测随后 500 ms 的位置？",
          )}</p>
          <p className={s.figure}>{t(
            "desk01 · 15 frames: 12.12 mm tracking vs 36.16 mm hold · 550 windows",
            "积木分拣 · 15 帧：动作跟随 12.12 mm，位置保持 36.16 mm · 550 个窗口",
          )}</p>
          <p className={s.scope}>{t(
            "Offline replay of four real SO-101 recordings. No VLA inference.",
            "离线回放四段 SO-101 真机录像。未运行 VLA 推理。",
          )}</p>
          <a href="#evaluation">{t("See the 089 results", "查看 089 结果")} →</a>
        </aside>
        <div className={s.actions}>
          <a href="#evaluation">{t("See the 089 results", "查看 089 结果")} <ArrowDown size={17}/></a>
          <a href="#simulate">{t("Run an experiment", "动手做实验")}</a>
          <a href="#guide">{t("Try a prediction", "试着预测一次")} →</a>
        </div>
      </div>
    <div className={s.orbit}>
      <div className={s.sphere}>
        {available ? <>
          <canvas width={848} height={848} ref={canvas} data-longitude={longitude}
            tabIndex={0} aria-label={t("Rotate Earth with the left and right arrows", "用左右方向键旋转地球")}
            onKeyDown={event => {
              if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
              event.preventDefault();
              setLongitude(l => l + (event.key === "ArrowLeft" ? -12 : 12));
            }}
            onPointerDown={event => {
              event.currentTarget.setPointerCapture(event.pointerId);
              drag.current = { x: event.clientX, longitude };
            }}
            onPointerMove={event => {
              if (event.currentTarget.hasPointerCapture(event.pointerId))
                setLongitude(drag.current.longitude - (event.clientX - drag.current.x) * 150 / event.currentTarget.clientWidth);
            }} />
          {visible && <button className={s.marker} style={{ left: `${(1+x)*50}%`, top: `${(1-y)*50}%` }}
            aria-label={t(`View ${name} photo`, `查看${name}实拍`)} onClick={open} />}
        </> : <Image fill src={`/atlas/${photo.id}.webp`} alt={name} />}
      </div>
      {available && <div className={s.credit}><MoveHorizontal size={14}/>{t("Drag", "拖动旋转")} · <a href={`${nasa}blue-marble-next-generation/base-topography-bathymetry/`} target="_blank" rel="noreferrer">NASA Blue Marble · 2004</a></div>}
    </div>
    </div>
    <div className={s.rail}>
      <strong>{t("From orbit", "从太空看地球")}<small>NASA / ISS</small></strong>
      {photos.map(item => <button key={item.id} aria-pressed={item === photo} onClick={() => {
        setPhoto(item); setLongitude(item.place.center[0] - 24);
      }}>
        <Image src={`/atlas/${item.id}-small.webp`} width={100} height={66} alt="" />
        <span>{t(item.place.english, item.place.label)}<small>{item.date}</small></span>
      </button>)}
      <button className={s.expand} onClick={open}><Expand size={15}/>{t("View ISS photo", "查看空间站实拍")}</button>
      <a className={s.fly} href={`/earth?flight=${photo.id}`}>{t(`Fly over ${name}`, `飞越${name}`)} <ArrowUpRight size={16}/></a>
    </div>
    <dialog className={s.dialog} ref={dialog} aria-label={name} onClose={() => setExpanded(false)}>
      {expanded && <>
        <button className={s.close} aria-label={t("Close", "关闭")} onClick={() => dialog.current?.close()}><X size={20}/></button>
        <Image width={1280} height={854} src={`/atlas/${photo.id}.webp`} alt={name} />
        <div>
          <h2>{name} · {photo.date}</h2>
          <a className={s.terrain} href={`/earth?flight=${photo.id}`}>{t(`Fly over ${name}`, `飞越${name}`)} <ArrowUpRight size={15}/></a>
          <a target="_blank" rel="noreferrer" href={`${nasa}${photo.source}/`}>NASA / JSC · {photo.frame} <ArrowUpRight size={14}/></a>
          <p>{photo.detail[lang === "en" ? 0 : 1]}</p>
          <small>{t("This is an observation, not a prediction.", "这是航天员拍下的画面，不是模型预测。")}</small>
          <a className={s.try} href="#guide" onClick={() => dialog.current?.close()}>{t("Try the robot exercise", "进入预测练习")} →</a>
        </div>
      </>}
    </dialog>
  </section>;
}
