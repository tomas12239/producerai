import { Order } from "@/types/order";
import { getSupabaseClient, getTableName } from "@/models/db";

export enum OrderStatus {
  Created = "created",
  Paid = "paid",
  Deleted = "deleted",
}

export type SubscriptionLifecycleUpdate = Pick<
  Order,
  | "subscription_status"
  | "cancel_at_period_end"
  | "cancellation_reason"
  | "cancellation_source"
  | "cancellation_requested_at"
  | "cancelled_at"
  | "retention_offer"
  | "retention_claimed_at"
  | "provider_event_id"
  | "sub_period_start"
  | "sub_period_end"
  | "expired_at"
>;

export async function insertOrder(order: Order) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.from(getTableName("orders")).insert(order);

  if (error) {
    throw error;
  }

  return data;
}

export async function findOrderByOrderNo(
  order_no: string
): Promise<Order | undefined> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(getTableName("orders"))
    .select("*")
    .eq("order_no", order_no)
    .single();

  if (error) {
    return undefined;
  }

  return data;
}

export async function findOrderByCheckoutAttemptId(
  user_uuid: string,
  checkout_attempt_id: string,
): Promise<Order | undefined> {
  const { data, error } = await getSupabaseClient()
    .from(getTableName("orders"))
    .select("*")
    .eq("user_uuid", user_uuid)
    .like("order_detail", `%${checkout_attempt_id}%`)
    .order("created_at", { ascending: true })
    .limit(10);

  if (error || !data) return undefined;

  const matches = data.filter((order) => {
    if (!order.order_detail) return false;
    try {
      const detail = JSON.parse(order.order_detail);
      return detail?.checkout_attempt_id === checkout_attempt_id;
    } catch {
      return false;
    }
  });

  return matches.find(
    (order) => {
      const paymentOrder = order as Order & {
        paypal_order_id?: string;
      };
      return Boolean(
        paymentOrder.stripe_session_id ||
        paymentOrder.paypal_order_id ||
        paymentOrder.sub_id
      );
    },
  ) || matches[0];
}

export async function findOrderByPayPalOrderId(
  paypal_order_id: string,
): Promise<Order | undefined> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(getTableName("orders"))
    .select("*")
    .eq("paypal_order_id", paypal_order_id)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  if (error) {
    return undefined;
  }

  return data;
}

export async function getFirstPaidOrderByUserUuid(
  user_uuid: string
): Promise<Order | undefined> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(getTableName("orders"))
    .select("*")
    .eq("user_uuid", user_uuid)
    .eq("status", "paid")
    .order("created_at", { ascending: true })
    .limit(1)
    .single();

  if (error) {
    return undefined;
  }

  return data;
}

export async function getFirstPaidOrderByUserEmail(
  user_email: string
): Promise<Order | undefined> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(getTableName("orders"))
    .select("*")
    .eq("user_email", user_email)
    .eq("status", "paid")
    .order("created_at", { ascending: true })
    .limit(1)
    .single();

  if (error) {
    return undefined;
  }

  return data;
}

export async function updateOrderStatus(
  order_no: string,
  status: string,
  paid_at: string,
  paid_email: string,
  paid_detail: string
) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(getTableName("orders"))
    .update({ status, paid_at, paid_detail, paid_email })
    .eq("order_no", order_no);

  if (error) {
    throw error;
  }

  return data;
}

export async function updateOrderSession(
  order_no: string,
  session_id: string,
  order_detail: string,
  provider?: string
) {
  const supabase = getSupabaseClient();
  const updateData: any = { order_detail, payment_provider: provider || 'stripe' };

  if (provider === 'paypal') {
    updateData.paypal_order_id = session_id;
  } else {
    updateData.stripe_session_id = session_id;
  }

  const { data, error } = await supabase
    .from(getTableName("orders"))
    .update(updateData)
    .eq("order_no", order_no);

  if (error) {
    throw error;
  }

  return data;
}

export async function updateOrderWaffoSession(order_no: string, order_detail: string) {
  const { data, error } = await getSupabaseClient()
    .from(getTableName("orders"))
    .update({ order_detail, payment_provider: "waffo" })
    .eq("order_no", order_no);
  if (error) throw error;
  return data;
}

