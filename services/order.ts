import {
  CreditsTransType,
  increaseCredits,
  updateCreditForOrder,
} from "./credit";
import {
  findOrderByOrderNo,
  updateOrderStatus,
  updateOrderStripeSubscriptionLink,
} from "@/models/order";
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
