"use client";

import { productData } from "@/components/blocks/pricing-i18n";
import MobilePayPalCheckout from "@/components/pricing/mobile-paypal-checkout";
import { WaffoPricingCheckout } from "@/components/waffo/waffo-pricing-checkout";
import { getWaffoBusinessProductId } from "@/lib/waffo-pricing";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAppContext } from "@/contexts/app";
import { collectDeviceInfo } from "@/lib/device-info";
import { getClientBrowserFingerprint } from "@/lib/guest-client";
import { recoverCheckoutAttempt } from "@/lib/payment/checkout-recovery-client";
import { buildCheckoutExitReturnUrl } from "@/lib/payment/checkout-exit-return";
import {
  isStripeCheckoutAllowedForInterval,
  PAYPAL_CHECKOUT_ENABLED,
  STRIPE_CHECKOUT_ENABLED,
  WAFFO_CHECKOUT_ENABLED,
} from "@/lib/payment/provider-availability";
import {
  fetchEdgeCountryCodeOnce,
  shouldDefaultToOneTimePricing,
} from "@/lib/pricing-region";
import { isDownloadGatePricingContext } from "@/lib/music-audio-fallback";
import {
  ArrowRight,
  Check,
  ChevronDown,
  CreditCard,
  Gem,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
  WalletCards,
} from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import {
  type ComponentType,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";

type PurchaseType = "subscription" | "one-time";
type SubscriptionPeriod = "monthly" | "yearly";
type PricingGroup = SubscriptionPeriod | "one-time";

type PricingProduct = {
  product_id: string;
  product_name: string;
  amount: number;
  currency: string;
  credits: number;
  valid_months: number | null;
  interval: string;
  is_free?: boolean;
  is_featured?: boolean;
  is_slider?: boolean;
  enabled?: boolean;
  available?: boolean;
  eligible?: boolean;
};

type LocalizedPlan = {
  group?: string;
  title?: string;
  description?: string;
  features_title?: string;
  features?: string[];
};

type MobilePayPalProps = {
  productId: string;
  mode: "order" | "subscription";
  locale: string;
  isAuthenticated: boolean;
  onRequireLogin: () => void;
  walletLabel: string;
  variant?: "full" | "wallet-only";
  amountMinor?: number;
  currency?: string;
  pricingGroup?: string;
  productName?: string;
  credits?: number;
  interval?: string;
  validMonths?: number | null;
};

const PayPalCheckout =
  MobilePayPalCheckout as ComponentType<MobilePayPalProps>;
const CATALOG = productData as unknown as Record<
  PricingGroup,
  readonly PricingProduct[]
>;
const DEFAULT_PURCHASE_TYPE: PurchaseType = "one-time";
const DEFAULT_SUBSCRIPTION_PERIOD: SubscriptionPeriod = "monthly";

function eligibleProducts(group: PricingGroup) {
  return (CATALOG[group] || []).filter(
    (product) =>
      product.amount > 0 &&
      !product.is_free &&
      product.enabled !== false &&
      product.available !== false &&
      product.eligible !== false,
  );
}

function defaultPlanIndex(products: readonly PricingProduct[]) {
  const starterPackIndex = products.findIndex((product) => product.product_id === "starter_pack");
  if (starterPackIndex >= 0) return starterPackIndex;
  const liteMonthlyIndex = products.findIndex((product) => product.product_id === "lite_monthly");
  if (liteMonthlyIndex >= 0) return liteMonthlyIndex;
  const featuredIndex = products.findIndex((product) => product.is_featured);
  return featuredIndex >= 0 ? featuredIndex : 0;
}

function formatAmount(product: PricingProduct, locale: string, amount = product.amount) {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: product.currency.toUpperCase(),
    minimumFractionDigits: 2,
  }).format(amount / 100);
}

function createAttemptId() {
  return (
    globalThis.crypto?.randomUUID?.() ||
    `mobile_${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}`
  );
}