export async function updateOrderWaffoPayment(
  order_no: string,
  update: {
    providerTransactionId?: string;
    providerEventId?: string;
    waffoOrderId?: string;
    status?: string;
    paidAt?: string;
    paidEmail?: string;
    paidDetail?: string;
    subscriptionStatus?: Order["subscription_status"];
    subTimes?: number;
  },
) {
  const values: Partial<Order> = { payment_provider: "waffo" };
  if (update.providerTransactionId) values.provider_transaction_id = update.providerTransactionId;
  if (update.providerEventId) values.provider_event_id = update.providerEventId;
  if (update.waffoOrderId) values.sub_id = update.waffoOrderId;
  if (update.status) values.status = update.status;
  if (update.paidAt) values.paid_at = update.paidAt;
  if (update.paidEmail) {
    values.paid_email = update.paidEmail;
    values.user_email = update.paidEmail;
  }
  if (update.paidDetail) values.paid_detail = update.paidDetail;
  if (update.subscriptionStatus) values.subscription_status = update.subscriptionStatus;
  if (update.subTimes !== undefined) values.sub_times = update.subTimes;

  const { data, error } = await getSupabaseClient()
    .from(getTableName("orders"))
    .update(values)
    .eq("order_no", order_no)
    .select("*")
    .single();
  if (error) throw error;
  return data as Order;
}

export async function findOrderByProviderTransactionId(
  provider_transaction_id: string,
): Promise<Order | undefined> {
  const { data, error } = await getSupabaseClient()
    .from(getTableName("orders"))
    .select("*")
    .eq("provider_transaction_id", provider_transaction_id)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();
  return error ? undefined : data;
}

export async function updateOrderStripeSubscriptionLink(
  order_no: string,
  sub_id: string,
  provider_transaction_id?: string,
  provider_event_id?: string,
) {
  const updateData: Partial<Order> = {
    sub_id,
    payment_provider: "stripe",
    order_type: "subscription_initial",
    subscription_status: "active",
    cancel_at_period_end: false,
  };
  if (provider_transaction_id) updateData.provider_transaction_id = provider_transaction_id;
  if (provider_event_id) updateData.provider_event_id = provider_event_id;

  const { data, error } = await getSupabaseClient()
    .from(getTableName("orders"))
    .update(updateData)
    .eq("order_no", order_no);

  if (error) throw error;
  return data;
}

export async function updateOrderPayPalCapture(
  order_no: string,
  status: string,
  paid_at: string,
  paid_email: string,
  paid_detail: string,
  paypal_capture_id: string,
  paypal_payer_email: string,
  paypal_status: string,
) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(getTableName("orders"))
    .update({
      status,
      paid_at,
      paid_email,
      paid_detail,
      paypal_capture_id,
      paypal_payer_email,
      paypal_status,
    })
    .eq("order_no", order_no);

  if (error) {
    throw error;
  }

  return data;
}

/**
 * 更新 PayPal 订阅订单状态
 * 记录 subscription_id 和相关状态
 */
export async function updateOrderPayPalSubscription(
  order_no: string,
  status: string,
  paid_at: string,
  paid_email: string,
  paid_detail: string,
  paypal_subscription_id: string,
  provider_event_id?: string,
) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(getTableName("orders"))
    .update({
      status,
      paid_at,
      paid_email,
      paid_detail,
      sub_id: paypal_subscription_id,
      paypal_status: status,
      order_type: "subscription_initial",
      subscription_status: "active",
      cancel_at_period_end: false,
      ...(provider_event_id ? { provider_event_id } : {}),
    })
    .eq("order_no", order_no);

  if (error) {
    throw error;
  }

  return data;
}

export async function updateOrderPayPalSubscriptionSession(
  order_no: string,
  paypal_subscription_id: string,
  order_detail: string
) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(getTableName("orders"))
    .update({
      sub_id: paypal_subscription_id,
      order_detail,
      payment_provider: "paypal",
      paypal_status: "APPROVAL_PENDING",
      order_type: "subscription_initial",
      subscription_status: "pending",
    })
    .eq("order_no", order_no);

  if (error) {
    throw error;
  }

  return data;
}

/**
 * Smart Buttons 订阅流程在 SDK 创建 Subscription 前先准备 Product/Plan。
 * 此阶段还没有 subscription id，只保存 PayPal catalog 信息。
 */
export async function updateOrderPayPalPlanSession(
  order_no: string,
  order_detail: string,
  paypal_status: "PLAN_CREATED" | "PLAN_REUSED" | "PLAN_FIXED" = "PLAN_FIXED",
) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(getTableName("orders"))
    .update({
      order_detail,
      payment_provider: "paypal",
      paypal_status,
    })
    .eq("order_no", order_no);

  if (error) {
    throw error;
  }

  return data;
}

export async function updateOrderPayPalStatusBySubId(
  sub_id: string,
  paypal_status: string,
  paid_detail?: string,
) {
  const order = await findOrderBySubId(sub_id);
  if (!order) return undefined;

  const supabase = getSupabaseClient();
  const updateData: Record<string, string> = { paypal_status };
  if (paid_detail) {
    updateData.paid_detail = paid_detail;
  }

  const { data, error } = await supabase
    .from(getTableName("orders"))
    .update(updateData)
    .eq("order_no", order.order_no);

  if (error) {
    throw error;
  }

  return data;
}

