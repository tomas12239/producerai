/**
 * PayPal 订阅确认路由
 *
 * 用户在 PayPal 官方 approval page 确认订阅后，PayPal 回跳此接口：
 * 1. 获取 PayPal 订阅详情，验证状态
 * 2. 更新订单状态为 paid
 * 3. 发放积分
 */

import { getPayPalSubscription, mapPayPalSubscriptionStatus } from "@/lib/payment/paypal";
import {
  findOrderByOrderNo,
  updateOrderPayPalSubscription,
  updateOrderPayPalSubscriptionSession,
} from "@/models/order";
import { updateCreditForOrder } from "@/services/credit";
import { updateAffiliateForOrder } from "@/services/affiliate";
import { getIsoTimestr } from "@/lib/time";
import { respData, respErr } from "@/lib/resp";
import { getUserUuid } from "@/services/user";
import {
  getPayPalErrorSummary,
  logPayPal,
  normalizePayPalAttemptId,
} from "@/lib/payment/paypal-logger";

async function confirmPayPalSubscription(params: {
  subscription_id?: string | null;
  order_no?: string | null;
  expected_user_uuid?: string | null;
  attempt_id?: string;
}) {
  const startedAt = Date.now();
  let {
    subscription_id,
    order_no,
    expected_user_uuid,
    attempt_id,
  } = params;
  logPayPal("Subscription Confirm", "request_received", {
    attemptId: attempt_id,
    orderNo: order_no,
    subscriptionId: subscription_id,
  });
  const pendingOrder = order_no
    ? await findOrderByOrderNo(order_no)
    : undefined;

  if (!subscription_id && order_no) {
    subscription_id = pendingOrder?.sub_id;
  }

  if (!subscription_id) {
    throw new Error("subscription_id is required");
  }

  if (order_no && !pendingOrder) {
    throw new Error("order not found");
  }

  if (
    expected_user_uuid &&
    pendingOrder?.user_uuid !== expected_user_uuid
  ) {
    throw new Error("order does not belong to current user");
  }

  if (
    pendingOrder?.sub_id &&
    pendingOrder.sub_id !== subscription_id
  ) {
    throw new Error("subscription does not match order");
  }

  // createSubscription 返回 id 后立即绑定本地订单，使 ACTIVATED Webhook
  // 即使先于浏览器 onApprove 到达，也能通过 sub_id 找回订单。
  if (order_no && pendingOrder?.sub_id !== subscription_id) {
    let previousDetail: Record<string, unknown> = {};
    try {
      previousDetail = pendingOrder?.order_detail
        ? JSON.parse(pendingOrder.order_detail)
        : {};
    } catch {
      previousDetail = {};
    }

    await updateOrderPayPalSubscriptionSession(
      order_no,
      subscription_id,
      JSON.stringify({
        ...previousDetail,
        subscription_id,
      }),
    );
    logPayPal("Subscription Confirm", "subscription_linked", {
      attemptId: attempt_id,
      orderNo: order_no,
      subscriptionId: subscription_id,
      durationMs: Date.now() - startedAt,
    });
  }

  // 1. 获取 PayPal 订阅详情
  console.log(`[PayPal Sub Confirm] verifying: subscription_id=${subscription_id}, order_no=${order_no}`);
  const subscription = await getPayPalSubscription(subscription_id);

  // Never trust only the browser-returned Subscription ID. The PayPal object
  // must point to the exact fixed Plan stored before approval. New backend-
  // created subscriptions also carry the local order number as custom_id.
  let expectedDetail: Record<string, unknown> = {};
  try {
    expectedDetail = pendingOrder?.order_detail
      ? JSON.parse(pendingOrder.order_detail)
      : {};
  } catch {
    expectedDetail = {};
  }
  const expectedPlanId =
    typeof expectedDetail.plan_id === "string"
      ? expectedDetail.plan_id
      : typeof expectedDetail.paypal_plan_id === "string"
        ? expectedDetail.paypal_plan_id
        : "";
  if (expectedPlanId && subscription.plan_id !== expectedPlanId) {
    logPayPal(
      "Subscription Confirm",
      "plan_mismatch",
      {
        attemptId: attempt_id,
        orderNo: order_no,
        subscriptionId: subscription_id,
        expectedPlanId,
        receivedPlanId: subscription.plan_id,
      },
      "error",
    );
    throw new Error("subscription Plan does not match order");
  }

  if (
    expectedDetail.checkout_flow === "fixed_plan_v1" &&
    order_no &&
    subscription.custom_id !== order_no
  ) {
    logPayPal(
      "Subscription Confirm",
      "custom_id_mismatch",
      {
        attemptId: attempt_id,
        orderNo: order_no,
        subscriptionId: subscription_id,
      },
      "error",
    );
    throw new Error("subscription does not belong to order");
  }

  const mappedStatus = mapPayPalSubscriptionStatus(subscription.status);

  console.log(`[PayPal Sub Confirm] status: paypal=${subscription.status}, mapped=${mappedStatus}`);

  // 2. 如果订阅已激活，更新订单
  if (mappedStatus === "active") {
    console.log(`[PayPal Sub Confirm] subscription is active, processing order`);
    // 如果有 order_no，直接反查订单
    if (order_no) {
      const order = pendingOrder || await findOrderByOrderNo(order_no);
      if (!order) {
        console.error(`[PayPal Sub Confirm] order not found: ${order_no}`);
        throw new Error("order not found");
      }

      // 幂等性：已支付的跳过
      if (order.status === "paid") {
        if (order.credits > 0) {
          await updateCreditForOrder(order);
        }
        console.log(`[PayPal Sub Confirm] order already paid: ${order_no}`);
        logPayPal("Subscription Confirm", "already_paid", {
          attemptId: attempt_id,
          orderNo: order_no,
          subscriptionId: subscription_id,
          durationMs: Date.now() - startedAt,
        });
        return { success: true, already_paid: true, status: mappedStatus, subscription_id };
      }

      console.log(`[PayPal Sub Confirm] granting credits: ${order.credits}`);
      const paid_at = getIsoTimestr();
      const payerEmail =
        subscription.subscriber?.email_address || order.user_email || "";
      const paid_detail = JSON.stringify(subscription);

      await updateOrderPayPalSubscription(
        order_no,
        "paid",
        paid_at,
        payerEmail,
        paid_detail,
        subscription_id,
      );

      // 发放积分
      if (order.credits > 0) {
        await updateCreditForOrder(order);
        await updateAffiliateForOrder(order);
      }

      console.log(`[PayPal Sub Confirm] done: ${order_no}`);
      logPayPal("Subscription Confirm", "completed", {
        attemptId: attempt_id,
        orderNo: order_no,
        subscriptionId: subscription_id,
        credits: order.credits,
        durationMs: Date.now() - startedAt,
      });
    }

    return {
      success: true,
      status: mappedStatus,
      subscription_id,
    };
  }

  // 订阅未激活，可能是 APPROVAL_PENDING
  console.log(`[PayPal Sub Confirm] not active yet: ${mappedStatus}, will wait for webhook`);
  logPayPal("Subscription Confirm", "pending", {
    attemptId: attempt_id,
    orderNo: order_no,
    subscriptionId: subscription_id,
    paypalStatus: subscription.status,
    mappedStatus,
    durationMs: Date.now() - startedAt,
  }, "warn");
  return {
    success: false,
    status: mappedStatus,
    subscription_id,
    message: "Subscription is pending activation, will be processed via webhook",
  };
}

