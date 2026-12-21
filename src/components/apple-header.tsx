"use client";

import { SiteHeader } from "@/components/site-header";

interface AppleHeaderProps {
  onOpenCopilot: () => void;
  variant?: "overlay" | "solid";
  snowMode?: boolean;
  onToggleSnow?: () => void;
}

export function AppleHeader({
  onOpenCopilot,
  variant = "solid",
}: AppleHeaderProps) {
  return <SiteHeader variant={variant} onOpenCopilot={onOpenCopilot} />;
}
