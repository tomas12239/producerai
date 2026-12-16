"use client";

import { collectDeviceInfo } from "@/lib/device-info";
import { recoverCheckoutAttempt } from "@/lib/payment/checkout-recovery-client";
import {
  getPaymentErrorContext,
  getPaymentRequestId,
  PaymentResponseError,
  reportPaymentError,
  wasPaymentErrorReported,
  type PaymentEntryPoint,
  type PaymentErrorStage,
} from "@/lib/payment/payment-error-client";
import { useTranslations } from "next-intl";
import { type ReactNode, useRef } from "react";
import { toast } from "sonner";
import { PayPalThreeEntryCheckout } from "./three-entry/paypal-three-entry-checkout";
import { PayPalThreeEntrySdkProvider } from "./three-entry/paypal-three-entry-sdk-provider";
import {
  createPayPalThreeEntryCopy,
  type PayPalCheckoutMode,
  type PayPalSdkCallbacks,
} from "./three-entry/paypal-three-entry-types";
import {
  createCheckoutAnalyticsContext,
  rememberPendingPurchase,
  trackAnalyticsEvent,
  type CheckoutAnalyticsContext,
} from "@/lib/analytics";
import {
  buildCheckoutExitReturnUrl,
  dispatchCheckoutExitOffer,
} from "@/lib/payment/checkout-exit-return";

type CheckoutData = {
  approval_url?: string;
  order_id?: string;
  order_no?: string;
  subscription_id?: string;
};

type CheckoutResponse = {
  code: number;
  message?: string;
  data?: CheckoutData;
};

const PAYPAL_ERROR_TOAST_ID = "paypal-checkout-error";
const PAYPAL_CANCEL_TOAST_ID = "paypal-checkout-cancelled";

