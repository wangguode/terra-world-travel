"use client";

import { SiteFooter } from "@/components/site-footer";

export function AppleFooter({
  omitRollouts = false,
}: {
  omitRollouts?: boolean;
}) {
  return <SiteFooter omitRollouts={omitRollouts} />;
}
