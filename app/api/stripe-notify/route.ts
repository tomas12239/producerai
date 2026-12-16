import Stripe from "stripe";
import { handleOrderSession } from "@/services/order";
import { respOk } from "@/lib/resp";
import {
  updateLatestOrderSubscriptionLifecycle,
} from "@/models/order";
import { getStripeSubscriptionPeriod } from "@/lib/payment/stripe-subscription";
import { resolveStripeEventOwnership } from "@/services/payment-event-ownership";
import { fulfillSubscriptionRenewal } from "@/services/subscription-renewal";
import { fulfillPendingRetentionRewardForOrderNos } from "@/services/retention-reward";

export const runtime = "nodejs";

function stripeId(value: string | { id: string } | null | undefined) {
  return typeof value === "string" ? value : value?.id;
}

function isoFromUnix(value?: number | null) {
  return value ? new Date(value * 1000).toISOString() : undefined;
}

function isExpectedLivemode(event: Stripe.Event, privateKey: string) {
  if (privateKey.startsWith("sk_live_")) return event.livemode;
  if (privateKey.startsWith("sk_test_")) return !event.livemode;
  return true;
}

function getInvoiceSubscriptionId(invoice: Stripe.Invoice) {
  const compatibleInvoice = invoice as any;
  return stripeId(
    compatibleInvoice.subscription ||
      compatibleInvoice.parent?.subscription_details?.subscription,
  );
}

function getInvoiceSubscriptionMetadata(invoice: Stripe.Invoice) {
  const compatibleInvoice = invoice as any;
  return (
    compatibleInvoice.parent?.subscription_details?.metadata ||
    compatibleInvoice.subscription_details?.metadata ||
    compatibleInvoice.lines?.data?.find(
      (item: any) => item?.metadata && Object.keys(item.metadata).length > 0,
    )?.metadata ||
    {}
  ) as Record<string, string>;
}

function getInvoicePeriod(invoice: Stripe.Invoice) {
  const compatibleInvoice = invoice as any;
  const lines = compatibleInvoice.lines?.data || [];
  const line =
    lines.find(
      (item: any) =>
        item.period?.start &&
        item.period?.end &&
        (item.type === "subscription" ||
          item.parent?.subscription_item_details),
    ) ||
    lines.find((item: any) => item.period?.start && item.period?.end) ||
    lines[0];

  return {
    start:
      line?.period?.start ||
      compatibleInvoice.period_start ||
      compatibleInvoice.created,
    end: line?.period?.end || compatibleInvoice.period_end,
  };
}

function getStripeLifecycleStatus(
  subscription: Stripe.Subscription,
  deleted: boolean,
) {
  if (deleted || subscription.status === "canceled") return "cancelled" as const;
  if (subscription.cancel_at_period_end) return "cancel_scheduled" as const;
  if (["active", "trialing"].includes(subscription.status)) return "active" as const;
  if (["past_due", "unpaid", "incomplete", "incomplete_expired"].includes(subscription.status)) {
    return "past_due" as const;
  }
  if (subscription.status === "paused") return "suspended" as const;
  return "unknown" as const;
}

