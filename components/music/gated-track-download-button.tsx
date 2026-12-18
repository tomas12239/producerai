"use client";

import { Download, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppContext } from "@/contexts/app";
import { canDownloadGeneratedMusic } from "@/lib/music-download-gate";
import { trackAnalyticsEvent } from "@/lib/analytics";

interface GatedTrackDownloadButtonProps {
  href: string;
  label: string;
  tool: string;
  className?: string;
}

export function GatedTrackDownloadButton({
  href,
  label,
  tool,
  className = "min-h-11 w-full",
}: GatedTrackDownloadButtonProps) {
  const { user, openPricingModal } = useAppContext();
  const canDownload = canDownloadGeneratedMusic(user);

  if (canDownload) {
    return (
      <Button asChild variant="secondary" className={className}>
        <a href={href} download>
          <Download className="mr-2 size-4" />
          <span>{label}</span>
        </a>
      </Button>
    );
  }

  return (
    <Button
      type="button"
      variant="secondary"
      className={className}
      onClick={() => {
        const source = `${tool}_download_gate`;
        trackAnalyticsEvent("PricingEntryClicked", {
          source,
          tool,
          pricing_surface: "modal",
        });
        openPricingModal(source, {
          reason: "download_requires_paid",
          tool,
        });
      }}
    >
      <Lock className="mr-2 size-4" />
      <span>{label}</span>
    </Button>
  );
}
