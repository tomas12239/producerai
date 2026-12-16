import {
  assertAnywayOrg,
  buildMerchantReference,
  extractOrderNoFromMerchantRef,
  fetchAnywayOrder,
  getAnywayOrgId,
  getAnywaySiteSlug,
  isAnywayConfigured,
  parseProductMap,
  sha256Hex,
  verifyAnywayWebhook,
} from "@/lib/payment/anyway";
import { findOrderByOrderNo, insertOrder, updateOrderStatus } from "@/models/order";
import { updateCreditForOrder } from "@/services/credit";
import type { Order } from "@/types/order";

export async function GET(req: Request) {
  return Response.json(
    {
      ok: true,
      provider: "anyway",
      site: getAnywaySiteSlug(),
      orgId: getAnywayOrgId(),
      configured: isAnywayConfigured(req),
      bridge: req.headers.get("x-cf-anyway-edge-bridge") === "1",
      skuCount: Object.keys(parseProductMap()).length,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(req: Request) {
  try {
    const rawBody = await req.text();
    await verifyAnywayWebhook({
      rawBody,
      webhookId: req.headers.get("webhook-id"),
      timestamp: req.headers.get("webhook-timestamp"),
      signature: req.headers.get("webhook-signature"),
    });

    const eventId = req.headers.get("webhook-id") || "";
    const event = JSON.parse(rawBody) as {
      type?: string;
      data?: {
        order?: {
          orderId?: string;
          id?: string;
          orgId?: string;
          merchantReference?: string;
          customerEmail?: string;
          subscriptionId?: string;
          providerSubscriptionId?: string;
          updatedAt?: string;
          createdAt?: string;
        };
        refund?: {
          orderId?: string;
          orgId?: string;
          merchantReference?: string;
          fullyRefunded?: boolean;
        };
      };
    };

    if (event.type === "refund.succeeded" && event.data?.refund?.fullyRefunded) {
      const rf = event.data.refund;
      assertAnywayOrg(rf.orgId || event.data?.order?.orgId);
      const orderNo = extractOrderNoFromMerchantRef(
        event.data?.order?.merchantReference || rf.merchantReference || "",
      );
      if (!orderNo) return Response.json({ ok: true, ignored: "other_site_refund" });
      const order = await findOrderByOrderNo(orderNo);
      if (!order) return Response.json({ ok: true, ignored: "other_site_refund" });
      await updateOrderStatus(
        order.order_no,
        "refunded",
        new Date().toISOString(),
        order.paid_email || order.user_email || "",
        JSON.stringify({ provider: "anyway", event_id: eventId, refund: rf }),
      );
      return Response.json({ ok: true });
    }

    if (event.type !== "order.paid") {
      return Response.json({ ok: true, ignored: true });
    }

    const payload = event.data?.order;
    if (!payload) return Response.json({ ok: true, ignored: true });
    assertAnywayOrg(payload.orgId);

    const orderNo = extractOrderNoFromMerchantRef(payload.merchantReference || "");
    if (!orderNo) return Response.json({ ok: true, ignored: "other_site_order" });

    const order = await findOrderByOrderNo(orderNo);
    if (!order) return Response.json({ ok: true, ignored: "other_site_order" });
    const orderId = payload.orderId || payload.id || "";
    if (!orderId) return Response.json({ error: "missing_order_id" }, { status: 400 });

    const remote = await fetchAnywayOrder(orderId, req);
    assertAnywayOrg(remote.orgId);
    if (String(remote.status || "").toUpperCase() !== "PAID") {
      return Response.json({ ok: true, ignored: "not_paid" });
    }
    const expectedRef = buildMerchantReference(order.order_no);
    const remoteAmount = remote.amountCents ?? remote.amount;
    if (
      (remote.merchantReference !== expectedRef && remote.merchantReference !== order.order_no) ||
      typeof remoteAmount !== "number" ||
      remoteAmount !== order.amount ||
      String(remote.currency || "").toLowerCase() !== String(order.currency || "usd").toLowerCase()
    ) {
      return Response.json({ error: "order_mismatch" }, { status: 400 });
    }

    const remoteOrderId = remote.orderId || remote.id || orderId;
    const paidAt = remote.updatedAt || remote.createdAt || new Date().toISOString();
    const paidEmail = remote.customerEmail || payload.customerEmail || order.user_email;
    const subId = remote.subscriptionId || remote.providerSubscriptionId || payload.subscriptionId || payload.providerSubscriptionId;

    if (order.status === "paid") {
      if (order.interval !== "one-time" && subId) {
        const suffix = (await sha256Hex(`anyway:${remoteOrderId}`)).slice(0, 32);
        const renewalNo = `renewal_anyway_${suffix}`;
        const existingRenewal = await findOrderByOrderNo(renewalNo);
        if (!existingRenewal) {
          const exp = new Date();
          exp.setMonth(exp.getMonth() + (order.valid_months || 1));
          const renewal: Order = {
            order_no: renewalNo,
            created_at: paidAt,
            user_uuid: order.user_uuid,
            user_email: order.user_email,
            amount: order.amount,
            interval: order.interval,
            expired_at: exp.toISOString(),
            status: "paid",
            credits: order.credits,
            currency: order.currency,
            product_id: order.product_id,
            product_name: order.product_name,
            valid_months: order.valid_months,
            sub_id: subId,
            paid_at: paidAt,
            paid_email: paidEmail,
            paid_detail: JSON.stringify({ provider: "anyway", anyway_order_id: remoteOrderId, event_id: eventId, renewal_of: order.order_no }),
          };
          await insertOrder(renewal);
          if (renewal.credits > 0) await updateCreditForOrder(renewal);
        }
      }
      return Response.json({ ok: true, duplicate: true });
    }

    await updateOrderStatus(
      order.order_no,
      "paid",
      paidAt,
      paidEmail,
      JSON.stringify({ provider: "anyway", anyway_order_id: remoteOrderId, event_id: eventId, sub_id: subId || null }),
    );
    if (order.credits > 0) {
      await updateCreditForOrder(order);
    }
    return Response.json({ ok: true });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "error";
    if (msg === "INVALID_SIGNATURE") {
      return Response.json({ error: "invalid_signature" }, { status: 401 });
    }
    return Response.json({ error: "webhook_failed" }, { status: 500 });
  }
}
