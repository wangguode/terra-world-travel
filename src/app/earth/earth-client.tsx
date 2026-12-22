"use client";

import dynamic from "next/dynamic";
import { useLanguage } from "@/lib/language-context";
import earth from "@/components/earth.module.css";

function LoadingMap() {
  const { lang } = useLanguage();
  return <div className={`${earth.overview} grid place-items-center text-white`} role="status">
    {lang === "zh" ? "正在载入三维地球…" : "Loading 3D Earth…"}
  </div>;
}

// 仅地图依赖浏览器。导航、返回入口和加载提示随静态页面交付。
export default dynamic(() => import("@/components/true-3d-world-game"), {
  ssr: false,
  loading: LoadingMap,
});
