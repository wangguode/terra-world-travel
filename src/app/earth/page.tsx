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
    images: [{ url: "/og/terra-089.jpg", width: 2880, height: 1900, alt: "TERRA Earth observations and robot evaluation" }],
  },
  twitter: { title, description, card: "summary_large_image", images: ["/og/terra-089.jpg"] },
};

export default function EarthPage() {
  return <EarthArchive />;
}
