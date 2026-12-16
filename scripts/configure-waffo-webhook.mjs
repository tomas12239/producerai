#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { WaffoPancake } from "@waffo/pancake-ts";

const args = process.argv.slice(2);
const apply = args.includes("--apply");
const mode = args.find((value) => value.startsWith("--mode="))?.slice(7) || "test";
if (!["test", "prod"].includes(mode)) throw new Error("--mode must be test or prod");
if (mode === "prod" && apply && !args.includes("--confirm-production")) throw new Error("Production webhook creation requires --confirm-production");
if (!process.env.WAFFO_MERCHANT_ID || !process.env.WAFFO_PRIVATE_KEY) throw new Error("WAFFO_MERCHANT_ID and WAFFO_PRIVATE_KEY are required");
const root = path.resolve(args.find((value) => !value.startsWith("--")) || ".");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "data/waffo-product-catalog.json"), "utf8"));
const webhookUrl = manifest.webhookUrl;
const events = ["order.completed", "subscription.activated", "subscription.payment_succeeded", "subscription.canceling", "subscription.uncanceled", "subscription.updated", "subscription.canceled", "subscription.past_due", "refund.succeeded", "refund.failed"];
const client = new WaffoPancake({ merchantId: process.env.WAFFO_MERCHANT_ID, privateKey: process.env.WAFFO_PRIVATE_KEY, environment: mode });
const query = await client.graphql.query({ query: `query { stores { id name storeWebhooks { id channel url events testMode } } }` });
if (query.errors?.length) throw new Error(query.errors.map((error) => error.message).join("; "));
const store = (query.data?.stores || []).find((item) => item.id === manifest.storeId);
if (!store || store.name !== manifest.storeName) throw new Error(`Store not found: ${manifest.storeId}`);
const relatedWebhooks = (store.storeWebhooks || []).filter((item) =>
  item.channel === "http" && item.url.startsWith(manifest.webhookUrl),
);
const existing = (store.storeWebhooks || []).find((item) =>
  item.channel === "http"
  && item.url === webhookUrl
  && Boolean(item.testMode) === (mode === "test"),
);
let action = existing ? "would-update" : "would-create";
let configuredWebhook = existing;
if (apply && existing) {
  const result = await client.webhooks.update({ id: existing.id, url: webhookUrl, events });
  configuredWebhook = result.webhook;
  action = "updated";
} else if (apply) {
  const result = await client.webhooks.add({ storeId: manifest.storeId, channel: "http", url: webhookUrl, events, testMode: mode === "test" });
  configuredWebhook = result.webhook;
  action = "created";
}
console.log(JSON.stringify({
  mode,
  apply,
  action,
  url: webhookUrl,
  testMode: configuredWebhook?.testMode,
  webhookId: configuredWebhook?.id,
  relatedWebhooks: relatedWebhooks.map(({ id, url, testMode }) => ({ id, url, testMode })),
  events,
}, null, 2));
