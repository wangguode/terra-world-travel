"use client";

import { useSyncExternalStore } from "react";
import { preconnect } from "react-dom";
import True3DWorldGame from "@/components/true-3d-world-game";
import { useLanguage } from "@/lib/language-context";
import earth from "@/components/earth.module.css";

function LoadingMap() {
  const { lang } = useLanguage();
  return <div className={`${earth.overview} grid place-items-center text-[var(--ink)]`} role="status">
    {lang === "zh" ? "正在载入三维地球…" : "Loading 3D Earth…"}
  </div>;
}

// Ship the map in the /earth route's initial scripts instead of discovering a
// second JS bundle after hydration. Keep the static, no-JS shell intact.
const subscribe = () => () => {};
export default function EarthClient() {
  preconnect("https://server.arcgisonline.com", { crossOrigin: "anonymous" });
  preconnect("https://tiles.mapterhorn.com", { crossOrigin: "anonymous" });
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  return hydrated ? <True3DWorldGame /> : <LoadingMap />;
}
