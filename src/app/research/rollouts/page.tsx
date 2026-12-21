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
    images: [{ url: "/og/terra-089.jpg", width: 2880, height: 1900, alt: "TERRA evaluation" }],
  },
  twitter: { title, description, card: "summary_large_image", images: ["/og/terra-089.jpg"] },
};

export default function Page() {
  return <Rollouts />;
}
