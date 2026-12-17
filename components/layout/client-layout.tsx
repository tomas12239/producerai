"use client";

import { ReactNode } from "react";
import CookieConsentBanner from "@/components/cookie/cookie-consent";
import ConditionalAnalytics from "@/components/analytics/conditional-analytics";
import LanguageSwitcherPrompt from "@/components/locale/language-switcher-prompt";
import LyricsFallbackModal from "@/components/credits/lyrics-fallback-modal";
import { useCookieConsent } from "@/hooks/useCookieConsent";
import { useEffect } from "react";
import { useLocale } from "next-intl";
import { NewUserGiftModal } from "@/components/sign/new-user-gift-modal";
import { captureFirstTouchAttribution } from "@/lib/first-touch-attribution";
import { markProducerAppHydrated } from "@/lib/prehydration-checkout";
import PurchaseReturnTracker from "@/components/analytics/purchase-return-tracker";
import CheckoutExitOffer from "@/components/pricing/checkout-exit-offer";

interface ClientLayoutProps {
  children: ReactNode;
  isEuropeanCountry?: boolean;
}

export default function ClientLayout({
  children,
  isEuropeanCountry = false,
}: ClientLayoutProps) {
  const {
    hasConsent,
    canUseAnalytics,
    canUseMarketing,
    acceptAll,
    declineAll,
  } = useCookieConsent();
  const currentLocale = useLocale();
  const requiresAnalyticsConsent = isEuropeanCountry !== false;

  // Capture immutable first-touch attribution, including direct/referral visits.
  useEffect(() => {
    markProducerAppHydrated();
    try {
      captureFirstTouchAttribution();
    } catch {
      // Attribution must never block the page.
    }
  }, []);

  const handleAcceptAnalytics = () => {
    acceptAll();
  };

  const handleDeclineAnalytics = () => {
    declineAll();
  };

  return (
    <>
      {children}
      <CheckoutExitOffer />
      
      {/* Language Switcher Prompt */}
      {/* Language Switcher Prompt - suppress while GDPR cookie banner is visible */}

      {!(hasConsent === false && requiresAnalyticsConsent) && (

        <LanguageSwitcherPrompt currentLocale={currentLocale} />

      )}
      <LyricsFallbackModal />
      
      {/* Analytics - Always load, but adjust based on user consent */}
      <PurchaseReturnTracker />
      <ConditionalAnalytics
        canUseAnalytics={!requiresAnalyticsConsent || canUseAnalytics}
        canUseMarketing={requiresAnalyticsConsent && canUseMarketing}
      />
      <NewUserGiftModal />
      
      {/* Cookie Consent Banner - only show for European users */}
      {hasConsent === false && requiresAnalyticsConsent && (
        <CookieConsentBanner
          onAcceptAnalytics={handleAcceptAnalytics}
          onDeclineAnalytics={handleDeclineAnalytics}
        />
      )}
    </>
  );
}
