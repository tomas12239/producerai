import { verifyWaffoWebhook } from "@/lib/payment/waffo";
import { handleWaffoWebhook } from "@/services/waffo-order";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await req.text();
  let event;
  try {
    event = verifyWaffoWebhook(body, req.headers.get("x-waffo-signature"));
  } catch (error) {
    console.warn("[Waffo][Webhook] signature rejected", error);
    return new Response("Invalid signature", { status: 401 });
  }
  try {
    await handleWaffoWebhook(event);
    return Response.json({ ok: true, event_id: event.id });
  } catch (error) {
    console.error("[Waffo][Webhook] processing failed", { eventId: event.id, eventType: event.eventType, error });
    return Response.json({ error: "webhook processing failed" }, { status: 500 });
  }
}