async function handleSubscriptionLifecycle(
  event: Stripe.Event,
  subscription: Stripe.Subscription,
  deleted = false,
) {
  const ownership = await resolveStripeEventOwnership({
    subscriptionId: subscription.id,
    anchorOrderNo: subscription.metadata?.order_no,
    project: subscription.metadata?.project,
  });
  if (ownership.result === "unrelated") {
    console.log("stripe subscription event ignored_unrelated", {
      eventId: event.id,
      subscriptionId: subscription.id,
      reason: ownership.reason,
    });
    return;
  }
  if (ownership.result === "owned_but_missing") {
    throw new Error(
      `subscription order not linked yet: ${subscription.id} (${ownership.reason})`,
    );
  }

  const order = ownership.order;
  const status = getStripeLifecycleStatus(subscription, deleted);
  const cancellationObserved =
    status === "cancel_scheduled" || status === "cancelled";
  const cancellationRequestedAt =
    order.cancellation_requested_at ||
    (cancellationObserved
      ? isoFromUnix(subscription.canceled_at || event.created)
      : undefined);
  const providerReason = subscription.cancellation_details?.feedback || undefined;
  const { currentPeriodStart, currentPeriodEnd } =
    getStripeSubscriptionPeriod(subscription);

  await updateLatestOrderSubscriptionLifecycle(subscription.id, {
    subscription_status: status,
    cancel_at_period_end: status === "cancel_scheduled",
    provider_event_id: event.id,
    sub_period_start: currentPeriodStart || undefined,
    sub_period_end: currentPeriodEnd,
    expired_at: currentPeriodEnd
      ? new Date((currentPeriodEnd + 24 * 60 * 60) * 1000).toISOString()
      : order.expired_at,
    ...(cancellationObserved
      ? {
          cancellation_reason:
            order.cancellation_reason || providerReason || "provider_cancelled",
          cancellation_source: order.cancellation_source || "stripe",
          cancellation_requested_at: cancellationRequestedAt,
        }
      : {}),
    ...(status === "cancelled"
      ? {
          cancelled_at:
            isoFromUnix(subscription.ended_at || subscription.canceled_at) ||
            new Date(event.created * 1000).toISOString(),
        }
      : {}),
  });
}

