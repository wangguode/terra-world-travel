import type { Metadata } from "next";
import Rollouts from "./rollouts";

const title = "When routes change · TERRA 085 & 086";
const description =
  "Compare three ways to recover missing routes across 64 synthetic worlds. Explore 16-step predictions with and without fresh observations.";
const url = "/research/rollouts";
export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: { title, description, url, type: "article" },
  twitter: { title, description, card: "summary" },
};

export default function Page() {
  return <Rollouts />;
}
