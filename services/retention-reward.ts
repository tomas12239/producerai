import { buildRenewalRetentionCredit } from "@/lib/payment/retention-bonus";
import { insertCreditOnce } from "@/models/credit";
import {
  findOrderByOrderNo,
  updateOrderSubscriptionLifecycleByOrderNo,
} from "@/models/order";
import type { Order } from "@/types/order";

export async function fulfillPendingRetentionReward(params: {
  anchor: Order;
  renewal: Order;
  subscriptionId: string;
}) {
  const credit = buildRenewalRetentionCredit(
    params.anchor,
    params.renewal,
    params.subscriptionId,
  );
  if (!credit) return false;
  await insertCreditOnce(credit);
  await updateOrderSubscriptionLifecycleByOrderNo(params.anchor.order_no, {
    retention_offer: "bonus_credits",
  });
  return true;
}

export async function fulfillPendingRetentionRewardForOrderNos(params: {
  anchorOrderNo: string;
  renewalOrderNo: string;
  subscriptionId: string;
}) {
  const [anchor, renewal] = await Promise.all([
    findOrderByOrderNo(params.anchorOrderNo),
    findOrderByOrderNo(params.renewalOrderNo),
  ]);
  if (!anchor || !renewal) {
    throw new Error("Retention reward orders were not found");
  }
  return fulfillPendingRetentionReward({
    anchor,
    renewal,
    subscriptionId: params.subscriptionId,
  });
}
