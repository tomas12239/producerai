"use client";

import { useState } from "react";
import { useAppContext } from "@/contexts/app";
import { isDownloadGatePricingContext } from "@/lib/music-audio-fallback";
import { WAFFO_CHECKOUT_ENABLED } from "@/lib/payment/provider-availability";
import DownloadCheckout from "./download-checkout";
import PricingModal from "@/components/pricing/modal";
import MobileStarterPricingModal from "@/components/pricing/mobile-starter-pricing-modal";
import { useMediaQuery } from "@/hooks/useMediaQuery";

export default function ResponsivePricingModal() {
  const { showPricingModal, pricingModalContext, pricingModalReason } = useAppContext();
  if (!showPricingModal) return null;
  return <OpenPricing download={WAFFO_CHECKOUT_ENABLED && isDownloadGatePricingContext(pricingModalContext, pricingModalReason)} />;
}

function OpenPricing({ download }: { download: boolean }) {
  const [oneTime, setOneTime] = useState<boolean>();
  const isDesktop = useMediaQuery("(min-width: 768px)");

  if (download && oneTime === undefined) return <DownloadCheckout onMore={setOneTime} />;
  return isDesktop ? <PricingModal initialOneTime={oneTime} /> : <MobileStarterPricingModal initialOneTime={oneTime} />;
}
