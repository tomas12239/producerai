import { getSupabaseAdminClient } from "@/models/db-admin";
import { getTableName } from "@/models/db";

export interface RenewalPayment {
  provider: "stripe" | "paypal";
  eventId: string;
  eventType: string;
  transactionId: string;
  subscriptionId: string;
  anchorOrderNo: string;
  credits: number;
  amountPaid: number;
  currency: string;
  paidAt: string;
  periodStart?: number;
  periodEnd?: number;
  expiredAt: string;
  paidDetail: string;
}

export interface FulfillmentResult {
  result: "created" | "duplicate";
  renewal_order_no: string;
  credits_granted: number;
  transaction_id: string;
}

function firstRpcRow(data: unknown): FulfillmentResult {
  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row !== "object") {
    throw new Error("subscription fulfillment RPC returned no result");
  }
  return row as FulfillmentResult;
}

function validatePaymentForRpc(payment: RenewalPayment) {
  if (
    !payment.eventId ||
    !payment.eventType ||
    !payment.transactionId ||
    !payment.subscriptionId ||
    !payment.anchorOrderNo
  ) {
    throw new Error("subscription payment identifiers are required");
  }
  if (
    !Number.isSafeInteger(payment.amountPaid) ||
    payment.amountPaid < 0
  ) {
    throw new Error("subscription payment amount must be a non-negative integer");
  }
  if (!Number.isSafeInteger(payment.credits) || payment.credits <= 0) {
    throw new Error("subscription renewal credits must be a positive integer");
  }
  if (
    (payment.periodStart !== undefined &&
      !Number.isSafeInteger(payment.periodStart)) ||
    (payment.periodEnd !== undefined &&
      !Number.isSafeInteger(payment.periodEnd))
  ) {
    throw new Error("subscription payment period must use Unix seconds");
  }
  if (!Number.isFinite(Date.parse(payment.paidAt))) {
    throw new Error("subscription payment paidAt is invalid");
  }
  if (!Number.isFinite(Date.parse(payment.expiredAt))) {
    throw new Error("subscription payment expiredAt is invalid");
  }
}

export async function fulfillSubscriptionRenewal(
  payment: RenewalPayment,
): Promise<FulfillmentResult> {
  validatePaymentForRpc(payment);
  const { data, error } = await getSupabaseAdminClient().rpc(
    getTableName("fulfill_subscription_renewal"),
    {
      p_provider: payment.provider,
      p_event_id: payment.eventId,
      p_event_type: payment.eventType,
      p_transaction_id: payment.transactionId,
      p_subscription_id: payment.subscriptionId,
      p_anchor_order_no: payment.anchorOrderNo,
      p_amount: payment.amountPaid,
      p_currency: payment.currency.toLowerCase(),
      p_paid_at: payment.paidAt,
      p_period_start: payment.periodStart ?? null,
      p_period_end: payment.periodEnd ?? null,
      p_expired_at: payment.expiredAt,
      p_paid_detail: payment.paidDetail,
    },
  );

  if (error) throw error;
  return firstRpcRow(data);
}

export async function recordSubscriptionInitialPayment(
  payment: RenewalPayment,
): Promise<FulfillmentResult> {
  validatePaymentForRpc(payment);
  const { data, error } = await getSupabaseAdminClient().rpc(
    getTableName("record_subscription_initial_payment"),
    {
      p_provider: payment.provider,
      p_event_id: payment.eventId,
      p_event_type: payment.eventType,
      p_transaction_id: payment.transactionId,
      p_subscription_id: payment.subscriptionId,
      p_anchor_order_no: payment.anchorOrderNo,
      p_amount: payment.amountPaid,
      p_currency: payment.currency.toLowerCase(),
      p_paid_at: payment.paidAt,
      p_period_start: payment.periodStart ?? null,
      p_period_end: payment.periodEnd ?? null,
      p_expired_at: payment.expiredAt,
      p_paid_detail: payment.paidDetail,
    },
  );

  if (error) throw error;
  return firstRpcRow(data);
}
