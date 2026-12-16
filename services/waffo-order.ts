import type { WebhookEvent, WebhookEventData } from "@waffo/pancake-ts";

import catalog from "@/data/waffo-product-catalog.json";
import { amountToMinorUnits, getWaffoEnvironment } from "@/lib/payment/waffo";
import { resolveWaffoPaidPeriod } from "@/lib/payment/waffo-period";
import { insertCreditOnce } from "@/models/credit";
import {
  findOrderByOrderNo,
  findOrderByProviderTransactionId,
  findOrderBySubId,
  insertOrder,
  updateLatestOrderSubscriptionLifecycle,
  updateOrderSubscriptionLifecycleByOrderNo,
  updateOrderWaffoPayment,
} from "@/models/order";
import { updateAffiliateForOrder } from "@/services/affiliate";
import { CreditsTransType, updateCreditForOrder } from "@/services/credit";
import { fulfillPendingRetentionReward } from "@/services/retention-reward";
import type { Order } from "@/types/order";

type WaffoEvent = WebhookEvent<WebhookEventData>;

function orderReference(event: WaffoEvent) {
  return event.data.orderMerchantExternalId || event.data.orderMetadata?.orderNo;
}

function unixSeconds(value?: string) {
  const timestamp = value ? Date.parse(value) : NaN;
  return Number.isFinite(timestamp) ? Math.floor(timestamp / 1000) : undefined;
}

function paidExpiry(order: Order, event: WaffoEvent) {
  return event.data.currentPeriodEnd
    ? new Date(`${event.data.currentPeriodEnd}T23:59:59.999Z`).toISOString()
    : order.expired_at;
}

async function requireOriginalOrder(event: WaffoEvent) {
  const reference = orderReference(event);
  const order = reference ? await findOrderByOrderNo(reference) : undefined;
  if (!order || order.payment_provider !== "waffo") {
    throw new Error(`Waffo order not found: ${reference || "missing reference"}`);
  }
  return order;
}

function verifyPayment(order: Order, event: WaffoEvent) {
  const amount = amountToMinorUnits(event.data.subtotal || event.data.amount);
  if (amount !== order.amount || event.data.currency.toLowerCase() !== order.currency.toLowerCase()) {
    throw new Error("Waffo payment amount or currency mismatch");
  }
}

async function fulfillOneTimePayment(event: WaffoEvent) {
  const order = await requireOriginalOrder(event);
  verifyPayment(order, event);
  const transactionId = event.data.paymentId || event.eventId;
  if (await findOrderByProviderTransactionId(transactionId)) return;
  const updated = await updateOrderWaffoPayment(order.order_no, {
    providerTransactionId: transactionId,
    providerEventId: event.id,
    status: "paid",
    paidAt: event.timestamp,
    paidEmail: event.data.buyerEmail,
    paidDetail: JSON.stringify(event),
  });
  if (updated.credits > 0) await updateCreditForOrder(updated);
  await updateAffiliateForOrder(updated);
}

async function fulfillSubscriptionActivation(event: WaffoEvent) {
  const order = await requireOriginalOrder(event);
  verifyPayment(order, event);
  const updated = await updateOrderWaffoPayment(order.order_no, {
    providerEventId: event.id,
    waffoOrderId: event.data.orderId,
    status: "paid",
    paidAt: event.timestamp,
    paidEmail: event.data.buyerEmail,
    paidDetail: JSON.stringify(event),
    subscriptionStatus: "active",
  });
  await updateOrderSubscriptionLifecycleByOrderNo(order.order_no, {
    subscription_status: "active",
    cancel_at_period_end: false,
    provider_event_id: event.id,
    sub_period_start: unixSeconds(event.data.currentPeriodStart),
    sub_period_end: unixSeconds(event.data.currentPeriodEnd),
    expired_at: paidExpiry(order, event),
  });
  if (updated.credits > 0) await updateCreditForOrder(updated);
  await updateAffiliateForOrder(updated);
}

