import type { Metadata } from "next";

// 开发者文档子页面独立 Canonical 与 OpenGraph 配置
export const metadata: Metadata = {
  title: "Documentation & reproducibility · TERRA",
  description:
    "TERRA documentation for the 089 gripper evaluation: offline scoring commands, data and license boundaries, failure modes, and BibTeX citation. No VLA inference.",
  alternates: {
    canonical: "/docs",
  },
  openGraph: {
    title: "Documentation & reproducibility · TERRA",
    description:
      "TERRA documentation for the 089 gripper evaluation: offline scoring commands, data and license boundaries, failure modes, and BibTeX citation. No VLA inference.",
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
    title: "Documentation & reproducibility · TERRA",
    description:
      "TERRA documentation for the 089 gripper evaluation: offline scoring commands, data and license boundaries, failure modes, and BibTeX citation. No VLA inference.",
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
