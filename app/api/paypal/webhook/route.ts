/**
 * PayPal Webhook 接收
 *
 * 处理两种事件：
 * 1. 一次性支付：PAYMENT.CAPTURE.COMPLETED（兜底，主要靠前端 capture）
 * 2. 订阅相关：BILLING.SUBSCRIPTION.*, PAYMENT.SALE.COMPLETED（续费）
 */

import {
  getPayPalSubscription,
  verifyPayPalWebhook,
} from "@/lib/payment/paypal";
import {
  findOrderByOrderNo,
  findOrderByPayPalOrderId,
  updateOrderPayPalCapture,
  updateOrderPayPalSubscription,
  updateOrderPayPalSubscriptionSession,
  updateOrderPayPalStatusByOrderNo,
  updateOrderPayPalStatusBySubId,
  updateLatestOrderSubscriptionLifecycle,
} from "@/models/order";
import { updateCreditForOrder } from "@/services/credit";
import { updateAffiliateForOrder } from "@/services/affiliate";
import { getIsoTimestr } from "@/lib/time";
import {
  getPayPalErrorSummary,
  logPayPal,
} from "@/lib/payment/paypal-logger";
import { resolvePayPalEventOwnership } from "@/services/payment-event-ownership";
import {
  fulfillSubscriptionRenewal,
  recordSubscriptionInitialPayment,
} from "@/services/subscription-renewal";
import { fulfillPendingRetentionRewardForOrderNos } from "@/services/retention-reward";

export const runtime = "nodejs";

function getRelatedPayPalOrderId(resource: Record<string, any>) {
  return (
    resource?.supplementary_data?.related_ids?.order_id ||
    resource?.related_ids?.order_id ||
    undefined
  );
}

async function resolveCaptureOrder(resource: Record<string, any>) {
  const directOrderNo = resource.custom_id || resource.invoice_id;
  if (directOrderNo) {
    const order = await findOrderByOrderNo(directOrderNo);
    if (order) return order;
  }

  const paypalOrderId = getRelatedPayPalOrderId(resource);
  if (!paypalOrderId) return undefined;
  return findOrderByPayPalOrderId(paypalOrderId);
}

function getExpectedSubscriptionPlanId(orderDetail?: string) {
  if (!orderDetail) return "";
  try {
    const detail = JSON.parse(orderDetail);
    return detail.plan_id || detail.paypal_plan_id || "";
  } catch {
    return "";
  }
}

async function getOwnedPayPalSubscription(params: {
  eventId?: string;
  eventType?: string;
  subscriptionId?: string;
  customId?: string | null;
}) {
  const ownership = await resolvePayPalEventOwnership({
    subscriptionId: params.subscriptionId,
    customId: params.customId,
  });

  if (ownership.result === "unrelated") {
    logPayPal("Webhook", "ignored_unrelated", {
      eventId: params.eventId,
      eventType: params.eventType,
      subscriptionId: params.subscriptionId,
      reason: ownership.reason,
    });
    return undefined;
  }
  if (ownership.result === "owned_but_missing") {
    throw new Error(
      `PayPal event belongs to Producer AI but cannot be linked: ${ownership.reason}`,
    );
  }
  return ownership;
}

function getPayPalMinorUnitAmount(value: unknown, currency: string) {
  if (value === undefined || value === null || value === "") {
    throw new Error("PayPal Sale amount is missing");
  }

  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric < 0) {
    throw new Error("PayPal Sale amount is invalid");
  }

  const zeroDecimalCurrencies = new Set([
    "bif",
    "clp",
    "djf",
    "gnf",
    "jpy",
    "kmf",
    "krw",
    "mga",
    "pyg",
    "rwf",
    "ugx",
    "vnd",
    "vuv",
    "xaf",
    "xof",
    "xpf",
  ]);
  const multiplier = zeroDecimalCurrencies.has(currency.toLowerCase())
    ? 1
    : 100;
  return Math.round(numeric * multiplier);
}