async function startStripeCheckout(
  product: PricingProduct,
  locale: string,
  analyticsContext?: Record<string, unknown>,
) {
  const checkoutAttemptId = createAttemptId();
  const exitProductId = product.is_slider
    ? `${product.product_id}_${product.amount}`
    : product.product_id;
  const cancelUrl = buildCheckoutExitReturnUrl({
    currentUrl: window.location.href,
    checkoutAttemptId,
    productId: exitProductId,
    provider: "stripe",
  });

  let response: Response;
  const browserFp = getClientBrowserFingerprint();
  try {
    response = await fetch("/api/checkout", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(browserFp ? { "x-guest-browser-fp": browserFp } : {}),
      },
      body: JSON.stringify({
        ...product,
        locale,
        device_info: collectDeviceInfo(),
        browser_fp: browserFp || undefined,
        cancel_url: cancelUrl,
        checkout_attempt_id: checkoutAttemptId,
        analytics_context: analyticsContext,
      }),
    });
  } catch (error) {
    const recovered = await recoverCheckoutAttempt({
      checkoutAttemptId,
      provider: "stripe",
      productId: product.product_id,
    });
    if (!recovered?.checkout_url) throw error;
    return recovered.checkout_url;
  }

  let payload: {
    code?: number;
    message?: string;
    data?: { checkout_url?: string };
  };
  try {
    payload = await response.json();
  } catch (error) {
    const recovered = await recoverCheckoutAttempt({
      checkoutAttemptId,
      provider: "stripe",
      productId: product.product_id,
    });
    if (!recovered?.checkout_url) throw error;
    return recovered.checkout_url;
  }

  if (!response.ok || payload.code !== 0 || !payload.data?.checkout_url) {
    throw new Error(payload.message || "Checkout failed");
  }
  return payload.data.checkout_url;
}

