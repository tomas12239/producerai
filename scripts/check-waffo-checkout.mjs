#!/usr/bin/env node
import fs from "node:fs";
import { Environment, WaffoPancake } from "@waffo/pancake-ts";

const catalog = JSON.parse(fs.readFileSync("data/waffo-product-catalog.json", "utf8"));
const product = catalog.products.find((item) => item.businessProductId === "starter_pack");
if (!product?.waffoProductId) throw new Error("Waffo starter product is not provisioned");
if (!process.env.WAFFO_MERCHANT_ID || !process.env.WAFFO_PRIVATE_KEY) throw new Error("Waffo credentials are missing");

const client = new WaffoPancake({
  merchantId: process.env.WAFFO_MERCHANT_ID,
  privateKey: process.env.WAFFO_PRIVATE_KEY,
  environment: Environment.Test,
});
const suffix = Date.now().toString(36);
const result = await client.checkout.authenticated.create({
  productId: product.waffoProductId,
  currency: "USD",
  buyerIdentity: `producer-ai-check-${suffix}`,
  buyerEmail: "payments-test@producerai.art",
  successUrl: catalog.successUrl,
  orderMerchantExternalId: `waffo-check-${suffix}`,
  metadata: { project: "producer-ai", purpose: "integration-check" },
});
console.log(JSON.stringify({
  ok: Boolean(result.sessionId && result.checkoutUrl),
  sessionId: result.sessionId,
  checkoutHost: new URL(result.checkoutUrl).host,
  expiresAt: result.expiresAt,
}, null, 2));
