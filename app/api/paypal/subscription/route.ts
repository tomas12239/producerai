/**
 * Create a PayPal Subscription from a pre-provisioned, fixed Plan.
 *
 * Checkout never creates PayPal Products or Plans. It only:
 * 1. resolves server-trusted pricing;
 * 2. reads the fixed Plan ID from Supabase;
 * 3. creates the local order and PayPal Subscription;
 * 4. binds the Subscription ID before the buyer approves it.
 */

import { sanitizeDeviceInfo } from "@/lib/device-info";
import { getSnowId } from "@/lib/hash";
import { createPayPalSubscription } from "@/lib/payment/paypal";
import {
  PayPalFixedPlanUnavailableError,
  getFixedPayPalPlan,
} from "@/lib/payment/paypal-plan-catalog";
import {
  getPayPalErrorSummary,
  logPayPal,
  normalizePayPalAttemptId,
} from "@/lib/payment/paypal-logger";
import { resolvePayPalProduct } from "@/lib/paypal-pricing";
import { respData, respErr } from "@/lib/resp";
import { findUserByUuid } from "@/models/user";
import {
  insertOrder,
  updateOrderPayPalSubscriptionSession,
} from "@/models/order";
import { getUserEmail, getUserUuid } from "@/services/user";
import { Order } from "@/types/order";
import { resolveOrderUtmAttribution } from "@/lib/first-touch-attribution";
import {
  createCheckoutAttemptDetail,
  normalizeCheckoutAttemptId,
} from "@/lib/payment/checkout-attempt";
import { sanitizeCheckoutAnalyticsContext } from "@/lib/checkout-analytics";

function getExpiryDate(interval: string, validMonths: number | null) {
  const now = new Date();
  const expiry = new Date(now);
  if (interval === "week") {
    expiry.setTime(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  } else {
    expiry.setMonth(now.getMonth() + (validMonths || 1));
  }
  return expiry.toISOString();
}

function getSafeCancelUrl(baseUrl: string, candidate?: unknown) {
  const fallback = process.env.NEXT_PUBLIC_PAY_CANCEL_URL || new URL("/pricing", baseUrl).toString();
  if (typeof candidate !== "string") return fallback;

  try {
    const candidateUrl = new URL(candidate, baseUrl);
    if (candidateUrl.origin === new URL(baseUrl).origin) {
      return candidateUrl.toString();
    }
  } catch {
    // Invalid client URL: use the trusted fallback.
  }
  return fallback;
}

export async function POST(req: Request) {
  const startedAt = Date.now();
  let attemptId: string | undefined;
  try {
    const {
      product_id,
      price_tier,
      cancel_url,
      checkout_attempt_id,
      device_info,
      analytics_context,
    } = await req.json();
    attemptId = normalizePayPalAttemptId(checkout_attempt_id);
    const analyticsContext =
      sanitizeCheckoutAnalyticsContext(analytics_context);
    const product = resolvePayPalProduct(product_id, price_tier);

    if (product.interval === "one-time") {
      return respErr("one-time products must use the order endpoint");
    }

    logPayPal("Subscription Create", "request_validated", {
      attemptId,
      productId: product.productId,
      priceTier: product.priceTier,
      amount: product.amount,
      currency: product.currency,
      interval: product.interval,
    });

    const user_uuid = await getUserUuid();
    if (!user_uuid) return respErr("no auth, please sign-in");

    const user = await findUserByUuid(user_uuid);
    let user_email = await getUserEmail();
    if (!user_email) {
      user_email = user?.email || "";
    }
    if (!user_email) return respErr("invalid user");

    // Resolve before inserting an order so a missing catalog entry does not
    // create abandoned local orders. This function never calls Plan creation APIs.
    const fixedPlan = await getFixedPayPalPlan(product);
    logPayPal("Subscription Create", "fixed_plan_resolved", {
      attemptId,
      productId: product.productId,
      planKey: fixedPlan.planKey,
      paypalPlanId: fixedPlan.planId,
      catalogVersion: fixedPlan.catalogVersion,
      durationMs: Date.now() - startedAt,
    });

    const order_no = getSnowId();
    const order: Order = {
      order_no,
      created_at: new Date().toISOString(),
      user_uuid,
      user_email,
      amount: product.amount,
      interval: product.interval,
      expired_at: getExpiryDate(product.interval, product.validMonths),
      status: "created",
      credits: product.credits,
      currency: product.currency,
      product_id: product.productId,
      product_name: product.productName,
      valid_months: product.validMonths,
      payment_provider: "paypal",
      ...resolveOrderUtmAttribution(req.headers.get("cookie") || "", user),
      ...sanitizeDeviceInfo(device_info),

      order_detail: createCheckoutAttemptDetail(attemptId, {
        checkout_state: "creating",
        analytics_context: analyticsContext,
      }),
    };
    await insertOrder(order);
    logPayPal("Subscription Create", "local_order_created", {
      attemptId,
      orderNo: order_no,
      productId: product.productId,
    });

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || new URL(req.url).origin;
    const safeCancelUrl = getSafeCancelUrl(baseUrl, cancel_url);
    const returnUrl = new URL(
      `/api/paypal/subscription/confirm?order_no=${encodeURIComponent(order_no)}`,
      baseUrl,
    ).toString();

    const subscription = await createPayPalSubscription({
      planId: fixedPlan.planId,
      returnUrl,
      cancelUrl: safeCancelUrl,
      email: user_email,
      customId: order_no,
      requestId: `subscription_${order_no}`,
    });
    logPayPal("Subscription Create", "paypal_subscription_created", {
      attemptId,
      orderNo: order_no,
      paypalPlanId: fixedPlan.planId,
      subscriptionId: subscription.id,
      paypalStatus: subscription.status,
      durationMs: Date.now() - startedAt,
    });

    await updateOrderPayPalSubscriptionSession(
      order_no,
      subscription.id,
      createCheckoutAttemptDetail(attemptId, {
        checkout_flow: "fixed_plan_v1",
        catalog_version: fixedPlan.catalogVersion,
        plan_key: fixedPlan.planKey,
        plan_id: fixedPlan.planId,
        product_id: fixedPlan.productId,
        subscription_id: subscription.id,
        subscription_status: subscription.status,
        approval_url: subscription.approvalUrl,
        checkout_state: "ready",
        analytics_context: analyticsContext,
      }) || JSON.stringify({
        checkout_flow: "fixed_plan_v1",
        catalog_version: fixedPlan.catalogVersion,
        plan_key: fixedPlan.planKey,
        plan_id: fixedPlan.planId,
        product_id: fixedPlan.productId,
        subscription_id: subscription.id,
        subscription_status: subscription.status,
        approval_url: subscription.approvalUrl,
        analytics_context: analyticsContext,
      }),
    );

    logPayPal("Subscription Create", "completed", {
      attemptId,
      orderNo: order_no,
      subscriptionId: subscription.id,
      durationMs: Date.now() - startedAt,
    });

    return respData({
      order_no,
      plan_id: fixedPlan.planId,
      subscription_id: subscription.id,
      approval_url: subscription.approvalUrl,
      interval: product.interval,
    });
  } catch (error: any) {
    logPayPal(
      "Subscription Create",
      "request_failed",
      {
        attemptId,
        durationMs: Date.now() - startedAt,
        ...getPayPalErrorSummary(error),
      },
      "error",
    );

    if (error instanceof PayPalFixedPlanUnavailableError) {
      return respErr(
        "This PayPal subscription option is temporarily unavailable. Please refresh and try again.",
      );
    }
    return respErr("PayPal could not start the subscription. Please try again.");
  }
}
