import type { Metadata } from "next";
import EarthArchive from "../earth-archive";

const title = "Explore Earth · TERRA";
const description =
  "Explore six locations with satellite imagery, terrain and estimated city building heights. These are mapped observations, not live imagery or predictions.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/earth" },
  openGraph: {
    title,
    description,
    url: "/earth",
    siteName: "TERRA",
    type: "website",
    images: [{ url: "/og/terra-og.jpg", width: 1200, height: 630, alt: "TERRA Earth observations and robot evaluation" }],
  },
  twitter: { title, description, card: "summary_large_image", images: ["/og/terra-og.jpg"] },
};

export default function EarthPage() {
  return (
    <>
      <link rel="preconnect" href="https://server.arcgisonline.com" crossOrigin="anonymous" />
      <link rel="preconnect" href="https://tiles.mapterhorn.com" crossOrigin="anonymous" />
      <EarthArchive />
    </>
  );
}
