import { createPayPalOrder } from "@/lib/payment/paypal";
import { resolvePayPalProduct } from "@/lib/paypal-pricing";
import { insertOrder, updateOrderSession } from "@/models/order";
import { getUserEmail, getUserUuid } from "@/services/user";
import { findUserByUuid } from "@/models/user";
import { getSnowId } from "@/lib/hash";
import { respData, respErr } from "@/lib/resp";
import { Order } from "@/types/order";
import { sanitizeDeviceInfo } from "@/lib/device-info";
import { resolveOrderUtmAttribution } from "@/lib/first-touch-attribution";
import {
  getPayPalErrorSummary,
  logPayPal,
  normalizePayPalAttemptId,
} from "@/lib/payment/paypal-logger";
import {
  createCheckoutAttemptDetail,
  normalizeCheckoutAttemptId,
} from "@/lib/payment/checkout-attempt";
import { sanitizeCheckoutAnalyticsContext } from "@/lib/checkout-analytics";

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
    const sanitizedDeviceInfo = sanitizeDeviceInfo(device_info);
    const analyticsContext =
      sanitizeCheckoutAnalyticsContext(analytics_context);
    const product = resolvePayPalProduct(product_id, price_tier);
    logPayPal("Order API", "request_validated", {
      attemptId,
      productId: product.productId,
      priceTier: product.priceTier,
      amount: product.amount,
      currency: product.currency,
    });

    if (product.interval !== "one-time") {
      return respErr("subscription products must use the subscription endpoint");
    }

    const {
      amount,
      currency,
      credits,
      interval,
      validMonths: valid_months,
      productName: product_name,
      productId: resolved_product_id,
    } = product;

    const appBaseUrl = process.env.NEXT_PUBLIC_BASE_URL || new URL(req.url).origin;

    const cancelUrl =
      typeof cancel_url === "string" && cancel_url.startsWith(appBaseUrl)
        ? cancel_url
        : process.env.NEXT_PUBLIC_PAY_CANCEL_URL || appBaseUrl;

    // 用户校验
    const user_uuid = await getUserUuid();
    if (!user_uuid) {
      logPayPal("Order API", "authentication_missing", { attemptId }, "warn");
      return respErr("no auth, please sign-in");
    }

    const user = await findUserByUuid(user_uuid);
    let user_email = await getUserEmail();
    if (!user_email && user) {
      user_email = user.email;
    }
    if (!user_email) {
      logPayPal("Order API", "user_email_missing", { attemptId }, "warn");
      return respErr("invalid user");
    }

    // 生成订单号
    const order_no = getSnowId();
    const currentDate = new Date();
    const created_at = currentDate.toISOString();

    console.log(`[PayPal Order] creating order: ${order_no}, amount=${amount}, interval=${interval}, product=${product_name}`);

    // 计算过期时间（与 Stripe checkout 一致）
    let expired_at = "";
    if (interval === "one-time") {
      const neverExpires = new Date("9999-12-31T23:59:59.999Z");
      expired_at = neverExpires.toISOString();
    } else {
      const timePeriod = new Date(currentDate);
      if (interval === "week") {
        timePeriod.setTime(currentDate.getTime() + 7 * 24 * 60 * 60 * 1000);
      } else {
        timePeriod.setMonth(currentDate.getMonth() + (valid_months || 1));
      }
      expired_at = timePeriod.toISOString();
    }

    // 插入订单（payment_provider = 'paypal'）
    const order: Order = {
      order_no,
      created_at,
      user_uuid,
      user_email,
      amount,
      interval,
      expired_at,
      status: "created",
      credits,
      currency,
      product_id: resolved_product_id,
      product_name,
      valid_months,
      payment_provider: "paypal",
      ...resolveOrderUtmAttribution(req.headers.get("cookie") || "", user),
      ...sanitizedDeviceInfo,

      order_detail: createCheckoutAttemptDetail(attemptId, {
        checkout_state: "creating",
        analytics_context: analyticsContext,
      }),
    };
    await insertOrder(order);
    logPayPal("Order API", "local_order_created", {
      attemptId,
      orderNo: order_no,
      productId: resolved_product_id,
    });

    // 调 PayPal API 创建订单
    const baseUrl = appBaseUrl;
    const returnUrl = `${baseUrl}/api/paypal/capture?order_no=${order_no}`;

    const paypalOrder = await createPayPalOrder({
      amount,
      currency: currency.toLowerCase(),
      description: product_name || `Order ${order_no}`,
      orderNo: order_no.toString(),
      cancelUrl,
      returnUrl,
    });

    logPayPal("Order API", "paypal_order_created", {
      attemptId,
      orderNo: order_no,
      paypalOrderId: paypalOrder.id,
      paypalStatus: paypalOrder.status,
      durationMs: Date.now() - startedAt,
    });

    // 保存 paypal_order_id
    await updateOrderSession(
      order_no,
      paypalOrder.id,
      createCheckoutAttemptDetail(attemptId, {
        ...paypalOrder,
        checkout_state: "ready",
        order_id: paypalOrder.id,
        approval_url: paypalOrder.approvalUrl,
        analytics_context: analyticsContext,
      }) || JSON.stringify({
        ...paypalOrder,
        analytics_context: analyticsContext,
      }),
      "paypal",
    );

    return respData({
      order_id: paypalOrder.id,
      order_no,
      approval_url: paypalOrder.approvalUrl,
    });
  } catch (e: any) {
    logPayPal(
      "Order API",
      "request_failed",
      {
        attemptId,
        durationMs: Date.now() - startedAt,
        ...getPayPalErrorSummary(e),
      },
      "error",
    );
    return respErr("paypal order failed: " + e.message);
  }
}