async function fulfillSubscriptionPayment(event: WaffoEvent) {
  const original = await requireOriginalOrder(event);
  verifyPayment(original, event);
  const transactionId = event.data.paymentId || event.eventId;
  const existingPayment =
    await findOrderByProviderTransactionId(transactionId);
  if (existingPayment?.order_type === "subscription_renewal") {
    await fulfillPendingRetentionReward({
      anchor: original,
      renewal: existingPayment,
      subscriptionId: event.data.orderId || original.sub_id || "",
    });
    return;
  }
  if (existingPayment) return;

  // Waffo sends both subscription.activated and subscription.payment_succeeded
  // for the first charge. The first payment belongs to the initial local order.
  if (!original.provider_transaction_id) {
    const updated = await updateOrderWaffoPayment(original.order_no, {
      providerTransactionId: transactionId,
      providerEventId: event.id,
      waffoOrderId: event.data.orderId,
      status: "paid",
      paidAt: event.timestamp,
      paidEmail: event.data.buyerEmail,
      paidDetail: JSON.stringify(event),
      subscriptionStatus: "active",
      subTimes: 1,
    });
    await updateOrderSubscriptionLifecycleByOrderNo(original.order_no, {
      subscription_status: "active",
      cancel_at_period_end: false,
      provider_event_id: event.id,
      sub_period_start: unixSeconds(event.data.currentPeriodStart),
      sub_period_end: unixSeconds(event.data.currentPeriodEnd),
      expired_at: paidExpiry(original, event),
    });
    if (updated.credits > 0) await updateCreditForOrder(updated);
    await updateAffiliateForOrder(updated);
    return;
  }

  const paidPeriod = resolveWaffoPaidPeriod(
    original,
    event.data,
    event.timestamp,
  );
  const orderNo = `waffo-renewal-${transactionId}`;
  const renewal: Order = {
    order_no: orderNo,
    created_at: event.timestamp,
    user_uuid: original.user_uuid,
    user_email: event.data.buyerEmail || original.user_email,
    amount: amountToMinorUnits(event.data.subtotal || event.data.amount),
    interval: original.interval,
    expired_at: paidPeriod.expiredAt,
    status: "paid",
    credits: original.credits,
    currency: event.data.currency.toLowerCase(),
    product_id: original.product_id,
    product_name: original.product_name,
    valid_months: original.valid_months,
    payment_provider: "waffo",
    sub_id: event.data.orderId || original.sub_id,
    order_type: "subscription_renewal",
    renewal_of_order_no: original.order_no,
    provider_transaction_id: transactionId,
    provider_event_id: event.id,
    subscription_status: "renewed",
    sub_period_start: paidPeriod.periodStart,
    sub_period_end: paidPeriod.periodEnd,
    paid_at: event.timestamp,
    paid_email: event.data.buyerEmail || original.user_email,
    paid_detail: JSON.stringify(event),
    order_detail: JSON.stringify({ provider: "waffo", event_id: event.id }),
  };
  try {
    await insertOrder(renewal);
  } catch (error) {
    const existing = await findOrderByOrderNo(orderNo);
    if (!existing) throw error;
  }
  await updateCreditForOrder(renewal);
  await fulfillPendingRetentionReward({
    anchor: original,
    renewal,
    subscriptionId: event.data.orderId || original.sub_id || "",
  });
  await updateLatestOrderSubscriptionLifecycle(event.data.orderId || original.sub_id || "", {
    subscription_status: "active",
    cancel_at_period_end: false,
    provider_event_id: event.id,
    sub_period_start: paidPeriod.periodStart,
    sub_period_end: paidPeriod.periodEnd,
    expired_at: paidPeriod.expiredAt,
  });
}

async function updateSubscriptionLifecycle(event: WaffoEvent) {
  const order = event.data.orderId ? await findOrderBySubId(event.data.orderId) : await requireOriginalOrder(event);
  if (!order) throw new Error(`Waffo subscription not found: ${event.data.orderId}`);
  const status = event.eventType === "subscription.canceling"
    ? "cancel_scheduled"
    : event.eventType === "subscription.canceled"
      ? "cancelled"
      : event.eventType === "subscription.past_due" ? "past_due" : "active";
  const canceling = status === "cancel_scheduled";
  const cancelled = status === "cancelled";
  await updateOrderSubscriptionLifecycleByOrderNo(order.order_no, {
    subscription_status: status,
    cancel_at_period_end: canceling,
    provider_event_id: event.id,
    sub_period_start: unixSeconds(event.data.currentPeriodStart),
    sub_period_end: unixSeconds(event.data.currentPeriodEnd),
    expired_at: paidExpiry(order, event),
    ...(canceling || cancelled ? {
      cancellation_source: "waffo",
      cancellation_reason: order.cancellation_reason || "provider_cancelled",
      cancellation_requested_at: order.cancellation_requested_at || event.timestamp,
    } : {}),
    ...(cancelled ? { cancelled_at: event.data.canceledAt || event.timestamp } : {}),
  });
}

async function handleRefund(event: WaffoEvent, succeeded: boolean) {
  const order = event.data.paymentId
    ? await findOrderByProviderTransactionId(event.data.paymentId)
    : await requireOriginalOrder(event);
  if (!order) throw new Error(`Waffo refund order not found: ${event.data.paymentId}`);
  await updateOrderWaffoPayment(order.order_no, {
    providerTransactionId: order.provider_transaction_id,
    providerEventId: event.id,
    paidDetail: JSON.stringify(event),
  });
  if (!succeeded || order.credits <= 0) return;
  const refundedAmount = amountToMinorUnits(event.data.amount);
  const ratio = order.amount > 0 ? Math.min(refundedAmount / order.amount, 1) : 1;
  await insertCreditOnce({
    trans_no: `payment_refund:waffo:${event.eventId}`,
    created_at: event.timestamp,
    user_uuid: order.user_uuid,
    trans_type: CreditsTransType.PaymentRefund,
    credits: -Math.max(1, Math.round(order.credits * ratio)),
    order_no: order.order_no,
    expired_at: order.expired_at,
  });
}

export async function handleWaffoWebhook(event: WaffoEvent) {
  if (event.mode !== getWaffoEnvironment()) throw new Error("Unexpected Waffo webhook environment");
  if (event.storeId !== catalog.storeId) throw new Error("Unexpected Waffo webhook store");
  switch (event.eventType) {
    case "order.completed": return fulfillOneTimePayment(event);
    case "subscription.activated": return fulfillSubscriptionActivation(event);
    case "subscription.payment_succeeded": return fulfillSubscriptionPayment(event);
    case "subscription.canceling":
    case "subscription.uncanceled":
    case "subscription.updated":
    case "subscription.canceled":
    case "subscription.past_due": return updateSubscriptionLifecycle(event);
    case "refund.succeeded": return handleRefund(event, true);
    case "refund.failed": return handleRefund(event, false);
    default: console.info("[Waffo][Webhook] ignored event", event.eventType);
  }
}
