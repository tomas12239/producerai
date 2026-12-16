import { getFixedPayPalPlan } from "@/lib/payment/paypal-plan-catalog";
import { resolvePayPalProduct } from "@/lib/paypal-pricing";
import { sanitizeDeviceInfo } from "@/lib/device-info";
import { getSnowId } from "@/lib/hash";
import { respData, respErr } from "@/lib/resp";
import { findUserByUuid } from "@/models/user";
import { insertOrder, updateOrderPayPalPlanSession } from "@/models/order";
import { getUserEmail, getUserUuid } from "@/services/user";
import { Order } from "@/types/order";
import { resolveOrderUtmAttribution } from "@/lib/first-touch-attribution";
import {
  getPayPalErrorSummary,
  logPayPal,
  normalizePayPalAttemptId,
} from "@/lib/payment/paypal-logger";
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

export async function POST(req: Request) {
  const startedAt = Date.now();
  let attemptId: string | undefined;
  try {
    const {
      product_id,
      price_tier,
      checkout_attempt_id,
      device_info,
      analytics_context,
    } = await req.json();
    attemptId = normalizePayPalAttemptId(checkout_attempt_id);
    const analyticsContext =
      sanitizeCheckoutAnalyticsContext(analytics_context);
    const product = resolvePayPalProduct(product_id, price_tier);
    logPayPal("Subscription Prepare", "request_validated", {
      attemptId,
      productId: product.productId,
      priceTier: product.priceTier,
      amount: product.amount,
      currency: product.currency,
      interval: product.interval,
    });

    if (product.interval === "one-time") {
      return respErr("one-time products must use the order endpoint");
    }

    const user_uuid = await getUserUuid();
    if (!user_uuid) {
      return respErr("no auth, please sign-in");
    }

    const user = await findUserByUuid(user_uuid);
    let user_email = await getUserEmail();
    if (!user_email) {
      user_email = user?.email || "";
    }
    if (!user_email) {
      return respErr("invalid user");
    }

    // Resolve first so a missing or disabled Plan never creates an abandoned order.
    const fixedPlan = await getFixedPayPalPlan(product);
    logPayPal("Subscription Prepare", "fixed_plan_resolved", {
      attemptId,
      paypalProductId: fixedPlan.productId,
      paypalPlanId: fixedPlan.planId,
      paypalStatus: fixedPlan.planStatus,
      planKey: fixedPlan.planKey,
      catalogVersion: fixedPlan.catalogVersion,
      durationMs: Date.now() - startedAt,
    });

    const order_no = getSnowId();
    const created_at = new Date().toISOString();
    const order: Order = {
      order_no,
      created_at,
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
      order_detail: JSON.stringify({
        checkout_attempt_id: attemptId,
        checkout_state: "creating",
        analytics_context: analyticsContext,
      }),
    };
    await insertOrder(order);
    logPayPal("Subscription Prepare", "local_order_created", {
      attemptId,
      orderNo: order_no,
      productId: product.productId,
    });

    // Compatibility endpoint for tabs that still have the previous JavaScript
    // bundle loaded. It only reads the fixed registry and never creates a Plan.
    await updateOrderPayPalPlanSession(
      order_no,
      JSON.stringify({
        checkout_flow: "fixed_plan_compat_v1",
        paypal_product_id: fixedPlan.productId,
        paypal_plan_id: fixedPlan.planId,
        paypal_plan_status: fixedPlan.planStatus,
        plan_key: fixedPlan.planKey,
        catalog_version: fixedPlan.catalogVersion,
        price_tier: product.priceTier,
        checkout_attempt_id: attemptId,
        analytics_context: analyticsContext,
      }),
      "PLAN_FIXED",
    );
    logPayPal("Subscription Prepare", "completed", {
      attemptId,
      orderNo: order_no,
      paypalPlanId: fixedPlan.planId,
      planKey: fixedPlan.planKey,
      durationMs: Date.now() - startedAt,
    });

    return respData({
      order_no,
      product_id: fixedPlan.productId,
      plan_id: fixedPlan.planId,
      interval: product.interval,
    });
  } catch (error: any) {
    logPayPal(
      "Subscription Prepare",
      "request_failed",
      {
        attemptId,
        durationMs: Date.now() - startedAt,
        ...getPayPalErrorSummary(error),
      },
      "error",
    );
    return respErr("paypal subscription prepare failed: " + error.message);
  }
}
