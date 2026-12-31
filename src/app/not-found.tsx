import type { Metadata } from "next";
import { NotFoundView } from "@/components/not-found-view";

export const metadata: Metadata = {
  title: "Page not found · TERRA",
  description: "This path is not a published TERRA page. Return home or open the 089 replay.",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return <NotFoundView />;
}
