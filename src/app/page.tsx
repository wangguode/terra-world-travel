"use client";

import { useEffect, useSyncExternalStore } from "react";
import Tabletop from "./tabletop";

const earthHashes = new Set(["#hero-3d-world"]);
const archiveHashes = new Set(["#ecosystem-pillars", "#knowledge-graph", "#selected-paper-card"]);

function legacyTarget() {
  const params = new URLSearchParams(window.location.search);
  const hash = window.location.hash;
  if (params.has("flight") || earthHashes.has(hash)) {
    const flight = params.get("flight");
    return flight ? `/earth?flight=${encodeURIComponent(flight)}` : "/earth";
  }
  if (hash === "#ecosystem-pillars") return "/research";
  if (archiveHashes.has(hash)) return "/research#reading";
  return null;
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
  const target = useSyncExternalStore(subscribe, legacyTarget, () => null);

  useEffect(() => {
    if (target) window.location.replace(target);
  }, [target]);

  if (target) {
    return (
      <main className="terra-page">
        <p className="terra-wrap" style={{ padding: "48px 0" }}>
          Redirecting…
        </p>
      </main>
    );
  }

  return <Tabletop />;
}