export async function updateOrderPayPalStatusByOrderNo(
  order_no: string,
  paypal_status: string,
  paid_detail?: string,
) {
  const supabase = getSupabaseClient();
  const updateData: Record<string, string> = { paypal_status };
  if (paid_detail) {
    updateData.paid_detail = paid_detail;
  }

  const { data, error } = await supabase
    .from(getTableName("orders"))
    .update(updateData)
    .eq("order_no", order_no);

  if (error) {
    throw error;
  }

  return data;
}

export async function updateOrderSubscriptionLifecycleByOrderNo(
  order_no: string,
  update: Partial<SubscriptionLifecycleUpdate>,
) {
  const { data, error } = await getSupabaseClient()
    .from(getTableName("orders"))
    .update(update)
    .eq("order_no", order_no)
    .select("*")
    .single();

  if (error) throw error;
  return data as Order;
}

export async function updateLatestOrderSubscriptionLifecycle(
  sub_id: string,
  update: Partial<SubscriptionLifecycleUpdate>,
) {
  const order = await findOrderBySubId(sub_id);
  if (!order) return undefined;
  return updateOrderSubscriptionLifecycleByOrderNo(order.order_no, update);
}

export async function updateOrderSubscription(
  order_no: string,
  sub_id: string,
  sub_interval_count: number,
  sub_cycle_anchor: number,
  sub_period_end: number,
  sub_period_start: number,
  status: string,
  paid_at: string,
  sub_times: number,
  paid_email: string,
  paid_detail: string
) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(getTableName("orders"))
    .update({
      sub_id,
      sub_interval_count,
      sub_cycle_anchor,
      sub_period_end,
      sub_period_start,
      status,
      paid_at,
      sub_times,
      paid_email,
      paid_detail,
    })
    .eq("order_no", order_no);

  if (error) {
    throw error;
  }

  return data;
}

export async function getOrdersByUserUuid(
  user_uuid: string
): Promise<Order[] | undefined> {
  const now = new Date().toISOString();
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(getTableName("orders"))
    .select("*")
    .eq("user_uuid", user_uuid)
    .eq("status", "paid")
    .order("created_at", { ascending: false });
  // .gte("expired_at", now);

  if (error) {
    return undefined;
  }

  return data;
}

export async function getOrdersByUserEmail(
  user_email: string
): Promise<Order[] | undefined> {
  const now = new Date().toISOString();
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(getTableName("orders"))
    .select("*")
    .eq("user_email", user_email)
    .eq("status", "paid")
    .order("created_at", { ascending: false });
  // .gte("expired_at", now);

  if (error) {
    return undefined;
  }

  return data;
}

export async function getOrdersByPaidEmail(
  paid_email: string
): Promise<Order[] | undefined> {
  const now = new Date().toISOString();
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(getTableName("orders"))
    .select("*")
    .eq("paid_email", paid_email)
    .eq("status", "paid")
    .order("created_at", { ascending: false });
  // .gte("expired_at", now);

  if (error) {
    return undefined;
  }

  return data;
}

/**
 * 通过 PayPal subscription_id 查找订单
 */
export async function findOrderBySubId(
  sub_id: string
): Promise<Order | undefined> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(getTableName("orders"))
    .select("*")
    .eq("sub_id", sub_id)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  if (error) {
    return undefined;
  }

  return data;
}


export async function findInitialSubscriptionOrder(
  sub_id: string,
  payment_provider?: string,
): Promise<Order | undefined> {
  let query = getSupabaseClient()
    .from(getTableName("orders"))
    .select("*")
    .eq("sub_id", sub_id)
    .or("order_type.is.null,order_type.eq.subscription_initial")
    .order("created_at", { ascending: true })
    .limit(1);

  if (payment_provider) {
    query = query.eq("payment_provider", payment_provider);
  }

  const { data, error } = await query.single();
  if (error) return undefined;
  return data;
}

export async function findRecentPendingStripeOrdersByUserUuid(
  user_uuid: string,
  limit = 3,
): Promise<Order[]> {
  const since = new Date(Date.now() - 72 * 60 * 60 * 1000).toISOString();
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(getTableName("orders"))
    .select("*")
    .eq("user_uuid", user_uuid)
    .eq("payment_provider", "stripe")
    .eq("status", "created")
    .not("stripe_session_id", "is", null)
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error || !data) {
    return [];
  }

  return data;
}

export async function getPaiedOrders(
  page: number,
  limit: number
): Promise<Order[] | undefined> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(getTableName("orders"))
    .select("*")
    .eq("status", "paid")
    .order("created_at", { ascending: false })
    .range((page - 1) * limit, page * limit);

  if (error) {
    return undefined;
  }

  return data;
}
