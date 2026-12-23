"use client";

import { useAppContext } from "@/contexts/app";
import { rememberPendingWaffoReturn } from "@/lib/payment/waffo-return";
import { ArrowRight, Loader, Lock } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { collectDeviceInfo } from "@/lib/device-info";
import { trackAnalyticsEvent } from "@/lib/analytics";
import { getClientBrowserFingerprint } from "@/lib/guest-client";
import { createProviderCheckoutAttemptId } from "@/lib/payment/checkout-exit-return";
import {
  buildPrehydrationCheckoutKey,
  consumePendingPrehydrationCheckout,
} from "@/lib/prehydration-checkout";
import {
  getPaymentRequestId,
  reportPaymentError,
} from "@/lib/payment/payment-error-client";

export function WaffoPricingCheckout({
  productId,
  isAuthenticated,
  onRequireLogin,
  label,
  loadingLabel,
  onBusyChange,
}: {
  productId: string;
  isAuthenticated: boolean;
  onRequireLogin: () => void;
  label?: string;
  loadingLabel?: string;
  onBusyChange?: (busy: boolean) => void;
}) {
  const app = useAppContext();
  const [loading, setLoading] = useState(false);

  const [failed, setFailed] = useState(false);
  const pending = useRef(false);
  const openCheckoutRef = useRef<() => Promise<void>>(async () => {});
  const prehydrationKey = buildPrehydrationCheckoutKey("waffo", productId);
  const t = useTranslations("mobile_starter_pricing_modal");
  const locale = useLocale();
  useEffect(() => {
    const restore = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      pending.current = false;
      setLoading(false);
      onBusyChange?.(false);
    };
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, [onBusyChange]);
  useEffect(() => setFailed(false), [productId]);
  useEffect(() => {
    if (!prehydrationKey) return;
    if (consumePendingPrehydrationCheckout(prehydrationKey)) {
      void openCheckoutRef.current();
    }
  }, [prehydrationKey]);

  const openCheckout = async () => {
    if (pending.current || !productId) return;
    pending.current = true;
    setFailed(false);
    onBusyChange?.(true);
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 30000);
    let navigating = false;
    let reported = false;
    // DAW-1413: Allow direct guest checkout without any login popup.
    const checkoutAttemptId = createProviderCheckoutAttemptId("waffo");
    let httpStatus: number | undefined;
    let requestId: string | undefined;
    try {
      setLoading(true);
      const modal = app.showPricingModal;
      const context = {
        ...(modal ? app.pricingModalContext : {}),
        page_path: window.location.pathname,
        pricing_surface: modal ? "modal" : /\/pricing\/?$/.test(window.location.pathname) ? "pricing_page" : "homepage_pricing_section",
        locale,
        product_id: productId,
        payment_method: "waffo",
      };
      const track = (event: string) => {
        try { trackAnalyticsEvent(event, { ...context, checkout_attempt_id: checkoutAttemptId }); }
        catch { /* Analytics must never interrupt payment. */ }
      };
      track("WaffoCheckoutStarted");
      const browserFp = getClientBrowserFingerprint();
      const response = await fetch("/api/waffo/checkout", {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          ...(browserFp ? { "x-guest-browser-fp": browserFp } : {}),
        },
        body: JSON.stringify({
          product_id: productId,
          device_info: collectDeviceInfo(),
          analytics_context: context,
          checkout_attempt_id: checkoutAttemptId,
          browser_fp: browserFp || undefined,
        }),
      });
      httpStatus = response.status;
      requestId = getPaymentRequestId(response);
      if (response.status === 401) {
        onRequireLogin();
        return;
      }
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || payload.code !== 0 || !payload.data?.checkout_url) {
        const err = new Error(payload.message || `Waffo checkout failed (${response.status})`);
        reportPaymentError({
          checkoutAttemptId,
          provider: "waffo",
          entryPoint: "waffo_checkout",
          stage: response.ok ? "waffo_checkout_response_invalid" : "waffo_checkout_api_failed",
          error: err,
          httpStatus,
          requestId,
          responseCode: payload?.code,
          apiPath: "/api/waffo/checkout",
          productId,
        });
        reported = true;
        throw err;
      }
      rememberPendingWaffoReturn({
        orderNo: payload.data?.order_no,
        previousLeftCredits: app?.user?.credits?.left_credits ?? 0,
        wasRecharged: Boolean(app?.user?.credits?.is_recharged),
      });
      track("WaffoCheckoutRedirectRequested");
      window.location.assign(payload.data.checkout_url);
      navigating = true;
    } catch (error) {
      setFailed(true);
      if (!reported) reportPaymentError({
        checkoutAttemptId,
        provider: "waffo",
        entryPoint: "waffo_checkout",
        stage: "waffo_client_unexpected_error",
        error,
        httpStatus,
        requestId,
        apiPath: "/api/waffo/checkout",
        productId,
      });
    } finally {
      window.clearTimeout(timeout);
      if (!navigating) {
        pending.current = false;
        setLoading(false);
        onBusyChange?.(false);
      }
    }
  };
  openCheckoutRef.current = openCheckout;

  return (
    <div className="flex w-full flex-col gap-1.5">
      <button
        aria-busy={loading}
        data-prehydration-checkout={prehydrationKey || undefined}
        type="button"
        disabled={loading || !productId}
        onClick={openCheckout}
        className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-emerald-500 bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-3 text-base font-black text-white shadow-lg shadow-emerald-700/25 transition active:scale-[0.98] hover:from-emerald-500 hover:to-teal-500 focus:outline-none focus:ring-2 focus:ring-amber-300 focus:ring-offset-2 focus:ring-offset-[#171411] disabled:cursor-wait disabled:opacity-60"
      >
        {loading ? <Loader className="h-5 w-5 animate-spin" /> : <ArrowRight className="h-5 w-5" />}
        <span>{loading ? (loadingLabel || t("processing")) : (label || t("checkout_cta"))}</span>
      </button>
      {failed && <p role="alert" className="text-center text-sm text-red-300">{t("checkout_failed")}</p>}
      {(!isAuthenticated || app.user?.signin_type === "guest") && (
        <p className="pointer-events-none select-none flex items-center justify-center gap-1 text-xs font-medium text-stone-300">
          <Lock className="h-3 w-3 shrink-0 text-emerald-400" />
          <span>{t("guest_checkout_hint")}</span>
        </p>
      )}
      <p className="pointer-events-none select-none text-center text-[11px] leading-4 text-stone-400 md:hidden"><span>{t("wallet_hint")}</span></p>
    </div>
  );
}
