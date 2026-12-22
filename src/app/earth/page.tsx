import type { Metadata } from "next";
import EarthClient from "./earth-client";

const title = "3D Earth flight · TERRA archive";
const description =
  "Archive viewer: MapLibre satellite imagery and elevation tiles. This flight is not neural video generation. Return to the 089 gripper evaluation from the archive banner.";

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
    images: [{ url: "/og/terra-089.jpg", width: 2880, height: 1900, alt: "TERRA evaluation" }],
  },
  twitter: { title, description, card: "summary_large_image", images: ["/og/terra-089.jpg"] },
};

export default function EarthPage() {
  return <EarthClient />;
}
