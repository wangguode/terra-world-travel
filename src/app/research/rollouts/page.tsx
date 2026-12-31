import type { Metadata } from "next";
import Rollouts from "./rollouts";

const title = "When routes change · TERRA 085–087";
const description =
  "Compare memory rules, observation budgets and sampling schedules on synthetic routes. See when waiting helps or hurts 16-step predictions.";
const url = "/research/rollouts";
export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: {
    title,
    description,
    url,
    type: "article",
    images: [{ url: "/og/terra-og.jpg", width: 1200, height: 630, alt: "TERRA evaluation" }],
  },
  twitter: { title, description, card: "summary_large_image", images: ["/og/terra-og.jpg"] },
};

export default function Page() {
  return <Rollouts />;
}
