"use client";

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Lock } from "lucide-react";
import { useAppContext } from "@/contexts/app";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useTranslations } from "next-intl";
import PricingI18n from "@/components/blocks/pricing-i18n";
import { preloadPayPalCardFields } from "@/components/paypal/paypal-sdk-provider";
import { trackAnalyticsEvent } from "@/lib/analytics";
import { isDownloadGatePricingContext } from "@/lib/music-audio-fallback";
import { PAYPAL_CHECKOUT_ENABLED } from "@/lib/payment/provider-availability";

export default function PricingModal({ initialOneTime }: { initialOneTime?: boolean }) {
  const t = useTranslations();
  const {
    showPricingModal,
    setShowPricingModal,
    pricingModalContext,
    setPricingModalContext,
    pricingModalReason,
    setPricingModalReason,
    user,
  } = useAppContext();
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const isDownloadGate = isDownloadGatePricingContext(pricingModalContext, pricingModalReason);
  const viewedRef = React.useRef(false);

  React.useEffect(() => {
    if (!PAYPAL_CHECKOUT_ENABLED || !user) return;
    void preloadPayPalCardFields().catch(() => {
      // The visible checkout keeps its existing error handling and can retry.
    });
  }, [user]);

  React.useEffect(() => {
    if (showPricingModal && !viewedRef.current) {
      viewedRef.current = true;
      trackAnalyticsEvent("PricingModalViewed", {
        ...pricingModalContext,
        modal_variant:
          pricingModalContext?.modal_variant ||
          (pricingModalContext?.reason === "insufficient_credits"
            ? "insufficient_credits"
            : "upgrade"),
      });
    }
    if (!showPricingModal) viewedRef.current = false;
  }, [pricingModalContext, showPricingModal]);

  const handleOpenChange = (open: boolean) => {
    if (!open && showPricingModal) {
      trackAnalyticsEvent("PricingModalClosed", pricingModalContext || {});
    }
    setShowPricingModal(open);
    if (!open) {
      setPricingModalReason(null);
      setPricingModalContext(null);
    }
  };

  if (isDesktop) {
    return (
      <Dialog open={showPricingModal} onOpenChange={handleOpenChange} modal={true}>
        <DialogContent
          overlayClassName="!z-[9999]"
          translate="no"
          className="notranslate max-w-[94vw] lg:max-w-[920px] xl:max-w-[980px] max-h-[90vh] overflow-y-auto p-5 bg-background border-border !z-[10000]"
        >
          <DialogHeader className="mb-0 pb-0 relative z-[10000] pointer-events-none select-none">
            <DialogTitle className="text-center text-lg mb-1 text-foreground flex items-center justify-center gap-2">
              {isDownloadGate ? (
                <>
                  <Lock className="h-4 w-4 text-amber-400 shrink-0" aria-hidden="true" />
                  <span>{t("upload.generation_progress.download_music")} · {t("sign_modal.feature_downloads")}</span>
                </>
              ) : (
                <span>{t("upload.paywall_title")}</span>
              )}
            </DialogTitle>
            {isDownloadGate && (
              <p className="text-center text-xs text-amber-200/80 mb-2">
                {t("sign_modal.feature_commercial")}
              </p>
            )}
          </DialogHeader>
          <div className="pricing-modal-compact relative z-[10000]">
            <PricingI18n variant="modal" initialOneTime={initialOneTime} />
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer open={showPricingModal} onOpenChange={handleOpenChange} repositionInputs={false}>
      <DrawerContent
        translate="no"
        className="notranslate max-h-[95vh] bg-background border-border"
      >
        <DrawerHeader className="px-6 pb-2 pt-6 text-left">
          <DrawerTitle className="text-center text-2xl font-bold leading-tight text-foreground">
            <span>
              {isDownloadGate
                ? `${t("upload.generation_progress.download_music")} · ${t("sign_modal.feature_downloads")}`
                : t("header.get_more_credits_title")}
            </span>
          </DrawerTitle>
        </DrawerHeader>
        <div
          data-vaul-no-drag=""
          className="max-h-[74vh] overflow-y-auto px-6 touch-manipulation"
        >
          <PricingI18n variant="modal" initialOneTime={initialOneTime} />
        </div>
        <DrawerFooter data-vaul-no-drag="" className="pt-4 touch-manipulation">
          <DrawerClose asChild>
            <Button variant="outline">
              <span>{t("sign_modal.close_title")}</span>
            </Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
