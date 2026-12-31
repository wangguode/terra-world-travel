import type { Metadata } from "next";

const title = "Archive · Earlier World Models research · TERRA";
const description =
  "Archive of earlier TERRA World Models and Spatial Intelligence work: DreamerV3 vs PPO, spatial memory 085–087, observation 088, and a work-in-progress reading index.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/research" },
  openGraph: {
    title,
    description,
    url: "https://terra.statementflow.win/research",
    siteName: "TERRA",
    type: "website",
    images: [{ url: "/og/terra-og.jpg", width: 1200, height: 630, alt: "TERRA evaluation" }],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/og/terra-og.jpg"],
  },
};

export default function ResearchLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
