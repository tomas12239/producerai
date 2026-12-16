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
import { useAppContext } from "@/contexts/app";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useTranslations } from "next-intl";
import PricingI18n from "@/components/blocks/pricing-i18n";
import { preloadPayPalCardFields } from "@/components/paypal/paypal-sdk-provider";
import { trackAnalyticsEvent } from "@/lib/analytics";
import { PAYPAL_CHECKOUT_ENABLED } from "@/lib/payment/provider-availability";

export default function PricingModal() {
  const t = useTranslations();
  const {
    showPricingModal,
    setShowPricingModal,
    pricingModalContext,
    setPricingModalContext,
    setPricingModalReason,
    user,
  } = useAppContext();
  const isDesktop = useMediaQuery("(min-width: 768px)");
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
          translate="no"
          className="notranslate max-w-[94vw] lg:max-w-[920px] xl:max-w-[980px] max-h-[90vh] overflow-y-auto p-5 bg-background border-border !z-[9999]"
        >
          <DialogHeader className="mb-0 pb-0 relative z-[10000]">
            <DialogTitle className="text-center text-lg mb-2 text-foreground">
              <span>{t("upload.paywall_title")}</span>
            </DialogTitle>
          </DialogHeader>
          <div className="pricing-modal-compact relative z-[10000]">
            <PricingI18n variant="modal" />
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer open={showPricingModal} onOpenChange={handleOpenChange}>
      <DrawerContent
        translate="no"
        className="notranslate max-h-[95vh] bg-background border-border"
      >
        <DrawerHeader className="px-6 pb-2 pt-6 text-left">
          <DrawerTitle className="text-center text-3xl font-bold leading-tight text-foreground">
            <span>{t("header.get_more_credits_title")}</span>
          </DrawerTitle>
        </DrawerHeader>
        <div className="max-h-[74vh] overflow-y-auto px-6">
          <PricingI18n variant="modal" />
        </div>
        <DrawerFooter className="pt-4">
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
