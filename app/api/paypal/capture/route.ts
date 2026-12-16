/**
 * PayPal Capture 路由
 *
 * GET  - PayPal 支付完成后跳回的 return_url（传统跳转流程）
 * POST - 前端 JS SDK onApprove 回调调用（主流程）
 */

import { capturePayPalOrder } from "@/lib/payment/paypal";
import { findOrderByOrderNo, updateOrderPayPalCapture } from "@/models/order";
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

// PayPal 跳回（GET）
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const token = url.searchParams.get("token"); // PayPal Order ID
    const order_no = url.searchParams.get("order_no");

    if (!token) {
      console.error("paypal capture GET: missing token");
      return Response.redirect(
        new URL("/pricing?paypal_error=missing_params", req.url),
      );
    }

    console.log(`[PayPal Capture GET] capturing: token=${token}, order_no=${order_no}`);

    const captureResult = await capturePayPalOrder(token);

    console.log(`[PayPal Capture GET] result: status=${captureResult.status}, isCompleted=${captureResult.isCompleted}`);

    if (captureResult.isCompleted) {
      const paid_at = getIsoTimestr();
      const paid_detail = JSON.stringify(captureResult);

      // 如果有 order_no，直接用它；否则从 capture 响应反查
      const orderNo = order_no || captureResult.orderId;

      const order = await findOrderByOrderNo(orderNo);
      if (order && order.status !== "paid") {
        console.log(`[PayPal Capture GET] updating order: ${orderNo}, credits=${order.credits}`);
        await updateOrderPayPalCapture(
          orderNo,
          "paid",
          paid_at,
          captureResult.payerEmail || "",
          paid_detail,
          captureResult.captureId || "",
          captureResult.payerEmail || "",
          captureResult.status,
        );

        if (order.credits > 0) {
          await updateCreditForOrder(order);
          await updateAffiliateForOrder(order);
          console.log(`[PayPal Capture GET] credits granted: ${order.credits}`);
        }
      } else if (order) {
        if (order.credits > 0) {
          await updateCreditForOrder(order);
        }
        console.log(`[PayPal Capture GET] recovered paid order credits: ${orderNo}`);
      } else {
        console.log(`[PayPal Capture GET] order already paid or not found: ${orderNo}`);
      }

      const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "";
      return Response.redirect(new URL("/?payment_success=true", baseUrl));
    } else {
      console.error("paypal capture GET: not completed", captureResult.status);
      return Response.redirect(
        new URL(
          `/pricing?paypal_error=${captureResult.status}`,
          req.url,
        ),
      );
    }
  } catch (e: any) {
    console.error("paypal capture GET failed:", e);
    return Response.redirect(
      new URL(`/pricing?paypal_error=${encodeURIComponent(e.message)}`, req.url),
    );
  }
}

// 前端 JS SDK 回调（POST）
export async function POST(req: Request) {
  const startedAt = Date.now();
  let attemptId: string | undefined;
  try {
    const { paypal_order_id, order_no, checkout_attempt_id } = await req.json();
    attemptId = normalizePayPalAttemptId(checkout_attempt_id);
    if (!paypal_order_id || !order_no) {
      return respErr("paypal_order_id and order_no are required");
    }

    logPayPal("Capture API", "request_received", {
      attemptId,
      orderNo: order_no,
      paypalOrderId: paypal_order_id,
    });

    const order = await findOrderByOrderNo(order_no);
    if (!order) {
      return respErr("order not found");
    }

    const user_uuid = await getUserUuid();
    if (!user_uuid || order.user_uuid !== user_uuid) {
      return respErr("order does not belong to current user");
    }

    if (order.payment_provider !== "paypal") {
      return respErr("invalid payment provider");
    }

    if (order.paypal_order_id && order.paypal_order_id !== paypal_order_id) {
      return respErr("paypal order mismatch");
    }

    // SDK onApprove 或网络重试可能重复调用。先检查本地状态，避免再次 Capture。
    if (order.status === "paid") {
      if (order.credits > 0) {
        await updateCreditForOrder(order);
      }
      logPayPal("Capture API", "already_paid", {
        attemptId,
        orderNo: order_no,
        paypalOrderId: paypal_order_id,
        durationMs: Date.now() - startedAt,
      });
      return respData({ success: true, already_paid: true });
    }

    const captureResult = await capturePayPalOrder(paypal_order_id);

    logPayPal("Capture API", "paypal_capture_returned", {
      attemptId,
      orderNo: order_no,
      paypalOrderId: paypal_order_id,
      captureId: captureResult.captureId,
      paypalStatus: captureResult.status,
      isCompleted: captureResult.isCompleted,
      durationMs: Date.now() - startedAt,
    });

    if (captureResult.isCompleted) {
      if (
        captureResult.amount !== order.amount ||
        captureResult.currency.toLowerCase() !== order.currency.toLowerCase()
      ) {
        logPayPal("Capture API", "amount_mismatch", {
          attemptId,
          order_no,
          expectedAmount: order.amount,
          actualAmount: captureResult.amount,
          expectedCurrency: order.currency,
          actualCurrency: captureResult.currency,
        }, "error");
        return respErr("captured amount does not match order");
      }

      console.log(`[PayPal Capture POST] updating order: ${order_no}, credits=${order.credits}`);
      const paid_at = getIsoTimestr();
      const paid_detail = JSON.stringify(captureResult);

      await updateOrderPayPalCapture(
        order_no,
        "paid",
        paid_at,
        captureResult.payerEmail || "",
        paid_detail,
        captureResult.captureId || "",
        captureResult.payerEmail || "",
        captureResult.status,
      );

      if (order.credits > 0) {
        await updateCreditForOrder(order);
        await updateAffiliateForOrder(order);
        console.log(`[PayPal Capture POST] credits granted: ${order.credits}`);
      }

      logPayPal("Capture API", "completed", {
        attemptId,
        orderNo: order_no,
        paypalOrderId: paypal_order_id,
        captureId: captureResult.captureId,
        credits: order.credits,
        durationMs: Date.now() - startedAt,
      });

      return respData({ success: true });
    } else {
      return respErr(`PayPal capture not completed: ${captureResult.status}`);
    }
  } catch (e: any) {
    logPayPal(
      "Capture API",
      "request_failed",
      {
        attemptId,
        durationMs: Date.now() - startedAt,
        ...getPayPalErrorSummary(e),
      },
      "error",
    );
    return respErr("capture failed: " + e.message);
  }
}
