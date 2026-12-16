"use client";

import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";
import Tabletop from "./tabletop";

const EarthArchive = dynamic(() => import("./earth-archive"), { ssr: false });
const archiveHashes = ["#hero-3d-world", "#ecosystem-pillars", "#knowledge-graph", "#selected-paper-card"];
function isArchive() {
  return new URLSearchParams(location.search).has("flight") || archiveHashes.includes(location.hash);
}
function subscribe(notify: () => void) {
  window.addEventListener("hashchange", notify);
  window.addEventListener("popstate", notify);
  return () => {
    window.removeEventListener("hashchange", notify);
    window.removeEventListener("popstate", notify);
  };
}

export default function HomePage() {
  // Static export: keep the default HTML useful and MapLibre off the evaluation path.
  const archive = useSyncExternalStore(subscribe, isArchive, () => false);
  return archive ? <EarthArchive /> : <Tabletop />;
}
