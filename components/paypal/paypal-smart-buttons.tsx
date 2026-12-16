"use client";

import { Button } from "@/components/ui/button";
import { PayPalCardFieldsModal } from "@/components/paypal/paypal-card-fields-modal";
import { collectDeviceInfo } from "@/lib/device-info";
import { getPayPalErrorSummary, logPayPal } from "@/lib/payment/paypal-logger";
import {
  getPaymentErrorContext,
  getPaymentRequestId,
  PaymentResponseError,
  reportPaymentError,
  wasPaymentErrorReported,
  type PaymentEntryPoint,
  type PaymentErrorStage,
} from "@/lib/payment/payment-error-client";
import {
  PayPalCheckoutMode,
  usePayPalSdkState,
} from "@/components/paypal/paypal-sdk-provider";
import { PayPalButtons, usePayPalScriptReducer } from "@paypal/react-paypal-js";
import { CreditCard, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { recoverCheckoutAttempt } from "@/lib/payment/checkout-recovery-client";

const PAYPAL_ERROR_TOAST_ID = "paypal-checkout-error";
const PAYPAL_CANCEL_TOAST_ID = "paypal-checkout-cancelled";

interface PayPalSmartButtonsProps {
  mode: PayPalCheckoutMode;
  productId: string;
  priceTier?: number;
  locale: string;
  isAuthenticated: boolean;
  onRequireLogin: () => void;
  onSuccess?: () => void | Promise<void>;
  variant?: "full" | "wallet-only";
}

interface ApiPayload<T> {
  code: number;
  message: string;
  data?: T;
}

type PayPalFailureOptions = {
  error: unknown;
  checkoutAttemptId?: string | null;
  productId: string;
  mode: PayPalCheckoutMode;
  entryPoint: PaymentEntryPoint;
  fallbackStage: PaymentErrorStage;
  apiPath?: string;
  orderNo?: string | null;
  priceTier?: number;
  responseCode?: string;
};

function reportPayPalFailure({
  error,
  checkoutAttemptId,
  productId,
  mode,
  entryPoint,
  fallbackStage,
  apiPath,
  orderNo,
  priceTier,
  responseCode,
}: PayPalFailureOptions) {
  if (wasPaymentErrorReported(error)) return;
  const context = getPaymentErrorContext(error);
  reportPaymentError({
    checkoutAttemptId: checkoutAttemptId || undefined,
    provider: "paypal",
    entryPoint,
    stage: context.stage || fallbackStage,
    error,
    errorCode: context.errorCode,
    httpStatus: context.httpStatus,
    apiPath: context.apiPath ?? apiPath,
    requestId: context.requestId,
    responseCode: context.responseCode ?? responseCode,
    orderNo: orderNo || undefined,
    productId,
    metadata: { mode, price_tier: priceTier },
  });
}

async function recoverPayPalCreate<T>(
  url: string,
  body: Record<string, unknown>,
): Promise<T | undefined> {
  if (url !== "/api/paypal/order" && url !== "/api/paypal/subscription") {
    return undefined;
  }
  const checkoutAttemptId =
    typeof body.checkout_attempt_id === "string"
      ? body.checkout_attempt_id
      : undefined;
  const productId =
    typeof body.product_id === "string" ? body.product_id : undefined;
  if (!checkoutAttemptId || !productId) return undefined;

  const recovered = await recoverCheckoutAttempt({
    checkoutAttemptId,
    provider: "paypal",
    productId,
  });
  if (!recovered?.approval_url) return undefined;
  console.info("[PayPal][Checkout] create_response_recovered", {
    checkoutAttemptId,
    productId,
    orderNo: recovered.order_no,
  });
  return recovered as T;
}

async function postPayPal<T>(
  url: string,
  body: Record<string, unknown>,
  networkStage: PaymentErrorStage,
  responseStage: PaymentErrorStage,
) {
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch (error) {
    const recovered = await recoverPayPalCreate<T>(url, body);
    if (recovered) return recovered;
    throw new PaymentResponseError(
      "PayPal request failed",
      {
        stage: networkStage,
        apiPath: url,
        responseCode: "network_error",
      },
      error,
    );
  }

  const requestId = getPaymentRequestId(response);
  let payload: ApiPayload<T>;
  try {
    payload = (await response.json()) as ApiPayload<T>;
  } catch (error) {
    const recovered = await recoverPayPalCreate<T>(url, body);
    if (recovered) return recovered;
    throw new PaymentResponseError(
      "PayPal request returned invalid JSON",
      {
        stage: responseStage,
        httpStatus: response.status,
        apiPath: url,
        requestId,
        responseCode: "invalid_json",
      },
      error,
    );
  }

  if (!response.ok || payload.code !== 0 || !payload.data) {
    throw new PaymentResponseError(payload.message || "PayPal request failed", {
      stage: responseStage,
      httpStatus: response.status,
      apiPath: url,
      requestId,
      responseCode: payload.code ?? response.status,
    });
  }

  return payload.data;
}

function createCheckoutAttemptId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `pp_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}

function ButtonsLoading({ label }: { label: string }) {
  return (
    <div className="flex min-h-[52px] items-center justify-center gap-2 rounded-lg border border-[#3a3327] bg-[#171411] text-sm font-semibold text-[#b8b0a4]">
      <Loader2 className="h-4 w-4 animate-spin" />
      <span>{label}</span>
    </div>
  );
}

function isPayPalApprovalUrl(value: string) {
  try {
    const hostname = new URL(value).hostname.toLowerCase();
    return hostname === "paypal.com" || hostname.endsWith(".paypal.com");
  } catch {
    return false;
  }
}

function OneTimePaymentChoices({
  productId,
  priceTier,
  locale,
  onSuccess,
  variant = "full",
}: Omit<
  PayPalSmartButtonsProps,
  "mode" | "isAuthenticated" | "onRequireLogin"
>) {
  const t = useTranslations("pricing.payment.paypal");
  const [{ isPending, isRejected }] = usePayPalScriptReducer();
  const [cardOpen, setCardOpen] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const orderNoRef = useRef<string | null>(null);
  const attemptIdRef = useRef<string | null>(null);
  const failureMessageRef = useRef<"start_failed" | null>(null);

  const createOrder = useCallback(async () => {
    const attemptId = createCheckoutAttemptId();
    const startedAt = Date.now();
    attemptIdRef.current = attemptId;
    orderNoRef.current = null;
    failureMessageRef.current = null;
    logPayPal("OneTime", "create_order_started", {
      attemptId,
      productId,
      priceTier,
    });

    try {
      const data = await postPayPal<{
        order_id: string;
        order_no: string;
        approval_url?: string;
      }>("/api/paypal/order", {
        product_id: productId,
        price_tier: priceTier,
        locale,
        checkout_attempt_id: attemptId,
        device_info: collectDeviceInfo(),
      }, "paypal_checkout_api_failed", "paypal_checkout_response_invalid");

      orderNoRef.current = data.order_no;
      logPayPal("OneTime", "create_order_succeeded", {
        attemptId,
        orderNo: data.order_no,
        paypalOrderId: data.order_id,
        durationMs: Date.now() - startedAt,
      });
      return data;
    } catch (error) {
      failureMessageRef.current = "start_failed";
      logPayPal(
        "OneTime",
        "create_order_failed",
        {
          attemptId,
          productId,
          priceTier,
          durationMs: Date.now() - startedAt,
          ...getPayPalErrorSummary(error),
        },
        "error",
      );
      reportPayPalFailure({
        error,
        checkoutAttemptId: attemptId,
        productId,
        mode: "order",
        entryPoint: "paypal_entry",
        fallbackStage: "paypal_checkout_response_invalid",
        apiPath: "/api/paypal/order",
        orderNo: orderNoRef.current,
        priceTier,
      });
      throw error;
    }
  }, [locale, priceTier, productId]);

  const openPayPal = useCallback(async () => {
    if (redirecting) return;

    // 先同步打开空白页，避免等待创建订单期间被浏览器拦截弹窗。
    const paypalWindow = window.open("about:blank", "_blank");
    if (!paypalWindow) {
      const error = new Error("PayPal popup was blocked");
      const attemptId = createCheckoutAttemptId();
      attemptIdRef.current = attemptId;
      reportPayPalFailure({
        error,
        checkoutAttemptId: attemptId,
        productId,
        mode: "order",
        entryPoint: "paypal_wallet",
        fallbackStage: "paypal_popup_blocked",
        responseCode: "popup_blocked",
        priceTier,
      });
      toast.error(t("popup_blocked"));
      return;
    }

    paypalWindow.opener = null;
    paypalWindow.document.title = "PayPal";
    const status = paypalWindow.document.createElement("p");
    status.textContent = t("redirecting");
    status.style.cssText =
      "font:600 16px system-ui,sans-serif;color:#334155;text-align:center;margin-top:20vh";
    paypalWindow.document.body.appendChild(status);

    setRedirecting(true);
    try {
      const data = await createOrder();
      if (!data.approval_url || !isPayPalApprovalUrl(data.approval_url)) {
        throw new Error("PayPal approval URL is missing or invalid");
      }

      logPayPal("OneTime", "approval_window_opened", {
        attemptId: attemptIdRef.current,
        orderNo: data.order_no,
        paypalOrderId: data.order_id,
      });
      paypalWindow.location.replace(data.approval_url);
    } catch (error) {
      paypalWindow.close();
      logPayPal(
        "OneTime",
        "approval_window_failed",
        {
          attemptId: attemptIdRef.current,
          orderNo: orderNoRef.current,
          ...getPayPalErrorSummary(error),
        },
        "error",
      );
      reportPayPalFailure({
        error,
        checkoutAttemptId: attemptIdRef.current,
        productId,
        mode: "order",
        entryPoint: "paypal_wallet",
        fallbackStage: "paypal_reference_missing",
        orderNo: orderNoRef.current,
        priceTier,
      });
      toast.error(t("start_failed"), { id: PAYPAL_ERROR_TOAST_ID });
    } finally {
      setRedirecting(false);
    }
  }, [createOrder, priceTier, productId, redirecting, t]);

  const captureCardOrder = useCallback(
    async ({ orderID }: { orderID: string }) => {
      const startedAt = Date.now();
      const orderNo = orderNoRef.current;
      const attemptId = attemptIdRef.current || "unknown";

      if (!orderNo) throw new Error("Local order was not created");

      try {
        logPayPal("CardFields", "approval_received", {
          attemptId,
          orderNo,
          paypalOrderId: orderID,
        });
        await postPayPal("/api/paypal/capture", {
          paypal_order_id: orderID,
          order_no: orderNo,
          checkout_attempt_id: attemptId,
        }, "paypal_capture_client_failed", "paypal_capture_client_failed");
        logPayPal("CardFields", "checkout_succeeded", {
          attemptId,
          orderNo,
          paypalOrderId: orderID,
          durationMs: Date.now() - startedAt,
        });
        toast.success(t("success"));
        setCardOpen(false);
        await onSuccess?.();
      } catch (error) {
        logPayPal(
          "CardFields",
          "capture_failed",
          {
            attemptId,
            orderNo,
            paypalOrderId: orderID,
            durationMs: Date.now() - startedAt,
            ...getPayPalErrorSummary(error),
          },
          "error",
        );
        reportPayPalFailure({
          error,
          checkoutAttemptId: attemptId,
          productId,
          mode: "order",
          entryPoint: "paypal_card",
          fallbackStage: "paypal_capture_client_failed",
          apiPath: "/api/paypal/capture",
          orderNo,
          priceTier,
        });
        toast.error(t("capture_failed"), { id: PAYPAL_ERROR_TOAST_ID });
        throw error;
      }
    },
    [onSuccess, priceTier, productId, t],
  );

  const handleCardError = useCallback(
    (error: unknown) => {
      if (!attemptIdRef.current) {
        logPayPal(
          "CardFields",
          "ignored_sdk_lifecycle_error",
          getPayPalErrorSummary(error),
          "warn",
        );
        return;
      }
      const messageKey = failureMessageRef.current || "sdk_error";
      failureMessageRef.current = null;
      logPayPal(
        "CardFields",
        messageKey,
        {
          attemptId: attemptIdRef.current,
          orderNo: orderNoRef.current,
          ...getPayPalErrorSummary(error),
        },
        "error",
      );
      reportPayPalFailure({
        error,
        checkoutAttemptId: attemptIdRef.current,
        productId,
        mode: "order",
        entryPoint: "paypal_card",
        fallbackStage: "paypal_card_fields_failed",
        orderNo: orderNoRef.current,
        priceTier,
      });
      toast.error(t(messageKey), { id: PAYPAL_ERROR_TOAST_ID });
    },
    [priceTier, productId, t],
  );

  if (isPending) return <ButtonsLoading label={t("loading")} />;
  if (isRejected) {
    return (
      <div className="rounded-lg border border-red-400/30 bg-red-950/20 p-3 text-center text-sm text-red-200">
        {t("sdk_error")}
      </div>
    );
  }

  return (
    <>
      <div className="space-y-3">
        <Button
          type="button"
          disabled={redirecting}
          onClick={openPayPal}
          className="h-auto min-h-[52px] w-full rounded-lg bg-[#ffc439] px-3 py-3 text-lg font-black italic leading-tight tracking-tight text-[#003087] shadow-none hover:bg-[#f4b931] disabled:opacity-70"
        >
          {redirecting ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <span>PayPal</span>
          )}
        </Button>
        {variant === "full" && (
          <Button
            type="button"
            onClick={() => setCardOpen(true)}
            className="h-auto min-h-[52px] w-full whitespace-normal rounded-lg border border-white/10 bg-[#2b2d2f] px-3 py-3 text-sm font-bold leading-tight text-white hover:bg-[#36383b] sm:text-base"
          >
            <CreditCard className="h-6 w-6" />
            <span>{t("card_button")}</span>
          </Button>
        )}
        <p className="text-center text-xs font-medium italic text-stone-500">
          {t("powered_by")}
        </p>
      </div>

      {variant === "full" && cardOpen && (
        <PayPalCardFieldsModal
          open={cardOpen}
          onOpenChange={setCardOpen}
          createOrder={async () => (await createOrder()).order_id}
          onApprove={captureCardOrder}
          onError={handleCardError}
          onUsePayPal={openPayPal}
        />
      )}
    </>
  );
}

function ReadyPayPalButtons({
  mode,
  productId,
  priceTier,
  locale,
  onSuccess,
}: Omit<
  PayPalSmartButtonsProps,
  "isAuthenticated" | "onRequireLogin"
>) {
  const t = useTranslations("pricing.payment.paypal");
  const [{ isPending, isRejected }] = usePayPalScriptReducer();
  const orderNoRef = useRef<string | null>(null);
  const attemptIdRef = useRef<string | null>(null);
  const failureMessageRef = useRef<
    "start_failed" | "subscription_create_failed" | null
  >(null);

  useEffect(() => {
    if (!isPending && !isRejected) {
      logPayPal("Buttons", "ready", { mode, productId, priceTier });
    }
  }, [isPending, isRejected, mode, priceTier, productId]);

  if (isPending) {
    return <ButtonsLoading label={t("loading")} />;
  }

  if (isRejected) {
    return (
      <div className="rounded-lg border border-red-400/30 bg-red-950/20 p-3 text-center text-sm text-red-200">
        {t("sdk_error")}
      </div>
    );
  }

  return (
    <PayPalButtons
      forceReRender={[mode, productId, priceTier]}
      style={{
        color: "gold",
        height: 52,
        label: "paypal",
        layout: "vertical",
        shape: "rect",
      }}
      createOrder={
        mode === "order"
          ? async () => {
              const attemptId = createCheckoutAttemptId();
              const startedAt = Date.now();
              attemptIdRef.current = attemptId;
              orderNoRef.current = null;
              failureMessageRef.current = null;
              logPayPal("Buttons", "create_order_started", {
                attemptId,
                productId,
                priceTier,
              });

              try {
                const data = await postPayPal<{
                  order_id: string;
                  order_no: string;
                }>("/api/paypal/order", {
                  product_id: productId,
                  price_tier: priceTier,
                  locale,
                  checkout_attempt_id: attemptId,
                  device_info: collectDeviceInfo(),
                }, "paypal_checkout_api_failed", "paypal_checkout_response_invalid");

                orderNoRef.current = data.order_no;
                logPayPal("Buttons", "create_order_succeeded", {
                  attemptId,
                  orderNo: data.order_no,
                  paypalOrderId: data.order_id,
                  durationMs: Date.now() - startedAt,
                });
                return data.order_id;
              } catch (error) {
                failureMessageRef.current = "start_failed";
                logPayPal(
                  "Buttons",
                  "create_order_failed",
                  {
                    attemptId,
                    productId,
                    durationMs: Date.now() - startedAt,
                    ...getPayPalErrorSummary(error),
                  },
                  "error",
                );
                reportPayPalFailure({
                  error,
                  checkoutAttemptId: attemptId,
                  productId,
                  mode,
                  entryPoint: "paypal_sdk",
                  fallbackStage: "paypal_checkout_response_invalid",
                  apiPath: "/api/paypal/order",
                  orderNo: orderNoRef.current,
                  priceTier,
                });
                throw error;
              }
            }
          : undefined
      }
      createSubscription={
        mode === "subscription"
          ? async () => {
              const attemptId = createCheckoutAttemptId();
              const startedAt = Date.now();
              attemptIdRef.current = attemptId;
              orderNoRef.current = null;
              failureMessageRef.current = null;
              logPayPal("Buttons", "subscription_create_started", {
                attemptId,
                productId,
                priceTier,
              });

              try {
                const created = await postPayPal<{
                  order_no: string;
                  plan_id: string;
                  subscription_id: string;
                }>("/api/paypal/subscription", {
                  product_id: productId,
                  price_tier: priceTier,
                  locale,
                  checkout_attempt_id: attemptId,
                  device_info: collectDeviceInfo(),
                }, "paypal_checkout_api_failed", "paypal_checkout_response_invalid");

                orderNoRef.current = created.order_no;
                logPayPal("Buttons", "subscription_created_by_backend", {
                  attemptId,
                  orderNo: created.order_no,
                  paypalPlanId: created.plan_id,
                  subscriptionId: created.subscription_id,
                  durationMs: Date.now() - startedAt,
                });
                return created.subscription_id;
              } catch (error) {
                failureMessageRef.current = "subscription_create_failed";
                logPayPal(
                  "Buttons",
                  "subscription_create_failed",
                  {
                    attemptId,
                    productId,
                    durationMs: Date.now() - startedAt,
                    ...getPayPalErrorSummary(error),
                  },
                  "error",
                );
                reportPayPalFailure({
                  error,
                  checkoutAttemptId: attemptId,
                  productId,
                  mode,
                  entryPoint: "paypal_sdk",
                  fallbackStage: "paypal_checkout_response_invalid",
                  apiPath: "/api/paypal/subscription",
                  orderNo: orderNoRef.current,
                  priceTier,
                });
                throw error;
              }
            }
          : undefined
      }
      onApprove={async (data) => {
        const startedAt = Date.now();
        const attemptId = attemptIdRef.current || "unknown";
        try {
          const orderNo = orderNoRef.current;
          if (!orderNo) {
            throw new Error("Local order was not created");
          }

          logPayPal("Buttons", "approval_received", {
            attemptId,
            mode,
            orderNo,
            paypalOrderId: data.orderID || undefined,
            subscriptionId: data.subscriptionID || undefined,
          });

          if (mode === "order") {
            if (!data.orderID) throw new Error("PayPal order id is missing");
            await postPayPal("/api/paypal/capture", {
              paypal_order_id: data.orderID,
              order_no: orderNo,
              checkout_attempt_id: attemptId,
            }, "paypal_capture_client_failed", "paypal_capture_client_failed");
          } else {
            if (!data.subscriptionID) {
              throw new Error("PayPal subscription id is missing");
            }
            const result = await postPayPal<{
              success: boolean;
              status: string;
            }>("/api/paypal/subscription/confirm", {
              subscription_id: data.subscriptionID,
              order_no: orderNo,
              checkout_attempt_id: attemptId,
            }, "paypal_capture_client_failed", "paypal_capture_client_failed");

            if (!result.success) {
              logPayPal("Buttons", "subscription_confirmation_pending", {
                attemptId,
                orderNo,
                subscriptionId: data.subscriptionID,
                status: result.status,
                durationMs: Date.now() - startedAt,
              }, "warn");
              toast.info(t("pending"));
              await onSuccess?.();
              return;
            }
          }

          logPayPal("Buttons", "checkout_succeeded", {
            attemptId,
            mode,
            orderNo,
            durationMs: Date.now() - startedAt,
          });
          toast.success(t("success"));
          await onSuccess?.();
        } catch (error) {
          logPayPal(
            "Buttons",
            "approval_processing_failed",
            {
              attemptId,
              mode,
              orderNo: orderNoRef.current,
              durationMs: Date.now() - startedAt,
              ...getPayPalErrorSummary(error),
            },
            "error",
          );
          reportPayPalFailure({
            error,
            checkoutAttemptId: attemptIdRef.current,
            productId,
            mode,
            entryPoint: "paypal_sdk",
            fallbackStage: "paypal_capture_client_failed",
            apiPath:
              mode === "order"
                ? "/api/paypal/capture"
                : "/api/paypal/subscription/confirm",
            orderNo: orderNoRef.current,
            priceTier,
          });
          toast.error(
            mode === "order" ? t("capture_failed") : t("subscription_failed"),
            { id: PAYPAL_ERROR_TOAST_ID },
          );
          throw error;
        }
      }}
      onCancel={() => {
        logPayPal("Buttons", "checkout_cancelled", {
          attemptId: attemptIdRef.current,
          mode,
          orderNo: orderNoRef.current,
        }, "warn");
        orderNoRef.current = null;
        attemptIdRef.current = null;
        failureMessageRef.current = null;
        toast.info(t("cancelled"), { id: PAYPAL_CANCEL_TOAST_ID });
      }}
      onError={(error) => {
        if (isPayPalCancellationError(error)) {
          console.info("[PayPal][Checkout] buyer_closed_checkout", {
            attemptId: attemptIdRef.current,
          });
          attemptIdRef.current = undefined as never;
          toast.dismiss(PAYPAL_ERROR_TOAST_ID);
          toast.info(t("cancelled"), { id: PAYPAL_CANCEL_TOAST_ID });
          return;
        }
        if (!attemptIdRef.current) {
          logPayPal(
            "Buttons",
            "ignored_sdk_lifecycle_error",
            { mode, ...getPayPalErrorSummary(error) },
            "warn",
          );
          return;
        }
        const messageKey = failureMessageRef.current || "sdk_error";
        failureMessageRef.current = null;
        logPayPal(
          "Buttons",
          messageKey,
          {
            attemptId: attemptIdRef.current,
            mode,
            orderNo: orderNoRef.current,
            ...getPayPalErrorSummary(error),
          },
          "error",
        );
        reportPayPalFailure({
          error,
          checkoutAttemptId: attemptIdRef.current,
          productId,
          mode,
          entryPoint: "paypal_sdk",
          fallbackStage: "paypal_sdk_action_failed",
          orderNo: orderNoRef.current,
          priceTier,
        });
        toast.error(t(messageKey), { id: PAYPAL_ERROR_TOAST_ID });
      }}
    />
  );
}

function getPayPalLifecycleErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object" && "message" in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string") return message;
  }
  return String(error);
}

function isPayPalCancellationError(error: unknown) {
  const message = getPayPalLifecycleErrorMessage(error);
  return (
    /window is closed,\s*can not determine type/i.test(message) ||
    /popup (?:window )?(?:was )?closed/i.test(message)
  );
}

export function PayPalSmartButtons({
  variant = "full",
  ...props
}: PayPalSmartButtonsProps) {
  const t = useTranslations("pricing.payment.paypal");
  const sdk = usePayPalSdkState();
  const checkoutProps = { ...props, variant };

  if (!checkoutProps.isAuthenticated) {
    return (
      <Button
        type="button"
        className="h-auto min-h-[52px] w-full whitespace-normal rounded-lg bg-[#ffc439] px-3 py-3 text-sm font-bold leading-tight text-[#111820] hover:bg-[#f4b931] sm:text-base"
        onClick={checkoutProps.onRequireLogin}
      >
        <span>{t("login_required")}</span>
      </Button>
    );
  }

  if (sdk.loading) {
    return <ButtonsLoading label={t("loading")} />;
  }

  if (sdk.error || !sdk.ready) {
    return (
      <div className="space-y-2 rounded-lg border border-red-400/30 bg-red-950/20 p-3">
        <p className="text-center text-sm text-red-200">{t("sdk_error")}</p>
        <Button
          type="button"
          variant="outline"
          className="h-auto min-h-[48px] w-full whitespace-normal rounded-lg px-3 py-3 leading-tight"
          onClick={sdk.retry}
        >
          <span>{t("retry")}</span>
        </Button>
      </div>
    );
  }

  if (checkoutProps.mode === "order") {
    return <OneTimePaymentChoices {...checkoutProps} />;
  }

  return <ReadyPayPalButtons {...checkoutProps} />;
}
