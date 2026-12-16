import "server-only";

import {
  Environment,
  type AuthenticatedCheckoutParams,
  type CreateRefundTicketParams,
  type WebhookEvent,
  type WebhookEventData,
  WaffoPancake,
  verifyWebhook,
} from "@waffo/pancake-ts";
import catalog from "@/data/waffo-product-catalog.json";

export function getWaffoEnvironment() {
  return process.env.NODE_ENV === "production" ? Environment.Prod : Environment.Test;
}

export function isWaffoConfigured() {
  return Boolean(process.env.WAFFO_MERCHANT_ID && process.env.WAFFO_PRIVATE_KEY);
}

function getWaffoClient() {
  const merchantId = process.env.WAFFO_MERCHANT_ID;
  const privateKey = process.env.WAFFO_PRIVATE_KEY;
  if (!merchantId || !privateKey) throw new Error("Waffo is not configured");
  return new WaffoPancake({ merchantId, privateKey, environment: getWaffoEnvironment() });
}

export function createWaffoCheckout(params: AuthenticatedCheckoutParams) {
  return getWaffoClient().checkout.authenticated.create(params);
}

export function cancelWaffoSubscription(orderId: string) {
  return getWaffoClient().orders.cancelSubscription({ orderId });
}

export function queryWaffo<T>(query: string, variables: Record<string, unknown>) {
  return getWaffoClient().graphql.query<T>({ query, variables });
}

export async function createWaffoRefundTicket(buyerIdentity: string, params: CreateRefundTicketParams) {
  const client = getWaffoClient();
  const { token } = await client.auth.issueSessionToken({ storeId: catalog.storeId, buyerIdentity });
  const result = await client.customer(token).createRefundTicket(params);
  return result.ticket;
}

export function verifyWaffoWebhook(payload: string, signature: string | null) {
  return verifyWebhook<WebhookEventData>(payload, signature, {
    environment: getWaffoEnvironment(),
  }) as WebhookEvent<WebhookEventData>;
}

export function amountToMinorUnits(amount: string) {
  const value = Number(amount);
  if (!Number.isFinite(value) || value < 0) throw new Error("Invalid Waffo amount");
  return Math.round(value * 100);
}