export async function POST(req: Request) {
  try {
    const stripePrivateKey = process.env.STRIPE_PRIVATE_KEY;
    const stripeWebhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!stripePrivateKey || !stripeWebhookSecret) {
      throw new Error("invalid stripe config");
    }

    const stripe = new Stripe(stripePrivateKey);

    const sign = req.headers.get("stripe-signature") as string;
    const body = await req.text();
    if (!sign || !body) {
      return Response.json({ error: "invalid notify data" }, { status: 400 });
    }

    const event = await stripe.webhooks.constructEventAsync(
      body,
      sign,
      stripeWebhookSecret
    );

    console.log("stripe notify event", { id: event.id, type: event.type });

    if (!isExpectedLivemode(event, stripePrivateKey)) {
      console.log("stripe event ignored: livemode mismatch", {
        id: event.id,
        type: event.type,
        livemode: event.livemode,
      });
      return respOk();
    }

    switch (event.type) {
      case "checkout.session.async_payment_succeeded":
      case "checkout.session.completed": {
        const session = event.data.object;
        if (session.payment_status !== "paid") {
          console.log("stripe checkout awaiting payment", {
            eventId: event.id,
            sessionId: session.id,
          });
          break;
        }
        const ownership = await resolveStripeEventOwnership({
          subscriptionId: stripeId(session.subscription),
          anchorOrderNo: session.metadata?.order_no,
          project: session.metadata?.project,
        });

        if (ownership.result === "unrelated") {
          console.log("stripe checkout ignored_unrelated", {
            eventId: event.id,
            sessionId: session.id,
            reason: ownership.reason,
          });
          break;
        }
        if (ownership.result === "owned_but_missing") {
          throw new Error(
            `checkout order not linked yet: ${session.id} (${ownership.reason})`,
          );
        }

        await handleOrderSession(session, event.id);
        break;
      }

      case "invoice.paid": {
        const invoice = event.data.object;
        if (
          invoice.status !== "paid" ||
          invoice.billing_reason !== "subscription_cycle"
        ) {
          console.log("stripe invoice skipped", {
            eventId: event.id,
            invoiceId: invoice.id,
            status: invoice.status,
            billingReason: invoice.billing_reason,
          });
          break;
        }

        // Invoice payloads already include the subscription ID and the
        // subscription metadata snapshot. Reading them directly is important:
        // all sites share one Stripe account, and fetching the subscription
        // again for every site's webhook can fail or hit Stripe rate limits,
        // causing unrelated events to be retried indefinitely.
        const subscriptionId = getInvoiceSubscriptionId(invoice);
        if (!subscriptionId) {
          throw new Error(`invoice has no subscription: ${invoice.id}`);
        }

        const metadata = getInvoiceSubscriptionMetadata(invoice);
        const ownership = await resolveStripeEventOwnership({
          subscriptionId,
          anchorOrderNo: metadata.order_no,
          project: metadata.project,
        });

        if (ownership.result === "unrelated") {
          console.log("stripe renewal ignored_unrelated", {
            eventId: event.id,
            invoiceId: invoice.id,
            subscriptionId,
            reason: ownership.reason,
          });
          break;
        }
        if (ownership.result === "owned_but_missing") {
          throw new Error(
            `renewal anchor order not found: ${subscriptionId} (${ownership.reason})`,
          );
        }

        const period = getInvoicePeriod(invoice);
        if (!period.end) {
          throw new Error(`invoice subscription period missing: ${invoice.id}`);
        }

        const paidAt =
          isoFromUnix(invoice.status_transitions?.paid_at || invoice.created) ||
          new Date().toISOString();
        const fulfillment = await fulfillSubscriptionRenewal({
          provider: "stripe",
          eventId: event.id,
          eventType: event.type,
          transactionId: invoice.id,
          subscriptionId,
          anchorOrderNo: ownership.anchorOrderNo || ownership.order.order_no,
          credits: ownership.order.credits,
          amountPaid: invoice.amount_paid,
          currency: invoice.currency,
          paidAt,
          periodStart: period.start,
          periodEnd: period.end,
          expiredAt: new Date(
            (period.end + 24 * 60 * 60) * 1000,
          ).toISOString(),
          paidDetail: JSON.stringify(invoice),
        });
        await fulfillPendingRetentionRewardForOrderNos({
          anchorOrderNo:
            ownership.anchorOrderNo || ownership.order.order_no,
          renewalOrderNo: fulfillment.renewal_order_no,
          subscriptionId,
        });

        console.log("stripe renewal fulfilled", {
          provider: "stripe",
          eventId: event.id,
          transactionId: invoice.id,
          subscriptionId,
          anchorOrderNo: ownership.anchorOrderNo,
          renewalOrderNo: fulfillment.renewal_order_no,
          credits: fulfillment.credits_granted,
          result: fulfillment.result,
        });
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object;
        const subscriptionId = getInvoiceSubscriptionId(invoice);
        if (!subscriptionId) break;

        const metadata = getInvoiceSubscriptionMetadata(invoice);
        const ownership = await resolveStripeEventOwnership({
          subscriptionId,
          anchorOrderNo: metadata.order_no,
          project: metadata.project,
        });
        if (ownership.result === "unrelated") {
          console.log("stripe payment failure ignored_unrelated", {
            eventId: event.id,
            invoiceId: invoice.id,
            subscriptionId,
            reason: ownership.reason,
          });
          break;
        }
        if (ownership.result === "owned_but_missing") {
          throw new Error(
            `failed invoice belongs to Producer AI but order is missing: ${subscriptionId}`,
          );
        }

        await updateLatestOrderSubscriptionLifecycle(subscriptionId, {
          subscription_status: "past_due",
          provider_event_id: event.id,
        });
        break;
      }

      case "customer.subscription.updated": {
        await handleSubscriptionLifecycle(event, event.data.object);
        break;
      }

      case "customer.subscription.deleted": {
        await handleSubscriptionLifecycle(event, event.data.object, true);
        break;
      }

      default:
        console.log("not handle event: ", event.type);
    }

    return respOk();
  } catch (e: any) {
    console.log("stripe notify failed: ", e);
    const status =
      e?.type === "StripeSignatureVerificationError" ? 400 : 500;
    return Response.json(
      { error: `handle stripe notify failed: ${e.message}` },
      { status }
    );
  }
}
