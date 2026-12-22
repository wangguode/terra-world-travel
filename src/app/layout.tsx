import type { Metadata, Viewport } from "next";
import "./globals.css";
import { LanguageProvider } from "@/lib/language-context";

// 全局 SEO 与 OpenGraph 基础元数据配置
export const metadata: Metadata = {
  metadataBase: new URL("https://terra.statementflow.win"),
  title: "TERRA · World Models & Spatial Intelligence",
  description:
    "Explore Earth through NASA imagery, then learn how world models predict change. Test two fixed motion rules against four real robot recordings.",
  alternates: {
    canonical: "/",
  },
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.png", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    title: "TERRA · World Models & Spatial Intelligence",
    description:
      "Explore Earth through NASA imagery, then learn how world models predict change. Test two fixed motion rules against four real robot recordings.",
    url: "https://terra.statementflow.win",
    siteName: "TERRA",
    type: "website",
    images: [
      {
        url: "/og/terra-089.jpg",
        width: 2880,
        height: 1900,
        alt: "TERRA interactive Earth, astronaut photos and robot motion evaluation",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "TERRA · World Models & Spatial Intelligence",
    description:
      "Explore Earth through NASA imagery, then learn how world models predict change. Test two fixed motion rules against four real robot recordings.",
    images: ["/og/terra-089.jpg"],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "TERRA",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f8fafc",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-[var(--bg-ground)] text-[var(--ink)]">
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
