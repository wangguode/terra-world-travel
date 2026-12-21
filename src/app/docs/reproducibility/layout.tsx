import type { Metadata } from "next";

const title = "Reproducibility & Failure Modes · TERRA";
const description =
  "How to rerun TERRA offline scoring, which seeds and datasets are fixed, and the failure modes already present in the published evaluation outputs.";
const url = "/docs/reproducibility";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: {
    title,
    description,
    url,
    siteName: "TERRA",
    type: "article",
    images: [{ url: "/og/terra-089.jpg", width: 2880, height: 1900, alt: "TERRA tabletop evaluation replay" }],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/og/terra-089.jpg"],
  },
};

export default function ReproducibilityLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
