import { cancelWaffoSubscription, isWaffoConfigured } from "@/lib/payment/waffo";
import { findOrderBySubId, updateLatestOrderSubscriptionLifecycle } from "@/models/order";
import { getUserUuid } from "@/services/user";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    if (!isWaffoConfigured()) return Response.json({ error: "Waffo is not configured" }, { status: 503 });
    const userUuid = await getUserUuid();
    if (!userUuid) return Response.json({ error: "Authentication required" }, { status: 401 });
    const body = await req.json();
    const orderId = String(body?.order_id || "");
    const reason = String(body?.reason || "Customer requested cancellation").slice(0, 500);
    const order = orderId ? await findOrderBySubId(orderId) : undefined;
    if (!order || order.user_uuid !== userUuid || order.payment_provider !== "waffo") {
      return Response.json({ error: "Subscription not found" }, { status: 404 });
    }
    const result = await cancelWaffoSubscription(orderId);
    const requestedAt = new Date().toISOString();
    await updateLatestOrderSubscriptionLifecycle(orderId, {
      subscription_status: result.status === "canceled" ? "cancelled" : "cancel_scheduled",
      cancel_at_period_end: result.status !== "canceled",
      cancellation_reason: reason,
      cancellation_source: "website",
      cancellation_requested_at: requestedAt,
      ...(result.status === "canceled" ? { cancelled_at: requestedAt } : {}),
    });
    return Response.json({ ok: true, order_id: result.orderId, status: result.status });
  } catch (error) {
    console.error("[Waffo][Subscription] cancellation failed", error);
    return Response.json({ error: "Unable to cancel subscription" }, { status: 500 });
  }
}
