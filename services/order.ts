import {
  CreditsTransType,
  increaseCredits,
  updateCreditForOrder,
} from "./credit";
import {
  findOrderByOrderNo,
  findRecentPendingStripeOrdersByUserUuid,
  updateOrderStatus,
  updateOrderStripeSubscriptionLink,
} from "@/models/order";
import { fetchWithTimeout } from "@/lib/fetch-with-timeout";
import { getIsoTimestr, getOneYearLaterTimestr } from "@/lib/time";

import Stripe from "stripe";
import { updateAffiliateForOrder } from "./affiliate";

function stripeId(value: string | { id: string } | null | undefined) {
  return typeof value === "string" ? value : value?.id;
}

export async function handleOrderSession(
  session: Stripe.Checkout.Session,
  providerEventId?: string,
) {
  try {
    if (
      !session ||
      !session.metadata ||
      !session.metadata.order_no ||
      session.payment_status !== "paid"
    ) {
      throw new Error("invalid session");
    }

    const order_no = session.metadata.order_no;
    const paid_email =
      session.customer_details?.email || session.customer_email || "";
    const paid_detail = JSON.stringify(session);

    const order = await findOrderByOrderNo(order_no);
    if (!order || !["created", "paid"].includes(order.status)) {
      throw new Error("invalid order");
    }

    const paid_at = getIsoTimestr();
    if (order.status === "created") {
      await updateOrderStatus(order_no, "paid", paid_at, paid_email, paid_detail);
    }

    const subscriptionId = stripeId(session.subscription);
    if (subscriptionId) {
      await updateOrderStripeSubscriptionLink(
        order_no,
        subscriptionId,
        stripeId(session.invoice),
        providerEventId,
      );
    }

    if (order.user_uuid) {
      if (order.credits > 0) {
        // increase credits for paied order
        await updateCreditForOrder(order);
      }

      // update affiliate for paied order
      await updateAffiliateForOrder(order);
    }

    console.log(
      "handle order session successed: ",
      order_no,
      paid_at,
      paid_email,
      paid_detail
    );
  } catch (e) {
    console.log("handle order session failed: ", e);
    throw e;
  }
}

/**
 * Authoritative silent reconciliation for recent pending Stripe Checkout orders.
 * Shared live Stripe accounts at the 16/16 webhook endpoint cap rely on /pay-success
 * plus this fail-open reconciliation so users who close the browser early still receive credits.
 */
export async function reconcilePendingStripeOrdersForUser(
  userUuid: string,
): Promise<number> {
  const stripeKey = process.env.STRIPE_PRIVATE_KEY || "";
  if (!userUuid || !stripeKey) return 0;

  const pendingOrders = await findRecentPendingStripeOrdersByUserUuid(userUuid, 3);
  if (!pendingOrders.length) return 0;

  let reconciled = 0;
  for (const order of pendingOrders) {
    const sessionId = order.stripe_session_id;
    if (!sessionId || !sessionId.startsWith("cs_")) continue;
    try {
      const response = await fetchWithTimeout(
        `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
        {
          method: "GET",
          headers: { Authorization: `Bearer ${stripeKey}` },
          timeout: 5000,
        },
      );
      if (!response.ok) continue;
      const session = (await response.json()) as Stripe.Checkout.Session;
      if (
        session?.payment_status === "paid" &&
        session?.metadata?.order_no === order.order_no
      ) {
        await handleOrderSession(session);
        reconciled += 1;
      }
    } catch (err) {
      console.warn("[Stripe][Reconcile] session check failed:", order.order_no, err);
    }
  }
  return reconciled;
}
