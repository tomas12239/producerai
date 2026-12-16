"use client";

import { useAppContext } from "@/contexts/app";
import { rememberPendingWaffoReturn } from "@/lib/payment/waffo-return";
import { ArrowRight, Loader, Lock } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { getClientBrowserFingerprint } from "@/lib/guest-client";
import { createProviderCheckoutAttemptId } from "@/lib/payment/checkout-exit-return";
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
}: {
  productId: string;
  isAuthenticated: boolean;
  onRequireLogin: () => void;
  label?: string;
  loadingLabel?: string;
}) {
  const __waffoAppCtx = useAppContext();
  const [loading, setLoading] = useState(false);

  const openCheckout = async () => {
    // DAW-1413: Allow direct guest checkout without any login popup.
    const checkoutAttemptId = createProviderCheckoutAttemptId("waffo");
    let httpStatus: number | undefined;
    let requestId: string | undefined;
    try {
      setLoading(true);
      const browserFp = getClientBrowserFingerprint();
      const response = await fetch("/api/waffo/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(browserFp ? { "x-guest-browser-fp": browserFp } : {}),
        },
        body: JSON.stringify({
          product_id: productId,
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
        throw err;
      }
      rememberPendingWaffoReturn({
        orderNo: payload.data?.order_no,
        previousLeftCredits: __waffoAppCtx?.user?.credits?.left_credits ?? 0,
        wasRecharged: Boolean(__waffoAppCtx?.user?.credits?.is_recharged),
      });
      window.location.assign(payload.data.checkout_url);
    } catch (error) {
      console.error("[Waffo][Checkout] failed", error);
      reportPaymentError({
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
      toast.error("Unable to open secure checkout");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex w-full flex-col gap-1.5">
      <button
        type="button"
        disabled={loading || !productId}
        onClick={openCheckout}
        className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl border border-emerald-500 bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-3.5 text-base font-black text-white shadow-lg shadow-emerald-700/25 transition active:scale-[0.98] hover:from-emerald-500 hover:to-teal-500 focus:outline-none focus:ring-2 focus:ring-amber-300 focus:ring-offset-2 focus:ring-offset-[#171411] disabled:cursor-wait disabled:opacity-60"
      >
        {loading ? <Loader className="h-5 w-5 animate-spin" /> : <ArrowRight className="h-5 w-5" />}
        <span>{loading ? (loadingLabel || "Opening secure checkout…") : (label || "Buy now")}</span>
      </button>
      {!isAuthenticated && (
        <p className="flex items-center justify-center gap-1 text-[11px] font-medium text-stone-400">
          <Lock className="h-3 w-3 shrink-0 text-emerald-400" />
          <span>Instant checkout · No sign-up required</span>
        </p>
      )}
    </div>
  );
}