function addHoursIso(value: string, hours: number) {
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) {
    throw new Error("PayPal billing period end is invalid");
  }
  return new Date(timestamp + hours * 60 * 60 * 1000).toISOString();
}

function isLikelyInitialPayPalSale(params: {
  orderStatus: string;
  existingTransactionId?: string;
  saleId: string;
  salePaidAt: string;
  orderPaidAt?: string;
  orderCreatedAt: string;
}) {
  if (params.orderStatus === "created") return true;
  if (params.existingTransactionId === params.saleId) return true;
  if (params.existingTransactionId) return false;

  const saleTime = Date.parse(params.salePaidAt);
  const initialTime = Date.parse(params.orderPaidAt || params.orderCreatedAt);
  if (!Number.isFinite(saleTime) || !Number.isFinite(initialTime)) return false;

  return Math.abs(saleTime - initialTime) <= 72 * 60 * 60 * 1000;
}

export async function POST(req: Request) {
  const startedAt = Date.now();
  let eventId: string | undefined;
  let eventType: string | undefined;
  try {
    const body = await req.text();
    const headers = Object.fromEntries(req.headers.entries());

    // 1. 验证 Webhook 签名
    const isValid = await verifyPayPalWebhook({ headers, body });
    if (!isValid) {
      console.error("PayPal webhook: invalid signature");
      return Response.json({ error: "Invalid signature" }, { status: 401 });
    }

    // 2. 解析事件
    const event = JSON.parse(body);
    if (!event.id || !event.event_type) {
      throw new Error("PayPal webhook event id or type is missing");
    }
    eventId = event.id;
    eventType = event.event_type;
    logPayPal("Webhook", "event_verified", {
      eventId,
      eventType,
      resourceId: event.resource?.id,
    });

    switch (event.event_type) {
      // ============================================================
      // 一次性支付完成
      // ============================================================
      case "PAYMENT.CAPTURE.COMPLETED": {
        const resource = event.resource;
        const order = await resolveCaptureOrder(resource);
        if (!order) {
          const paypalOrderId = getRelatedPayPalOrderId(resource);
          logPayPal("Webhook", "capture_ignored_unrelated", {
            eventId,
            eventType,
            captureId: resource.id,
            paypalOrderId,
          });
          break;
        }
        const orderNo = order.order_no;

        // 幂等性：已支付的跳过
        if (order.status === "paid") {
          if (order.credits > 0) {
            await updateCreditForOrder(order);
          }
          logPayPal("Webhook", "capture_already_paid", {
            eventId,
            eventType,
            orderNo,
            captureId: resource.id,
          });
          break;
        }

        const capturedAmount = Math.round(
          Number(resource.amount?.value || 0) * 100,
        );
        const capturedCurrency = resource.amount?.currency_code || "";
        if (
          capturedAmount !== order.amount ||
          capturedCurrency.toLowerCase() !== order.currency.toLowerCase()
        ) {
          logPayPal("Webhook", "capture_amount_mismatch", {
            eventId,
            orderNo,
            captureId: resource.id,
            expectedAmount: order.amount,
            capturedAmount,
            expectedCurrency: order.currency,
            capturedCurrency,
          }, "error");
          throw new Error("webhook capture amount mismatch");
        }

        const paid_at = getIsoTimestr();
        const paid_detail = JSON.stringify(event.resource);
        const payerEmail =
          resource.payer?.email_address || resource.payer_email || "";

        await updateOrderPayPalCapture(
          orderNo,
          "paid",
          paid_at,
          payerEmail,
          paid_detail,
          resource.id || "",
          payerEmail,
          resource.status || "COMPLETED",
        );

        // 发放积分
        if (order.credits > 0) {
          await updateCreditForOrder(order);
          await updateAffiliateForOrder(order);
        }

        logPayPal("Webhook", "capture_completed", {
          eventId,
          eventType,
          orderNo,
          captureId: resource.id,
          credits: order.credits,
          durationMs: Date.now() - startedAt,
        });
        break;
      }

      // 支付被拒绝
      case "PAYMENT.CAPTURE.DENIED": {
        const resource = event.resource;
        const order = await resolveCaptureOrder(resource);
        if (order) {
          await updateOrderPayPalStatusByOrderNo(
            order.order_no,
            "DENIED",
            JSON.stringify(resource),
          );
        }
        logPayPal("Webhook", "capture_denied", {
          eventId,
          eventType,
          orderNo: order?.order_no,
          captureId: resource.id,
          paypalOrderId: getRelatedPayPalOrderId(resource),
        }, "warn");
        break;
      }

      // 支付等待异步处理（电子支票等场景）
      case "PAYMENT.CAPTURE.PENDING": {
        const resource = event.resource;
        const order = await resolveCaptureOrder(resource);
        if (order) {
          await updateOrderPayPalStatusByOrderNo(
            order.order_no,
            "PENDING",
            JSON.stringify(resource),
          );
        }
        logPayPal("Webhook", "capture_pending", {
          eventId,
          eventType,
          orderNo: order?.order_no,
          captureId: resource.id,
          paypalOrderId: getRelatedPayPalOrderId(resource),
        }, "warn");
        break;
      }

      // 退款
      case "PAYMENT.CAPTURE.REFUNDED": {
        const resource = event.resource;
        const order = await resolveCaptureOrder(resource);
        if (order) {
          await updateOrderPayPalStatusByOrderNo(
            order.order_no,
            "REFUNDED",
            JSON.stringify(resource),
          );
        }
        logPayPal("Webhook", "capture_refunded", {
          eventId,
          eventType,
          orderNo: order?.order_no,
          captureId: resource.id,
          paypalOrderId: getRelatedPayPalOrderId(resource),
        }, "warn");
        break;
      }

      // ============================================================
      // 订阅事件
      // ============================================================

      // 订阅已激活（首次付款完成）
      case "BILLING.SUBSCRIPTION.ACTIVATED": {
        const subResource = event.resource;
        const subId = subResource.id;

        if (!subId) {
          console.log("paypal webhook: no subscription id");
          break;
        }

        console.log("paypal webhook: subscription activated", subId);

        const ownership = await getOwnedPayPalSubscription({
          eventId,
          eventType,
          subscriptionId: subId,
          customId: subResource.custom_id,
        });
        if (!ownership) break;
        const subOrder = ownership.order;

        if (!subOrder.sub_id) {
          await updateOrderPayPalSubscriptionSession(
            subOrder.order_no,
            subId,
            subOrder.order_detail || "{}",
          );
        }

        const expectedPlanId = getExpectedSubscriptionPlanId(subOrder.order_detail);
        if (expectedPlanId && subResource.plan_id !== expectedPlanId) {
          logPayPal("Webhook", "subscription_plan_mismatch", {
            eventId,
            eventType,
            orderNo: subOrder.order_no,
            subscriptionId: subId,
            expectedPlanId,
            receivedPlanId: subResource.plan_id,
          }, "error");
          throw new Error("webhook subscription Plan mismatch");
        }

        await updateLatestOrderSubscriptionLifecycle(subId, {
          subscription_status: "active",
          cancel_at_period_end: false,
          provider_event_id: eventId,
        });

        // 幂等性：已支付的跳过
        if (subOrder.status === "paid") {
          if (subOrder.credits > 0) {
            await updateCreditForOrder(subOrder);
          }
          console.log("paypal webhook: subscription order already paid, skipping");
          break;
        }

        const subPaidAt = getIsoTimestr();
        const subPayerEmail =
          subResource.subscriber?.email_address || subOrder.user_email || "";
        const subPaidDetail = JSON.stringify(subResource);

        await updateOrderPayPalSubscription(
          subOrder.order_no,
          "paid",
          subPaidAt,
          subPayerEmail,
          subPaidDetail,
          subId,
          eventId,
        );

        if (subOrder.credits > 0) {
          await updateCreditForOrder(subOrder);
          await updateAffiliateForOrder(subOrder);
        }

        console.log(
          "paypal webhook: subscription order processed",
          subOrder.order_no,
        );
        logPayPal("Webhook", "subscription_activated", {
          eventId,
          eventType,
          orderNo: subOrder.order_no,
          subscriptionId: subId,
          credits: subOrder.credits,
          durationMs: Date.now() - startedAt,
        });
        break;
      }

      // 订阅已取消
      case "BILLING.SUBSCRIPTION.CANCELLED": {
        const cancelResource = event.resource;
        console.log(
          "paypal webhook: subscription cancelled",
          cancelResource.id,
        );
        if (cancelResource.id) {
          const ownership = await getOwnedPayPalSubscription({
            eventId,
            eventType,
            subscriptionId: cancelResource.id,
            customId: cancelResource.custom_id,
          });
          if (!ownership) break;
          const currentOrder = ownership.order;
          const observedAt =
            cancelResource.status_update_time || event.create_time || getIsoTimestr();
          await updateOrderPayPalStatusBySubId(
            cancelResource.id,
            "CANCELLED",
            JSON.stringify(cancelResource),
          );
          await updateLatestOrderSubscriptionLifecycle(cancelResource.id, {
            subscription_status: "cancelled",
            cancel_at_period_end: false,
            cancellation_reason:
              currentOrder?.cancellation_reason || "provider_cancelled",
            cancellation_source:
              currentOrder?.cancellation_source || "paypal",
            cancellation_requested_at:
              currentOrder?.cancellation_requested_at || observedAt,
            cancelled_at: observedAt,
            provider_event_id: eventId,
          });
        }
        logPayPal("Webhook", "subscription_cancelled", {
          eventId,
          eventType,
          subscriptionId: cancelResource.id,
        }, "warn");
        break;
      }

      // 订阅付款失败
      case "BILLING.SUBSCRIPTION.PAYMENT.FAILED": {
        const failResource = event.resource;
        console.log(
          "paypal webhook: subscription payment failed",
          failResource.id,
        );
        if (failResource.id) {
          const ownership = await getOwnedPayPalSubscription({
            eventId,
            eventType,
            subscriptionId: failResource.id,
            customId: failResource.custom_id,
          });
          if (!ownership) break;
          await updateOrderPayPalStatusBySubId(
            failResource.id,
            "PAYMENT_FAILED",
            JSON.stringify(failResource),
          );
          await updateLatestOrderSubscriptionLifecycle(failResource.id, {
            subscription_status: "past_due",
            cancel_at_period_end: false,
            provider_event_id: eventId,
          });
        }
        logPayPal("Webhook", "subscription_payment_failed", {
          eventId,
          eventType,
          subscriptionId: failResource.id,
        }, "warn");
        break;
      }

      // 订阅已暂停
      case "BILLING.SUBSCRIPTION.SUSPENDED": {
        const suspendResource = event.resource;
        console.log(
          "paypal webhook: subscription suspended",
          suspendResource.id,
        );
        if (suspendResource.id) {
          const ownership = await getOwnedPayPalSubscription({
            eventId,
            eventType,
            subscriptionId: suspendResource.id,
            customId: suspendResource.custom_id,
          });
          if (!ownership) break;
          await updateOrderPayPalStatusBySubId(
            suspendResource.id,
            "SUSPENDED",
            JSON.stringify(suspendResource),
          );
          await updateLatestOrderSubscriptionLifecycle(suspendResource.id, {
            subscription_status: "suspended",
            cancel_at_period_end: false,
            provider_event_id: eventId,
          });
        }
        logPayPal("Webhook", "subscription_suspended", {
          eventId,
          eventType,
          subscriptionId: suspendResource.id,
        }, "warn");
        break;
      }

      // 订阅已过期
      case "BILLING.SUBSCRIPTION.EXPIRED": {
        const expireResource = event.resource;
        console.log(
          "paypal webhook: subscription expired",
          expireResource.id,
        );
        if (expireResource.id) {
          const ownership = await getOwnedPayPalSubscription({
            eventId,
            eventType,
            subscriptionId: expireResource.id,
            customId: expireResource.custom_id,
          });
          if (!ownership) break;
          await updateOrderPayPalStatusBySubId(
            expireResource.id,
            "EXPIRED",
            JSON.stringify(expireResource),
          );
          await updateLatestOrderSubscriptionLifecycle(expireResource.id, {
            subscription_status: "expired",
            cancel_at_period_end: false,
            cancelled_at:
              expireResource.status_update_time ||
              event.create_time ||
              getIsoTimestr(),
            provider_event_id: eventId,
          });
        }
        logPayPal("Webhook", "subscription_expired", {
          eventId,
          eventType,
          subscriptionId: expireResource.id,
        }, "warn");
        break;
      }

      // 订阅付款完成：首笔 Sale 绑定首次订单，后续 Sale 创建续费订单。
      case "PAYMENT.SALE.COMPLETED": {
        const saleResource = event.resource;
        const billingAgreementId =
          saleResource.billing_agreement_id || saleResource.subscription_id;
        const saleId = saleResource.id;
        if (!billingAgreementId || !saleId) {
          throw new Error("PayPal Sale is missing transaction or subscription id");
        }

        const ownership = await getOwnedPayPalSubscription({
          eventId,
          eventType,
          subscriptionId: billingAgreementId,
          customId: saleResource.custom_id,
        });
        if (!ownership) break;

        const anchorOrder = ownership.order;
        const amountValue =
          saleResource.amount?.total ?? saleResource.amount?.value;
        const currency = String(
          saleResource.amount?.currency ??
            saleResource.amount?.currency_code ??
            "",
        ).toLowerCase();
        if (!currency) {
          throw new Error("PayPal Sale currency is missing");
        }
        const amountPaid = getPayPalMinorUnitAmount(amountValue, currency);
        if (
          amountPaid !== anchorOrder.amount ||
          currency !== anchorOrder.currency.toLowerCase()
        ) {
          throw new Error("PayPal renewal amount or currency mismatch");
        }

        const saleStatus = String(
          saleResource.state || saleResource.status || "completed",
        ).toLowerCase();
        if (saleStatus !== "completed") {
          throw new Error(`PayPal Sale is not completed: ${saleStatus}`);
        }

        const subscription = await getPayPalSubscription(billingAgreementId);
        const expectedPlanId = getExpectedSubscriptionPlanId(
          anchorOrder.order_detail,
        );
        if (expectedPlanId && subscription.plan_id !== expectedPlanId) {
          throw new Error("PayPal renewal Plan does not match anchor order");
        }

        const periodEndIso = subscription.billing_info?.next_billing_time;
        if (!periodEndIso) {
          throw new Error("PayPal subscription next billing time is missing");
        }
        const paidAt =
          saleResource.create_time || event.create_time || getIsoTimestr();
        const periodStart = Math.floor(Date.parse(paidAt) / 1000);
        const periodEnd = Math.floor(Date.parse(periodEndIso) / 1000);
        if (!Number.isFinite(periodStart) || !Number.isFinite(periodEnd)) {
          throw new Error("PayPal subscription billing period is invalid");
        }

        const payment = {
          provider: "paypal" as const,
          eventId: event.id,
          eventType: event.event_type,
          transactionId: saleId,
          subscriptionId: billingAgreementId,
          anchorOrderNo: anchorOrder.order_no,
          credits: anchorOrder.credits,
          amountPaid,
          currency,
          paidAt,
          periodStart,
          periodEnd,
          expiredAt: addHoursIso(periodEndIso, 24),
          paidDetail: JSON.stringify(saleResource),
        };

        const initialSale = isLikelyInitialPayPalSale({
          orderStatus: anchorOrder.status,
          existingTransactionId: anchorOrder.provider_transaction_id,
          saleId,
          salePaidAt: paidAt,
          orderPaidAt: anchorOrder.paid_at,
          orderCreatedAt: anchorOrder.created_at,
        });

        const fulfillment = initialSale
          ? await recordSubscriptionInitialPayment(payment)
          : await fulfillSubscriptionRenewal(payment);

        if (
          initialSale &&
          fulfillment.result === "created" &&
          anchorOrder.credits > 0
        ) {
          await updateAffiliateForOrder(anchorOrder);
        }
        if (!initialSale) {
          await fulfillPendingRetentionRewardForOrderNos({
            anchorOrderNo: anchorOrder.order_no,
            renewalOrderNo: fulfillment.renewal_order_no,
            subscriptionId: billingAgreementId,
          });
        }

        logPayPal("Webhook", "subscription_sale_fulfilled", {
          provider: "paypal",
          eventId,
          eventType,
          subscriptionId: billingAgreementId,
          transactionId: saleId,
          anchorOrderNo: anchorOrder.order_no,
          renewalOrderNo: fulfillment.renewal_order_no,
          amount: amountPaid,
          currency,
          credits: fulfillment.credits_granted,
          result: fulfillment.result,
          paymentKind: initialSale ? "initial" : "renewal",
          durationMs: Date.now() - startedAt,
        });
        break;
      }

      case "PAYMENT.SALE.DENIED": {
        const saleResource = event.resource;
        const billingAgreementId =
          saleResource.billing_agreement_id || saleResource.subscription_id;
        if (billingAgreementId) {
          const ownership = await getOwnedPayPalSubscription({
            eventId,
            eventType,
            subscriptionId: billingAgreementId,
            customId: saleResource.custom_id,
          });
          if (!ownership) break;
          await updateOrderPayPalStatusBySubId(
            billingAgreementId,
            "SALE_DENIED",
            JSON.stringify(saleResource),
          );
          await updateLatestOrderSubscriptionLifecycle(billingAgreementId, {
            subscription_status: "past_due",
            cancel_at_period_end: false,
            provider_event_id: eventId,
          });
        }
        logPayPal("Webhook", "subscription_sale_denied", {
          eventId,
          eventType,
          subscriptionId: billingAgreementId,
          saleId: saleResource.id,
        }, "warn");
        break;
      }

      case "PAYMENT.SALE.REFUNDED":
      case "PAYMENT.SALE.REVERSED": {
        const saleResource = event.resource;
        const billingAgreementId =
          saleResource.billing_agreement_id || saleResource.subscription_id;
        if (billingAgreementId) {
          const ownership = await getOwnedPayPalSubscription({
            eventId,
            eventType,
            subscriptionId: billingAgreementId,
            customId: saleResource.custom_id,
          });
          if (!ownership) break;
        }
        logPayPal("Webhook", "subscription_sale_reversal", {
          eventId,
          eventType,
          subscriptionId: billingAgreementId,
          saleId: saleResource.id,
          saleState: saleResource.state || saleResource.status,
        }, "warn");
        break;
      }

      case "CUSTOMER.DISPUTE.CREATED":
      case "CUSTOMER.DISPUTE.UPDATED":
      case "CUSTOMER.DISPUTE.RESOLVED": {
        const disputeResource = event.resource;
        logPayPal("Webhook", "customer_dispute_event", {
          eventId,
          eventType,
          disputeId: disputeResource.dispute_id || disputeResource.id,
          disputeStatus: disputeResource.status,
          disputeReason: disputeResource.reason,
        }, "warn");
        break;
      }

      default:
        console.log("paypal webhook: unhandled event type:", event.event_type);
    }

    logPayPal("Webhook", "event_processed", {
      eventId,
      eventType,
      durationMs: Date.now() - startedAt,
    });

    // 只有成功接收并处理后才返回 200。
    return Response.json({ message: "ok" });
  } catch (e: any) {
    logPayPal(
      "Webhook",
      "event_failed",
      {
        eventId,
        eventType,
        durationMs: Date.now() - startedAt,
        ...getPayPalErrorSummary(e),
      },
      "error",
    );
    // 临时数据库/内部错误返回 500，让 PayPal 按官方机制重试。
    return Response.json(
      { message: "webhook processing failed" },
      { status: 500 },
    );
  }
}
