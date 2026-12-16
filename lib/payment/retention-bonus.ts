import type { Credit } from "@/types/credit";
import type { Order } from "@/types/order";

export function getRetentionBonusCredits(credits: number) {
  const percent = Number(process.env.SUBSCRIPTION_RETENTION_BONUS_PERCENT || "10");
  const minimum = Number(process.env.SUBSCRIPTION_RETENTION_BONUS_MIN_CREDITS || "50");
  const maximum = Number(process.env.SUBSCRIPTION_RETENTION_BONUS_MAX_CREDITS || "500");
  const safePercent = Number.isFinite(percent) && percent > 0 ? percent : 10;
  const safeMinimum = Number.isFinite(minimum) && minimum >= 0 ? minimum : 50;
  const safeMaximum =
    Number.isFinite(maximum) && maximum >= safeMinimum ? maximum : 500;
  return Math.min(
    safeMaximum,
    Math.max(safeMinimum, Math.round((credits * safePercent) / 100)),
  );
}

export function getRetentionTransactionNo(subscriptionId: string) {
  return `retention_${subscriptionId}`;
}

export function buildRenewalRetentionCredit(
  original: Pick<
    Order,
    "retention_offer" | "retention_claimed_at" | "credits" | "user_uuid"
  >,
  renewal: Pick<Order, "order_no" | "paid_at" | "created_at" | "expired_at">,
  subscriptionId: string,
): Credit | undefined {
  if (
    original.retention_offer !== "bonus_credits_pending_renewal" ||
    !original.retention_claimed_at
  ) {
    return undefined;
  }
  if (!subscriptionId) throw new Error("Subscription ID is required");
  return {
    trans_no: getRetentionTransactionNo(subscriptionId),
    created_at: renewal.paid_at || renewal.created_at,
    user_uuid: original.user_uuid,
    trans_type: "subscription_retention",
    credits: getRetentionBonusCredits(original.credits),
    order_no: renewal.order_no,
    expired_at: renewal.expired_at,
  };
}
