import type { Metadata } from "next";

// 开发者文档子页面独立 Canonical 与 OpenGraph 配置
export const metadata: Metadata = {
  title: "Documentation · TERRA",
  description:
    "TERRA documentation, including reproducibility notes, offline scoring commands, and failure modes from the published evaluation outputs.",
  alternates: {
    canonical: "/docs",
  },
  openGraph: {
    title: "Documentation · TERRA",
    description:
      "TERRA documentation, including reproducibility notes, offline scoring commands, and failure modes from the published evaluation outputs.",
    url: "https://terra.statementflow.win/docs",
    siteName: "TERRA",
    type: "website",
    images: [
      {
        url: "/og/terra-089.jpg",
        width: 2880,
        height: 1900,
        alt: "TERRA tabletop evaluation replay",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Documentation · TERRA",
    description:
      "TERRA documentation, including reproducibility notes, offline scoring commands, and failure modes from the published evaluation outputs.",
    images: ["/og/terra-089.jpg"],
  },
};

export default function DocsLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
