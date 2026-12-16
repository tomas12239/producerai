import {
  findInitialSubscriptionOrder,
  findOrderByOrderNo,
  findOrderBySubId,
} from "@/models/order";
import { Order } from "@/types/order";

export type EventOwnership =
  | {
      result: "owned";
      subscriptionId?: string;
      anchorOrderNo?: string;
      order: Order;
    }
  | { result: "unrelated"; reason: string }
  | {
      result: "owned_but_missing";
      subscriptionId?: string;
      anchorOrderNo?: string;
      reason: string;
    };

function normalizeProject(value?: string | null) {
  return (value || "").trim().toLowerCase();
}

function getProjectAliases() {
  const configured = [
    process.env.PAYMENT_PROJECT_SLUG,
    process.env.NEXT_PUBLIC_PROJECT_NAME,
    ...(process.env.PAYMENT_PROJECT_ALIASES || "").split(","),
  ];

  return new Set(
    [
      "producerai",
      ...configured,
    ]
      .map(normalizeProject)
      .filter(Boolean),
  );
}

export function isCurrentProject(project?: string | null) {
  const normalized = normalizeProject(project);
  return Boolean(normalized && getProjectAliases().has(normalized));
}

export async function resolveStripeEventOwnership(params: {
  subscriptionId?: string;
  anchorOrderNo?: string;
  project?: string | null;
}): Promise<EventOwnership> {
  const { subscriptionId, anchorOrderNo, project } = params;

  if (subscriptionId) {
    const localSubscription = await findOrderBySubId(subscriptionId);
    if (localSubscription) {
      const anchor =
        (await findInitialSubscriptionOrder(
          subscriptionId,
          localSubscription.payment_provider || "stripe",
        )) || localSubscription;
      return {
        result: "owned",
        subscriptionId,
        anchorOrderNo: anchor.order_no,
        order: anchor,
      };
    }
  }

  if (anchorOrderNo) {
    const localOrder = await findOrderByOrderNo(anchorOrderNo);
    if (localOrder) {
      return {
        result: "owned",
        subscriptionId: subscriptionId || localOrder.sub_id,
        anchorOrderNo: localOrder.order_no,
        order: localOrder,
      };
    }
  }

  if (isCurrentProject(project)) {
    return {
      result: "owned_but_missing",
      subscriptionId,
      anchorOrderNo,
      reason: "producerai metadata present but no local order exists",
    };
  }

  return {
    result: "unrelated",
    reason: project
      ? `project metadata belongs to another site: ${project}`
      : "subscription and order are not present in the local database",
  };
}

export async function resolvePayPalEventOwnership(params: {
  subscriptionId?: string;
  customId?: string | null;
}): Promise<EventOwnership> {
  const { subscriptionId, customId } = params;

  if (subscriptionId) {
    const anchor = await findInitialSubscriptionOrder(subscriptionId, "paypal");
    if (anchor) {
      return {
        result: "owned",
        subscriptionId,
        anchorOrderNo: anchor.order_no,
        order: anchor,
      };
    }
  }

  if (customId) {
    const order = await findOrderByOrderNo(customId);
    if (order) {
      if (subscriptionId && order.sub_id && order.sub_id !== subscriptionId) {
        return {
          result: "owned_but_missing",
          subscriptionId,
          anchorOrderNo: order.order_no,
          reason: "PayPal custom_id maps to an order with a different subscription",
        };
      }
      return {
        result: "owned",
        subscriptionId: subscriptionId || order.sub_id,
        anchorOrderNo: order.order_no,
        order,
      };
    }
  }

  return {
    result: "unrelated",
    reason: "PayPal subscription is not present in the local database",
  };
}
