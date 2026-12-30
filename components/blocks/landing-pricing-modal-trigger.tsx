"use client";

import { useEffect, useRef, useState } from "react";
import LoginUpgradeOfferModal from "@/components/pricing/login-upgrade-offer-modal";
import { useAppContext } from "@/contexts/app";

const SHOW_IDLE_DELAY_MS = 18_000;

export default function LandingPricingModalTrigger() {
  const { user, openPricingModal, showPricingModal, showSignModal } = useAppContext();
  const [showUpgradeOffer, setShowUpgradeOffer] = useState(false);
  const hasInteractedRef = useRef(false);
  const STORAGE_KEY = "producer_ai_login_upgrade_offer_last_shown";
  const COOL_DOWN_MS = 2 * 60 * 60 * 1000; // 2 hours

  useEffect(() => {
    const markInteracted = (event: Event) => {
      const target = event.target as HTMLElement | null;
      if (!target || target.closest("main")) {
        hasInteractedRef.current = true;
      }
    };
    window.addEventListener("input", markInteracted, true);
    window.addEventListener("pointerdown", markInteracted, true);
    return () => {
      window.removeEventListener("input", markInteracted, true);
      window.removeEventListener("pointerdown", markInteracted, true);
    };
  }, []);

  useEffect(() => {
    if (!user || showPricingModal || showSignModal) return;

    // Never full-screen interrupt anonymous guest visitors on landing before they try the studio.
    if (user.signin_type === "guest") return;

    // Paid gating must use is_recharged. Free trial credits can make is_pro true.
    const isPaidUser = Boolean(user.credits?.is_recharged);
    if (isPaidUser) return;

    // Do not interrupt newly signed-in users who still have enough free credits
    // to create their first song before they experience the product.
    const remainingCredits = Number(user.credits?.left_credits ?? 0);
    if (remainingCredits >= 10) return;

    const now = Date.now();
    try {
      const lastShown = localStorage.getItem(STORAGE_KEY);
      const lastShownTs = lastShown ? Number(lastShown) : 0;
      if (Number.isFinite(lastShownTs) && now - lastShownTs < COOL_DOWN_MS) {
        return;
      }
    } catch {
      // Ignore storage failures and continue with the offer.
    }

    // Never ambush returning 0-credit users at 0ms before they interact; only show after idle.
    const timer = window.setTimeout(() => {
      if (hasInteractedRef.current) return;
      setShowUpgradeOffer(true);
      try {
        localStorage.setItem(STORAGE_KEY, String(Date.now()));
      } catch {
        // Ignore storage failures.
      }
    }, SHOW_IDLE_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [showPricingModal, showSignModal, user]);

  return (
    <LoginUpgradeOfferModal
      open={showUpgradeOffer}
      user={user}
      onOpenChange={setShowUpgradeOffer}
      onUpgrade={() => {
        setShowUpgradeOffer(false);
        openPricingModal("login_upgrade_offer", {
          reason: "post_login_offer",
          tool: "music_generator",
        });
      }}
    />
  );
}