export async function GET(req: Request) {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || new URL(req.url).origin;
  try {
    const url = new URL(req.url);
    const order_no = url.searchParams.get("order_no");
    const subscription_id =
      url.searchParams.get("subscription_id") ||
      url.searchParams.get("subscriptionID");

    const result = await confirmPayPalSubscription({ subscription_id, order_no });
    if (result.success) {
      return Response.redirect(new URL("/?payment_success=true", baseUrl));
    }

    return Response.redirect(
      new URL(`/pricing?paypal_status=${encodeURIComponent(result.status || "pending")}`, baseUrl),
    );
  } catch (e: any) {
    console.error("paypal subscription confirm failed:", e);
    return Response.redirect(
      new URL(`/pricing?paypal_error=${encodeURIComponent(e.message)}`, baseUrl),
    );
  }
}

export async function POST(req: Request) {
  const startedAt = Date.now();
  let attemptId: string | undefined;
  try {
    const { subscription_id, order_no, checkout_attempt_id } = await req.json();
    attemptId = normalizePayPalAttemptId(checkout_attempt_id);
    const user_uuid = await getUserUuid();
    if (!user_uuid) {
      return respErr("no auth, please sign-in");
    }

    const result = await confirmPayPalSubscription({
      subscription_id,
      order_no,
      expected_user_uuid: user_uuid,
      attempt_id: attemptId,
    });
    return respData(result);
  } catch (e: any) {
    logPayPal(
      "Subscription Confirm",
      "request_failed",
      {
        attemptId,
        durationMs: Date.now() - startedAt,
        ...getPayPalErrorSummary(e),
      },
      "error",
    );
    return respErr("subscription confirm failed: " + e.message);
  }
}
