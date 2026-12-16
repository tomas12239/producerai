"use client";

import {
  PayPalPricingCheckout,
  PayPalPricingProvider,
} from "@/components/paypal/paypal-pricing-checkout";
import {
  trackAnalyticsEvent,
  type CheckoutAnalyticsContext,
} from "@/lib/analytics";

export default function MobilePayPalCheckout({
  productId,
  mode,
  locale,
  isAuthenticated,
  onRequireLogin,
  walletLabel,
  variant = "wallet-only",
  analyticsContext,
  amountMinor,
  currency,
  pricingGroup,
}: {
  productId: string;
  mode: "order" | "subscription";
  locale: string;
  isAuthenticated: boolean;
  onRequireLogin: () => void;
  walletLabel: string;
  variant?: "wallet-only";
  analyticsContext?: CheckoutAnalyticsContext;
  amountMinor?: number;
  currency?: string;
  pricingGroup?: string;
}) {
  if (!isAuthenticated) {
    return (
      <button
        type="button"
        onClick={() => {
          trackAnalyticsEvent("PaymentButtonClicked", {
            ...analyticsContext,
            pricing_group: pricingGroup,
            product_id: productId,
            payment_method: "paypal_login_gate",
            provider: "paypal",
            is_authenticated: false,
          });
          onRequireLogin();
        }}
        className="min-h-[54px] w-full rounded-2xl border border-white/15 bg-white/[0.06] px-4 py-3 font-mono text-base font-bold text-white"
      >
        <span>{walletLabel}</span>
      </button>
    );
  }

  return (
    <PayPalPricingProvider mode={mode} locale={locale}>
      <PayPalPricingCheckout
        mode={mode}
        productId={productId}
        locale={locale}
        isAuthenticated={isAuthenticated}
        onRequireLogin={onRequireLogin}
        variant={variant}
        walletLabel={walletLabel}
        analyticsContext={analyticsContext}
        amountMinor={amountMinor}
        currency={currency}
        pricingGroup={pricingGroup}
      />
    </PayPalPricingProvider>
  );
}
