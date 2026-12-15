import type { Metadata } from "next";

// 学术知识库子页面独立 Canonical 与 OpenGraph 配置
export const metadata: Metadata = {
  title: "World Models Research & Knowledge Graph · TERRA-OASIS",
  description:
    "Explore synthetic spatial memory experiments and a working index of world model research.",
  alternates: {
    canonical: "/research",
  },
  openGraph: {
    title: "World Models Research & Knowledge Graph · TERRA-OASIS",
    description:
      "Spatial memory experiments, reading notes and a working index of world model research.",
    url: "https://terra.statementflow.win/research",
    siteName: "TERRA-OASIS",
    type: "website",
    images: [
      {
        url: "/images/showcase/2-knowledge-graph.png",
        width: 1200,
        height: 630,
        alt: "TERRA-OASIS World Models Knowledge Graph",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "World Models Research & Knowledge Graph · TERRA-OASIS",
    description:
      "Spatial memory experiments, reading notes and a working index of world model research.",
    images: ["/images/showcase/2-knowledge-graph.png"],
  },
};

export default function ResearchLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
