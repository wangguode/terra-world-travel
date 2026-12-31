import type { Metadata, Viewport } from "next";
import "./globals.css";
import { LanguageProvider } from "@/lib/language-context";

// 全局 SEO 与 OpenGraph 基础元数据配置
export const metadata: Metadata = {
  metadataBase: new URL("https://terra.statementflow.win"),
  title: "TERRA · World Models & Spatial Intelligence",
  description:
    "Explore NASA imagery, change a launch angle in a physics simulation, then test motion predictions against four real robot recordings.",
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
      "Explore NASA imagery, change a launch angle in a physics simulation, then test motion predictions against four real robot recordings.",
    url: "https://terra.statementflow.win",
    siteName: "TERRA",
    type: "website",
    images: [
      {
        url: "/og/terra-og.jpg",
        width: 1200,
        height: 630,
        alt: "TERRA interactive Earth, astronaut photos and robot motion evaluation",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "TERRA · World Models & Spatial Intelligence",
    description:
      "Explore NASA imagery, change a launch angle in a physics simulation, then test motion predictions against four real robot recordings.",
    images: ["/og/terra-og.jpg"],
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

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      name: "TERRA",
      url: "https://terra.statementflow.win/",
      description:
        "World Models and Spatial Intelligence research showcase. Experiment 089 is the primary result.",
      publisher: { "@id": "https://terra.statementflow.win/#author" },
    },
    {
      "@type": "Person",
      "@id": "https://terra.statementflow.win/#author",
      name: "Wang Guo",
      url: "https://github.com/wangguode",
      sameAs: ["https://github.com/wangguode", "https://dev.to/wangguode"],
    },
    {
      "@type": "SoftwareSourceCode",
      name: "TERRA",
      codeRepository: "https://github.com/wangguode/terra-world-travel",
      url: "https://terra.statementflow.win/",
      license: "https://opensource.org/licenses/MIT",
      programmingLanguage: ["TypeScript", "JavaScript"],
      author: { "@id": "https://terra.statementflow.win/#author" },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-[var(--bg-ground)] text-[var(--ink)]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
          }}
        />
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