function createAttemptId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `paypal_${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

function isUsableRecovery(
  data: Awaited<ReturnType<typeof recoverCheckoutAttempt>>,
  mode: PayPalCheckoutMode,
): data is CheckoutData & { order_no: string; approval_url: string } {
  return Boolean(
    data?.order_no &&
      data.approval_url &&
      (mode === "subscription" ? data.subscription_id : data.order_id),
  );
}

function getLifecycleErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object" && "message" in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string") return message;
  }
  return String(error);
}

function isCancellationError(error: unknown) {
  const message = getLifecycleErrorMessage(error);
  return (
    /window is closed,\s*can not determine type/i.test(message) ||
    /popup (?:window )?(?:was )?closed/i.test(message)
  );
}

async function parseCheckoutResponse(
  response: Response,
  apiPath: string,
  stage: PaymentErrorStage,
) {
  const requestId = getPaymentRequestId(response);
  let payload: CheckoutResponse;
  try {
    payload = (await response.json()) as CheckoutResponse;
  } catch (error) {
    throw new PaymentResponseError(
      "PayPal checkout returned invalid JSON",
      {
        stage,
        httpStatus: response.status,
        apiPath,
        requestId,
        responseCode: "invalid_json",
      },
      error,
    );
  }

  if (!response.ok || payload.code !== 0 || !payload.data) {
    throw new PaymentResponseError(payload.message || "PayPal checkout failed", {
      stage,
      httpStatus: response.status,
      apiPath,
      requestId,
      responseCode: payload.code ?? response.status,
    });
  }
  return payload.data;
}

export function PayPalPricingProvider({
  children,
  mode,
  locale,
  enabled = true,
}: {
  children: ReactNode;
  mode: PayPalCheckoutMode;
  locale: string;
  enabled?: boolean;
}) {
  if (!enabled) return <>{children}</>;

  return (
    <PayPalThreeEntrySdkProvider mode={mode} locale={locale}>
      {children}
    </PayPalThreeEntrySdkProvider>
  );
}

export function PayPalPricingCheckout({
  productId,
  priceTier,
  mode,
  locale,
  isAuthenticated,
  onRequireLogin,
  onSuccess,
  variant = "full",
  walletLabel,
  analyticsContext,
  amountMinor,
  currency,
  pricingGroup,
}: {
  productId: string;
  priceTier?: number;
  mode: PayPalCheckoutMode;
  locale: string;
  isAuthenticated: boolean;
  onRequireLogin: () => void;
  onSuccess?: () => void | Promise<void>;
  variant?: "full" | "wallet-only";
  walletLabel?: string;
  analyticsContext?: CheckoutAnalyticsContext;
  amountMinor?: number;
  currency?: string;
  pricingGroup?: string;
}) {
  const t = useTranslations("pricing.payment.paypal");
  const copy = createPayPalThreeEntryCopy((key) => t(key));
  const orderNoRef = useRef<string>();
  const attemptIdRef = useRef<string>();
  const entryPointRef = useRef<PaymentEntryPoint>();
  const resolvedTierAmount = priceTier
    ? productId.endsWith("_yearly") ? priceTier * 12 : priceTier
    : Number(amountMinor);
  const checkoutExitProductId = productId.startsWith("pro_")
    ? `${productId}_${resolvedTierAmount}`
    : productId;

  const ensureAttemptId = () => {
    if (!attemptIdRef.current) attemptIdRef.current = createAttemptId();
    return attemptIdRef.current;
  };

  const reportCheckoutError = (
    error: unknown,
    fallback: {
      stage: PaymentErrorStage;
      entryPoint?: PaymentEntryPoint;
      apiPath?: string;
      responseCode?: string;
    },
  ) => {
    if (wasPaymentErrorReported(error)) return;
    const context = getPaymentErrorContext(error);
    reportPaymentError({
      checkoutAttemptId: ensureAttemptId(),
      provider: "paypal",
      entryPoint: fallback.entryPoint || entryPointRef.current || "paypal_entry",
      stage: context.stage || fallback.stage,
      error,
      errorCode: context.errorCode,
      httpStatus: context.httpStatus,
      apiPath: context.apiPath ?? fallback.apiPath,
      requestId: context.requestId,
      responseCode: context.responseCode ?? fallback.responseCode,
      orderNo: orderNoRef.current,
      productId,
      metadata: { mode, price_tier: priceTier },
    });
    trackAnalyticsEvent("CheckoutFailed", {
      ...analyticsContext,
      pricing_group: pricingGroup,
      product_id: productId,
      payment_method:
        fallback.entryPoint || entryPointRef.current || "paypal_entry",
      provider: "paypal",
      failure_stage: context.stage || fallback.stage,
    });
  };

  const startCheckout = async (entryPoint: PaymentEntryPoint) => {
    const attemptId = createAttemptId();
    attemptIdRef.current = attemptId;
    entryPointRef.current = entryPoint;
    orderNoRef.current = undefined;
    const checkoutAnalytics = createCheckoutAnalyticsContext({
      ...analyticsContext,
      pricing_group: pricingGroup,
      product_id: productId,
      payment_method: entryPoint,
    });
    trackAnalyticsEvent("PaymentButtonClicked", {
      ...checkoutAnalytics,
      provider: "paypal",
      interval: mode === "subscription" ? "subscription" : "one-time",
    });
    const apiPath =
      mode === "subscription" ? "/api/paypal/subscription" : "/api/paypal/order";
    const cancelUrl = buildCheckoutExitReturnUrl({
      currentUrl: window.location.href,
      checkoutAttemptId: attemptId,
      productId: checkoutExitProductId,
      provider: "paypal",
    });

    const completeCheckoutCreation = (data: CheckoutData) => {
      orderNoRef.current = data.order_no;
      trackAnalyticsEvent("CheckoutCreated", {
        ...checkoutAnalytics,
        provider: "paypal",
      });
      if (Number.isFinite(amountMinor) && currency) {
        rememberPendingPurchase({
          ...checkoutAnalytics,
          amount_minor: Number(amountMinor),
          currency,
        });
      }
      return data;
    };

    const recoverStartedCheckout = async () => {
      const recovered = await recoverCheckoutAttempt({
        checkoutAttemptId: attemptId,
        provider: "paypal",
        productId,
      });
      if (!isUsableRecovery(recovered, mode)) return undefined;
      console.info("[PayPal][Checkout] create_response_recovered", {
        attemptId,
        mode,
        productId,
        orderNo: recovered.order_no,
      });
      return recovered;
    };

    console.info("[PayPal][Checkout] create_started", {
      attemptId,
      mode,
      productId,
      priceTier,
      entryPoint,
    });

    let response: Response;
    try {
      response = await fetch(apiPath, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product_id: productId,
          price_tier: priceTier,
          locale,
          cancel_url: cancelUrl,
          checkout_attempt_id: attemptId,
          device_info: collectDeviceInfo(),
          analytics_context: checkoutAnalytics,
        }),
      });
    } catch (error) {
      const recovered = await recoverStartedCheckout();
      if (recovered) {
        return completeCheckoutCreation(recovered);
      }
      reportCheckoutError(error, {
        stage: "paypal_checkout_api_failed",
        entryPoint,
        apiPath,
        responseCode: "network_error",
      });
      throw error;
    }

    let data: CheckoutData;
    try {
      data = await parseCheckoutResponse(
        response,
        apiPath,
        "paypal_checkout_response_invalid",
      );
    } catch (error) {
      if (getPaymentErrorContext(error).responseCode === "invalid_json") {
        const recovered = await recoverStartedCheckout();
        if (recovered) {
          return completeCheckoutCreation(recovered);
        }
      }
      reportCheckoutError(error, {
        stage: "paypal_checkout_response_invalid",
        entryPoint,
        apiPath,
      });
      throw error;
    }

    completeCheckoutCreation(data);
    console.info("[PayPal][Checkout] create_completed", {
      attemptId,
      mode,
      productId,
      orderNo: data.order_no,
      paypalReference: data.subscription_id || data.order_id,
    });
    return data;
  };

  const confirm = async (
    apiPath: "/api/paypal/capture" | "/api/paypal/subscription/confirm",
    body: Record<string, unknown>,
  ) => {
    let response: Response;
    try {
      response = await fetch(apiPath, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    } catch (error) {
      reportCheckoutError(error, {
        stage: "paypal_capture_client_failed",
        apiPath,
        responseCode: "network_error",
      });
      throw error;
    }
    try {
      return await parseCheckoutResponse(
        response,
        apiPath,
        "paypal_capture_client_failed",
      );
    } catch (error) {
      reportCheckoutError(error, {
        stage: "paypal_capture_client_failed",
        apiPath,
      });
      throw error;
    }
  };

  const onApproved = async (data: {
    orderID?: string;
    subscriptionID?: string | null;
  }) => {
    const orderNo = orderNoRef.current;
    if (!orderNo) {
      throw new PaymentResponseError("Missing local PayPal order reference", {
        stage: "paypal_reference_missing",
        errorCode: "local_order_reference_missing",
        responseCode: "local_order_reference_missing",
      });
    }

    try {
      if (mode === "subscription") {
        if (!data.subscriptionID) {
          throw new PaymentResponseError("Missing PayPal subscription ID", {
            stage: "paypal_reference_missing",
            errorCode: "paypal_subscription_id_missing",
            responseCode: "paypal_subscription_id_missing",
          });
        }
        await confirm("/api/paypal/subscription/confirm", {
          subscription_id: data.subscriptionID,
          order_no: orderNo,
          checkout_attempt_id: attemptIdRef.current,
        });
      } else {
        if (!data.orderID) {
          throw new PaymentResponseError("Missing PayPal order ID", {
            stage: "paypal_reference_missing",
            errorCode: "paypal_order_id_missing",
            responseCode: "paypal_order_id_missing",
          });
        }
        await confirm("/api/paypal/capture", {
          paypal_order_id: data.orderID,
          order_no: orderNo,
          checkout_attempt_id: attemptIdRef.current,
        });
      }
      toast.success(t("success"));
      const approvedContext = createCheckoutAnalyticsContext({
        ...analyticsContext,
        pricing_group: pricingGroup,
        product_id: productId,
        payment_method: entryPointRef.current || "paypal_entry",
      });
      trackAnalyticsEvent("PaymentApproved", {
        ...approvedContext,
        provider: "paypal",
      });
      if (Number.isFinite(amountMinor) && currency) {
        trackAnalyticsEvent(
          "Purchase",
          {
            ...approvedContext,
            provider: "paypal",
          },
          {
            currency: currency.toUpperCase(),
            amount: Number(amountMinor) / 100,
          },
        );
      }
      await onSuccess?.();
    } catch (error) {
      reportCheckoutError(error, {
        stage: "paypal_capture_client_failed",
        apiPath:
          mode === "subscription"
            ? "/api/paypal/subscription/confirm"
            : "/api/paypal/capture",
      });
      toast.error(t("capture_failed"), { id: PAYPAL_ERROR_TOAST_ID });
      throw error;
    }
  };

  const sdkCallbacks: PayPalSdkCallbacks = {
    createOrder:
      mode === "order"
        ? async () => {
            const data = await startCheckout("paypal_credit");
            if (!data.order_id) {
              throw new PaymentResponseError("PayPal order was not created", {
                stage: "paypal_reference_missing",
                errorCode: "paypal_order_id_missing",
                responseCode: "paypal_order_id_missing",
              });
            }
            return data.order_id;
          }
        : undefined,
    createSubscription:
      mode === "subscription"
        ? async () => {
            const data = await startCheckout("paypal_sdk");
            if (!data.subscription_id) {
              throw new PaymentResponseError(
                "PayPal subscription was not created",
                {
                  stage: "paypal_reference_missing",
                  errorCode: "paypal_subscription_id_missing",
                  responseCode: "paypal_subscription_id_missing",
                },
              );
            }
            return data.subscription_id;
          }
        : undefined,
    onApprove: onApproved,
    onCancel: () => {
      const checkoutAttemptId = attemptIdRef.current;
      attemptIdRef.current = undefined;
      if (checkoutAttemptId) {
        dispatchCheckoutExitOffer({ checkoutAttemptId, productId: checkoutExitProductId, provider: "paypal" });
      } else {
        toast.info(t("cancelled"));
      }
    },
    onError: (error) => {
      if (isCancellationError(error)) {
        const checkoutAttemptId = attemptIdRef.current;
        attemptIdRef.current = undefined;
        toast.dismiss(PAYPAL_ERROR_TOAST_ID);
        if (checkoutAttemptId) {
          dispatchCheckoutExitOffer({ checkoutAttemptId, productId: checkoutExitProductId, provider: "paypal" });
        } else {
          toast.info(t("cancelled"), { id: PAYPAL_CANCEL_TOAST_ID });
        }
        return;
      }
      if (!attemptIdRef.current) return;
      reportCheckoutError(error, {
        stage: "paypal_sdk_action_failed",
        entryPoint: entryPointRef.current || "paypal_sdk",
      });
      toast.error(t("capture_failed"), { id: PAYPAL_ERROR_TOAST_ID });
    },
  };

  return (
    <PayPalThreeEntryCheckout
      mode={mode}
      copy={copy}
      isAuthenticated={isAuthenticated}
      onRequireLogin={() => {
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
      createHostedSession={async () => {
        const data = await startCheckout("paypal_wallet");
        if (!data.approval_url) {
          throw new PaymentResponseError("PayPal approval URL is unavailable", {
            stage: "paypal_reference_missing",
            errorCode: "paypal_approval_url_missing",
            responseCode: "paypal_approval_url_missing",
          });
        }
        trackAnalyticsEvent("CheckoutRedirected", {
          ...analyticsContext,
          pricing_group: pricingGroup,
          product_id: productId,
          payment_method: "paypal_wallet",
          provider: "paypal",
        });
        return {
          approvalUrl: data.approval_url,
          orderId: data.subscription_id || data.order_id,
          orderNo: data.order_no,
        };
      }}
      createCardOrder={async () => {
        const data = await startCheckout("paypal_card");
        if (!data.order_id) {
          throw new PaymentResponseError("PayPal order was not created", {
            stage: "paypal_reference_missing",
            errorCode: "paypal_order_id_missing",
            responseCode: "paypal_order_id_missing",
          });
        }
        return data.order_id;
      }}
      onCardApprove={({ orderID }) => onApproved({ orderID })}
      sdkCallbacks={sdkCallbacks}
      variant={variant}
      walletLabel={walletLabel}
      onError={(error) => {
        if (isCancellationError(error)) {
          const checkoutAttemptId = attemptIdRef.current;
          attemptIdRef.current = undefined;
          toast.dismiss(PAYPAL_ERROR_TOAST_ID);
          if (checkoutAttemptId) {
            dispatchCheckoutExitOffer({ checkoutAttemptId, productId: checkoutExitProductId, provider: "paypal" });
          } else {
            toast.info(t("cancelled"), { id: PAYPAL_CANCEL_TOAST_ID });
          }
          return;
        }

        const message = getLifecycleErrorMessage(error);
        const isCardValidation = message === copy.cardInvalid;
        const isPopupBlocked =
          message === copy.popupBlocked || /popup.+block/i.test(message);
        if (!isCardValidation) {
          reportCheckoutError(error, {
            stage: isPopupBlocked
              ? "paypal_popup_blocked"
              : entryPointRef.current === "paypal_card"
                ? "paypal_card_fields_failed"
                : "paypal_client_unexpected_error",
            entryPoint: isPopupBlocked
              ? "paypal_wallet"
              : entryPointRef.current || "paypal_entry",
            responseCode: isPopupBlocked ? "popup_blocked" : undefined,
          });
        }
        toast.error(t("capture_failed"), { id: PAYPAL_ERROR_TOAST_ID });
      }}
    />
  );
}
