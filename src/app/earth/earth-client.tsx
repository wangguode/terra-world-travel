"use client";

import dynamic from "next/dynamic";

const EarthArchive = dynamic(() => import("../earth-archive"), { ssr: false });

export default function EarthClient() {
  return <EarthArchive />;
}