export default function MobileStarterPricingModal({ initialOneTime }: { initialOneTime?: boolean }) {
  const appContext = useAppContext();
  const {
    showPricingModal,
    setShowPricingModal,
    user,
  } = appContext;
  const loginContext = appContext as typeof appContext & {
    openSignModal?: () => void;
    setShowSignModal?: (open: boolean) => void;
    pricingModalContext?: Record<string, unknown>;
  };
  const locale = useLocale();
  const t = useTranslations("mobile_starter_pricing_modal");
  const pricing = useTranslations("pricing");
  const uploadT = useTranslations("upload");
  const signT = useTranslations("sign_modal");
  const isDownloadGate = isDownloadGatePricingContext(
    loginContext.pricingModalContext,
    appContext.pricingModalReason,
  );
  const [purchaseType, setPurchaseType] = useState<PurchaseType>(
    DEFAULT_PURCHASE_TYPE,
  );
  const [subscriptionPeriod, setSubscriptionPeriod] =
    useState<SubscriptionPeriod>(DEFAULT_SUBSCRIPTION_PERIOD);
  const [selectedPlanIndex, setSelectedPlanIndex] = useState(() =>
    defaultPlanIndex(eligibleProducts(DEFAULT_PURCHASE_TYPE === "one-time" ? "one-time" : DEFAULT_SUBSCRIPTION_PERIOD)),
  );
  const [isLoading, setIsLoading] = useState(false);
  const [waffoBusy, setWaffoBusy] = useState(false);
  const [ctaHighlighted, setCtaHighlighted] = useState(false);
  const [showPayPal, setShowPayPal] = useState(false);
  const [detectedCountryCode, setDetectedCountryCode] = useState<string | null>(
    null,
  );
  const hasUserSelectedRef = useRef(false);
  const stripeRedirectPendingRef = useRef(false);
  const checkoutInFlightRef = useRef(false);
  const checkoutFooterRef = useRef<HTMLElement | null>(null);
  const highlightTimerRef = useRef<number | null>(null);
  const effectiveCountryCode = user?.country_code || detectedCountryCode;

  useEffect(() => {
    if (
      !showPricingModal ||
      user?.country_code ||
      shouldDefaultToOneTimePricing(locale, null)
    ) {
      return;
    }
    let cancelled = false;
    fetchEdgeCountryCodeOnce().then((code) => {
      if (!cancelled && code) {
        setDetectedCountryCode(code);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [locale, showPricingModal, user?.country_code]);

  const applyRegionalDefault = useCallback(() => {
    if (initialOneTime === false) {
      setPurchaseType("subscription");
      setSubscriptionPeriod(DEFAULT_SUBSCRIPTION_PERIOD);
      setSelectedPlanIndex(
        defaultPlanIndex(eligibleProducts(DEFAULT_SUBSCRIPTION_PERIOD)),
      );
    } else {
      setPurchaseType("one-time");
      setSubscriptionPeriod(DEFAULT_SUBSCRIPTION_PERIOD);
      const packs = eligibleProducts("one-time");
      setSelectedPlanIndex(defaultPlanIndex(packs));
    }
  }, [initialOneTime]);

  useEffect(() => {
    if (!showPricingModal || hasUserSelectedRef.current) return;
    applyRegionalDefault();
  }, [applyRegionalDefault, showPricingModal]);

  const activeGroup: PricingGroup =
    purchaseType === "one-time" ? "one-time" : subscriptionPeriod;
  const products = useMemo(() => eligibleProducts(activeGroup), [activeGroup]);
  const safeSelectedPlanIndex = Math.min(
    selectedPlanIndex,
    Math.max(products.length - 1, 0),
  );
  const selectedProduct = products[safeSelectedPlanIndex];

  const localizedPlans = useMemo(() => {
    const rawPlans = pricing.raw("plans");
    return Array.isArray(rawPlans)
      ? (rawPlans as LocalizedPlan[]).filter(
          (plan) => plan.group === activeGroup,
        )
      : [];
  }, [activeGroup, pricing]);

  const selectedLocalizedPlan = useMemo(() => {
    if (!selectedProduct) return undefined;
    const sourceIndex = (CATALOG[activeGroup] || []).findIndex(
      (product) => product.product_id === selectedProduct.product_id,
    );
    return localizedPlans[sourceIndex] || localizedPlans[safeSelectedPlanIndex];
  }, [
    activeGroup,
    localizedPlans,
    safeSelectedPlanIndex,
    selectedProduct,
  ]);

  const displayedAmount =
    selectedProduct && activeGroup === "yearly"
      ? selectedProduct.amount / 12
      : selectedProduct?.amount || 0;
  const actualCharge = selectedProduct
    ? formatAmount(selectedProduct, locale)
    : "";
  const displayedPrice = selectedProduct
    ? formatAmount(selectedProduct, locale, displayedAmount)
    : "";

  const requireLogin = useCallback(() => {
    if (loginContext.openSignModal) {
      loginContext.openSignModal();
      return;
    }
    loginContext.setShowSignModal?.(true);
  }, [loginContext]);

  const resetCheckoutState = useCallback(() => {
    stripeRedirectPendingRef.current = false;
    checkoutInFlightRef.current = false;
    setIsLoading(false);
  }, []);

  useEffect(() => {
    const handlePageShow = () => resetCheckoutState();
    const handleVisibility = () => {
      if (document.visibilityState === "visible") resetCheckoutState();
    };
    window.addEventListener("pageshow", handlePageShow);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.removeEventListener("pageshow", handlePageShow);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [resetCheckoutState]);

  const handleOpenChange = useCallback(
    (open: boolean) => {
      setShowPricingModal(open);
      if (!open) {
        hasUserSelectedRef.current = false;
        applyRegionalDefault();
        setShowPayPal(false);
        resetCheckoutState();
      }
    },
    [applyRegionalDefault, resetCheckoutState, setShowPricingModal],
  );

  const selectPurchaseType = (type: PurchaseType) => {
    hasUserSelectedRef.current = true;
    const group =
      type === "one-time" ? "one-time" : DEFAULT_SUBSCRIPTION_PERIOD;
    setPurchaseType(type);
    setSelectedPlanIndex(defaultPlanIndex(eligibleProducts(group)));
    setShowPayPal(false);
  };

  const selectSubscriptionPeriod = (period: SubscriptionPeriod) => {
    hasUserSelectedRef.current = true;
    setSubscriptionPeriod(period);
    setSelectedPlanIndex(defaultPlanIndex(eligibleProducts(period)));
    setShowPayPal(false);
  };

  const handleStripeCheckout = async () => {
    // Allow direct guest Stripe checkout (1-tap Apple Pay / Google Pay / Card) without forced login.
    if (!selectedProduct || isLoading || checkoutInFlightRef.current) return;
    checkoutInFlightRef.current = true;
    let redirectStarted = false;
    setIsLoading(true);
    try {
      const checkoutUrl = await startStripeCheckout(
        selectedProduct,
        locale,
        loginContext.pricingModalContext,
      );
      stripeRedirectPendingRef.current = true;
      redirectStarted = true;
      window.location.assign(checkoutUrl);
    } catch (error) {
      console.error("[Mobile Pricing] Stripe checkout failed", error);
      toast.error(<span>{t("checkout_failed")}</span>);
    } finally {
      if (!redirectStarted) {
        stripeRedirectPendingRef.current = false;
        checkoutInFlightRef.current = false;
        setIsLoading(false);
      }
    }
  };

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  const triggerPrimaryCheckout = () => {
    // Guide users who tap the Selected Plan / Credits info cards down to the sticky checkout
    // CTA instead of immediately hijacking them to Stripe checkout (Clarity accidental-bounce fix).
    checkoutFooterRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
    const primaryBtn = checkoutFooterRef.current?.querySelector<HTMLButtonElement>(
      "button:not(:disabled)",
    );
    primaryBtn?.focus({ preventScroll: true });
    setCtaHighlighted(true);
    if (highlightTimerRef.current !== null) {
      window.clearTimeout(highlightTimerRef.current);
    }
    highlightTimerRef.current = window.setTimeout(() => {
      setCtaHighlighted(false);
      highlightTimerRef.current = null;
    }, 900);
  };

  if (!selectedProduct) return null;

  const allowStripeForSelected = isStripeCheckoutAllowedForInterval(
    selectedProduct.interval,
  );

  const selectedTitle =
    selectedLocalizedPlan?.title || selectedProduct.product_name;
  const features = Array.isArray(selectedLocalizedPlan?.features)
    ? selectedLocalizedPlan.features
    : [];
  const paypalMode =
    activeGroup === "one-time" ? "order" : "subscription";

  return (
    <Dialog open={showPricingModal} onOpenChange={handleOpenChange}>
      <DialogContent
        overlayClassName="!z-[9999]"
        dir={locale.startsWith("ar") ? "rtl" : "ltr"}
        className="!z-[10000] bottom-0 top-auto h-[92dvh] max-h-[92dvh] w-full max-w-[680px] translate-y-0 gap-0 overflow-hidden rounded-b-none rounded-t-[30px] border border-b-0 border-white/15 bg-[#101014] p-0 font-sans text-white shadow-[0_30px_100px_rgba(0,0,0,0.78)] focus:outline-none data-[state=open]:slide-in-from-bottom-6 data-[state=open]:zoom-in-100 [@media(max-height:720px)]:h-[100dvh] [@media(max-height:720px)]:max-h-[100dvh] [@media(max-height:720px)]:rounded-t-none [&>button]:right-4 [&>button]:top-5 [&>button]:z-30 [&>button]:inline-flex [&>button]:h-11 [&>button]:w-11 [&>button]:items-center [&>button]:justify-center [&>button]:rounded-full [&>button]:bg-white/[0.08] [&>button]:text-white [&>button]:opacity-100"
      >
        <div className="relative z-10 flex h-full min-h-0 flex-col overflow-hidden">
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-5 pt-7 min-[390px]:px-5">
            <DialogHeader className="space-y-1.5 pr-11 text-start">
              <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.16em] text-fuchsia-300 [@media(max-height:720px)]:hidden">
                {isDownloadGate ? (
                  <Lock aria-hidden="true" className="h-4 w-4 text-amber-300" />
                ) : (
                  <Sparkles aria-hidden="true" className="h-4 w-4" />
                )}
                <span>
                  {isDownloadGate ? signT("feature_commercial") : t("choose_title")}
                </span>
              </div>
              <DialogTitle className="text-[22px] font-black leading-tight tracking-tight text-white">
                <span>
                  {isDownloadGate
                    ? `${uploadT("generation_progress.download_music")} · ${signT("feature_downloads")}`
                    : t("payment_title")}
                </span>
              </DialogTitle>
              <DialogDescription className="sr-only">
                <span>{t("choose_description")}</span>
              </DialogDescription>
            </DialogHeader>

            <section className="mt-4 [@media(max-height:720px)]:mt-2" aria-label={t("purchase_type")}>
              <span className="mb-2 block text-[10px] font-black uppercase tracking-[0.16em] text-zinc-500">
                {t("purchase_type")}
              </span>
              <div className="grid grid-cols-2 rounded-xl border border-white/10 bg-black/30 p-1">
                <button
                  aria-pressed={purchaseType === "subscription"}
                  className={`min-h-10 rounded-lg px-2 text-xs font-black ${purchaseType === "subscription" ? "bg-white text-black" : "text-zinc-400"}`}
                  onClick={() => selectPurchaseType("subscription")}
                  type="button"
                >
                  <span>{t("subscription_option")}</span>
                </button>
                <button
                  aria-pressed={purchaseType === "one-time"}
                  className={`min-h-10 rounded-lg px-2 text-xs font-black ${purchaseType === "one-time" ? "bg-white text-black" : "text-zinc-400"}`}
                  onClick={() => selectPurchaseType("one-time")}
                  type="button"
                >
                  <span>{t("one_time_option")}</span>
                </button>
              </div>
            </section>

            {purchaseType === "subscription" && (
              <section className="mt-3" aria-label={t("billing_period")}>
                <div className="grid grid-cols-2 rounded-xl border border-white/10 bg-white/[0.035] p-1">
                  {(["monthly", "yearly"] as const).map((period) => (
                    <button
                      aria-pressed={subscriptionPeriod === period}
                      className={`min-h-9 rounded-lg px-2 text-xs font-bold ${subscriptionPeriod === period ? "bg-white/[0.11] text-white" : "text-zinc-500"}`}
                      key={period}
                      onClick={() => selectSubscriptionPeriod(period)}
                      type="button"
                    >
                      <span>{t(period === "monthly" ? "billing_monthly" : "billing_yearly")}</span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            <section className="mt-4 [@media(max-height:720px)]:mt-2" aria-label={t("plan_selector_label")}>
              <div className="-mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {products.map((product, index) => {
                  const sourceIndex = (CATALOG[activeGroup] || []).findIndex(
                    (item) => item.product_id === product.product_id,
                  );
                  const localizedPlan =
                    localizedPlans[sourceIndex] || localizedPlans[index];
                  const isSelected = index === safeSelectedPlanIndex;
                  const chipAmount =
                    activeGroup === "yearly" ? product.amount / 12 : product.amount;
                  return (
                    <button
                      aria-pressed={isSelected}
                      className={`min-h-[66px] min-w-[132px] flex-1 snap-start rounded-xl border px-3 py-2.5 text-start [@media(max-height:720px)]:min-h-[54px] [@media(max-height:720px)]:py-2 ${isSelected ? "border-fuchsia-300/70 bg-fuchsia-400/[0.12]" : "border-white/10 bg-white/[0.025]"}`}
                      key={product.product_id}
                      onClick={() => {
                        hasUserSelectedRef.current = true;
                        setSelectedPlanIndex(index);
                        setShowPayPal(false);
                      }}
                      type="button"
                    >
                      <span className="block line-clamp-2 text-xs font-black leading-tight text-white">
                        {localizedPlan?.title || product.product_name}
                      </span>
                      <span className="mt-1 block text-[13px] font-black text-zinc-300" translate="no">
                        {formatAmount(product, locale, chipAmount)}
                        {activeGroup !== "one-time" ? t("per_month") : ""}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="mt-3 [@media(max-height:720px)]:mt-2">
              <button
                type="button"
                disabled={isLoading}
                onClick={triggerPrimaryCheckout}
                className="block w-full rounded-[20px] border border-white/12 bg-white/[0.055] p-4 text-start transition-colors hover:border-fuchsia-300/40 hover:bg-white/[0.08] active:scale-[0.99] disabled:opacity-60 [@media(max-height:720px)]:p-3"
              >
                <span className="block text-[10px] font-black uppercase tracking-[0.16em] text-zinc-500">
                  {t("selected_plan")}
                </span>
                <span className="mt-1 block truncate text-base font-black text-white">
                  {selectedTitle}
                </span>
                <div className="mt-3 flex flex-wrap items-end gap-x-2 [@media(max-height:720px)]:mt-2">
                  <span className="text-[34px] font-black leading-none tracking-[-0.04em] text-white" translate="no">
                    {displayedPrice}
                  </span>
                  <span className="text-sm font-bold text-zinc-400">
                    {activeGroup === "one-time" ? t("once") : t("per_month")}
                  </span>
                </div>
                <span className="mt-1.5 block text-xs font-bold text-zinc-400">
                  {t(
                    activeGroup === "monthly"
                      ? "charged_monthly"
                      : activeGroup === "yearly"
                        ? "charged_yearly"
                        : "charged_once",
                    { amount: actualCharge },
                  )}
                </span>
              </button>
            </section>

            <button
              type="button"
              disabled={isLoading}
              onClick={triggerPrimaryCheckout}
              className="mt-3 flex w-full items-center gap-3 rounded-2xl border border-fuchsia-300/25 bg-fuchsia-400/[0.10] px-3 py-3 text-start transition-colors hover:border-fuchsia-300/50 hover:bg-fuchsia-400/[0.16] active:scale-[0.99] disabled:opacity-60"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/[0.08] text-fuchsia-200">
                <Gem className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <span className="block text-[10px] font-bold uppercase tracking-wide text-zinc-400 [@media(max-height:720px)]:hidden">
                  {t("credits_label")}
                </span>
                <span className="text-sm font-black text-white" translate="no">
                  {selectedProduct.credits.toLocaleString(locale)}
                </span>
                <span className="ms-1 text-xs font-bold text-zinc-300">
                  {t("credits", { credits: "" }).trim()}
                </span>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-fuchsia-200/80" aria-hidden="true" />
            </button>

            {((allowStripeForSelected && WAFFO_CHECKOUT_ENABLED) || PAYPAL_CHECKOUT_ENABLED) && (
              <section className="mt-4">
                {allowStripeForSelected && WAFFO_CHECKOUT_ENABLED && (
                  <div className="mb-3">
                    <span className="mb-2 block text-[10px] font-black uppercase tracking-[0.16em] text-zinc-500">
                      {t("other_payment_methods")}
                    </span>
                    <Button
                      className="min-h-[46px] w-full whitespace-normal rounded-xl border border-white/18 bg-white/[0.06] px-3 text-sm font-bold text-white hover:bg-white/[0.12] disabled:opacity-60"
                      disabled={isLoading || waffoBusy}
                      onClick={handleStripeCheckout}
                      type="button"
                    >
                      <span aria-hidden="true">
                        {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                      </span>
                      {isLoading ? (
                        <span>{t("processing")}</span>
                      ) : (
                        <span translate="no">Apple Pay / Card</span>
                      )}
                      {!isLoading && <span translate="no">· {actualCharge}</span>}
                    </Button>
                  </div>
                )}
                {PAYPAL_CHECKOUT_ENABLED && (
                  <>
                    <span className="mb-2 block text-[10px] font-black uppercase tracking-[0.16em] text-zinc-500">
                      {t("other_payment_methods")}
                    </span>
                    <button
                      aria-expanded={showPayPal}
                      className="flex min-h-[52px] w-full items-center justify-between rounded-xl border border-white/12 bg-white/[0.045] px-3 text-start"
                      onClick={() => setShowPayPal((open) => !open)}
                      type="button"
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <WalletCards className="h-5 w-5 shrink-0 text-[#4da7ff]" />
                        <span className="truncate text-sm font-black text-white">
                          <span translate="no">PayPal</span>
                          <span className="font-bold text-zinc-500">
                            {" "} / <span translate="no">PayPal Credit</span>
                          </span>
                        </span>
                      </span>
                      <ChevronDown className={`h-4 w-4 shrink-0 text-zinc-500 ${showPayPal ? "rotate-180" : ""}`} />
                    </button>
                    {showPayPal && (
                      <div className="mt-3 rounded-xl border border-white/10 bg-white p-3 text-zinc-950">
                        <PayPalCheckout
                          amountMinor={selectedProduct.amount}
                          credits={selectedProduct.credits}
                          currency={selectedProduct.currency}
                          interval={selectedProduct.interval}
                          isAuthenticated={Boolean(user)}
                          locale={locale}
                          mode={paypalMode}
                          onRequireLogin={requireLogin}
                          pricingGroup={activeGroup}
                          productId={selectedProduct.product_id}
                          productName={selectedProduct.product_name}
                          validMonths={selectedProduct.valid_months}
                          variant="full"
                          walletLabel={t("pay_paypal")}
                        />
                      </div>
                    )}
                  </>
                )}
              </section>
            )}

            <section className="mt-4 rounded-[18px] border border-white/10 bg-white/[0.025] p-4">
              <span className="flex items-center gap-2 text-sm font-black text-white">
                <Check className="h-4 w-4 text-emerald-400" />
                <span>{selectedLocalizedPlan?.features_title || t("included_title")}</span>
              </span>
              {selectedLocalizedPlan?.description && (
                <p className="mt-2 text-xs leading-5 text-zinc-500">
                  <span>{selectedLocalizedPlan.description}</span>
                </p>
              )}
              {features.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {features.map((feature) => (
                    <li className="flex items-start gap-2 text-xs leading-5 text-zinc-400" key={feature}>
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              )}
              <Link
                className="mt-3 inline-flex min-h-10 items-center text-xs font-black text-fuchsia-300 underline-offset-4 hover:underline"
                href={locale === "en" ? "/pricing" : `/${locale}/pricing`}
                onClick={() => handleOpenChange(false)}
              >
                <span>{t("view_more_plans")}</span>
              </Link>
            </section>
          </div>

          {(allowStripeForSelected || WAFFO_CHECKOUT_ENABLED) && (
            <footer
              ref={checkoutFooterRef}
              className="shrink-0 border-t border-white/10 bg-[#101014]/95 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 shadow-[0_-16px_40px_rgba(0,0,0,0.46)] backdrop-blur-xl min-[390px]:px-5"
            >
              {WAFFO_CHECKOUT_ENABLED ? (
                <div className={ctaHighlighted ? "rounded-xl ring-4 ring-amber-400/80 transition-all" : "transition-all"}>
                  <WaffoPricingCheckout
                    productId={getWaffoBusinessProductId(selectedProduct.product_id, selectedProduct.amount)}
                    isAuthenticated={Boolean(user)}
                    onBusyChange={setWaffoBusy}
                    onRequireLogin={requireLogin}
                    label={`${t("checkout_cta")} · ${actualCharge}`}
                    loadingLabel={t("processing")}
                  />
                </div>
              ) : (
                <>
                  <Button
                    className={`min-h-[54px] w-full whitespace-normal rounded-xl border border-white bg-white px-3 font-mono text-sm font-black text-black hover:bg-zinc-200 disabled:opacity-60 transition-all ${
                      ctaHighlighted ? "ring-4 ring-amber-400/80 scale-[1.01]" : ""
                    }`}
                    disabled={isLoading}
                    onClick={handleStripeCheckout}
                    type="button"
                  >
                    <span aria-hidden="true">
                      {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                    </span>
                    <span>{isLoading ? t("processing") : `${t("checkout_cta")}`}</span>
                    {!isLoading && <span translate="no">· {actualCharge}</span>}
                  </Button>
                </>
              )}
              <div className="mt-1.5 flex items-center justify-center gap-1.5 text-center text-[10px] font-medium text-zinc-500">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>{t(activeGroup === "one-time" ? "secure_one_time" : "secure_subscription")}</span>
              </div>
            </footer>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
