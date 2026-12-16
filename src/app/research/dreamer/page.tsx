import type { Metadata } from "next";
import Explorer from "./explorer";

const title = "DreamerV3 vs PPO · TERRA benchmark explorer";
const url = "/research/dreamer";
const description =
  "Explore 260 published Atari 100k runs across 26 games. Compare scores over training, inspect seed coverage and reproduce the aggregation.";
export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: { title, description, url, type: "article" },
  twitter: { title, description, card: "summary" },
};
export default function Page() {
  return <Explorer />;
}
