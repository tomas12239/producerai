import { createWaffoRefundTicket, isWaffoConfigured, queryWaffo } from "@/lib/payment/waffo";
import { findOrderByOrderNo } from "@/models/order";
import { getUserUuid } from "@/services/user";

export const runtime = "nodejs";

type PaymentLookup = { payments: Array<{ id: string; status: string; createdAt: string }> };

export async function POST(req: Request) {
  try {
    if (!isWaffoConfigured()) return Response.json({ error: "Waffo is not configured" }, { status: 503 });
    const userUuid = await getUserUuid();
    if (!userUuid) return Response.json({ error: "Authentication required" }, { status: 401 });
    const body = await req.json();
    const orderNo = String(body?.order_no || "");
    const reason = String(body?.reason || "").trim();
    const requestedAmount = body?.amount === undefined ? undefined : Number(body.amount);
    if (!orderNo || reason.length < 5 || reason.length > 500) {
      return Response.json({ error: "Invalid refund request" }, { status: 400 });
    }
    const order = await findOrderByOrderNo(orderNo);
    if (!order || order.user_uuid !== userUuid || order.payment_provider !== "waffo" || order.status !== "paid") {
      return Response.json({ error: "Order not found" }, { status: 404 });
    }
    const amount = requestedAmount ?? order.amount;
    if (!Number.isSafeInteger(amount) || amount <= 0 || amount > order.amount) {
      return Response.json({ error: "Invalid refund amount" }, { status: 400 });
    }
    let paymentId = order.provider_transaction_id?.startsWith("PAY_") ? order.provider_transaction_id : undefined;
    if (!paymentId) {
      const result = await queryWaffo<PaymentLookup>(
        `query($ref: String!) { payments(filter: { orderMerchantExternalId: { eq: $ref }, status: { eq: "succeeded" } }, orderBy: [created_at_desc]) { id status createdAt } }`,
        { ref: order.renewal_of_order_no || order.order_no },
      );
      if (result.errors?.length) throw new Error(result.errors[0].message);
      paymentId = result.data?.payments?.[0]?.id;
    }
    if (!paymentId) return Response.json({ error: "Waffo payment not found" }, { status: 409 });
    const ticket = await createWaffoRefundTicket(userUuid, {
      paymentId,
      reason,
      requestedAmount: { amount: (amount / 100).toFixed(2), currency: order.currency.toUpperCase() },
      refundTicketMerchantExternalId: `refund-${order.order_no}-${Date.now()}`.slice(0, 128),
      metadata: { orderNo: order.order_no, userUuid },
    });
    return Response.json({ ok: true, ticket_id: ticket.id, status: ticket.status });
  } catch (error) {
    console.error("[Waffo][Refund] failed", error);
    return Response.json({ error: "Unable to request refund" }, { status: 500 });
  }
}
