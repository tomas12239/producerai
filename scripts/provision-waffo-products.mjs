#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { BillingPeriod, TaxCategory, WaffoPancake } from "@waffo/pancake-ts";

const args = process.argv.slice(2);
const apply = args.includes("--apply");
const publish = args.includes("--publish-production");
const confirmed = args.includes("--confirm-production");
const root = path.resolve(args.find((value) => !value.startsWith("--")) || ".");
const manifestPath = path.join(root, "data/waffo-product-catalog.json");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));

if (!process.env.WAFFO_MERCHANT_ID || !process.env.WAFFO_PRIVATE_KEY) throw new Error("WAFFO_MERCHANT_ID and WAFFO_PRIVATE_KEY are required");
if (publish && (!apply || !confirmed)) throw new Error("Production publishing requires --apply --publish-production --confirm-production");
const client = new WaffoPancake({ merchantId: process.env.WAFFO_MERCHANT_ID, privateKey: process.env.WAFFO_PRIVATE_KEY, environment: publish ? "prod" : "test" });

if (publish) {
  const report = [];
  for (const definition of manifest.products) {
    if (!definition.waffoProductId) throw new Error(`Missing Product ID: ${definition.businessProductId}`);
    const resource = definition.type === "subscription" ? client.subscriptionProducts : client.onetimeProducts;
    try {
      await resource.publish({ id: definition.waffoProductId });
      report.push({ businessProductId: definition.businessProductId, action: "published" });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (!message.toLowerCase().includes("already published")) throw error;
      report.push({ businessProductId: definition.businessProductId, action: "already-published" });
    }
  }
  console.log(JSON.stringify({ environment: "prod", products: report }, null, 2));
  process.exit(0);
}

const query = await client.graphql.query({ query: `query { stores { id name website status onetimeProducts { id name status metadata prices { currency priceInfo { amount taxCategory } } } subscriptionProducts { id name billingPeriod status metadata prices { currency priceInfo { amount taxCategory } } } } }` });
if (query.errors?.length) throw new Error(query.errors.map((error) => error.message).join("; "));
const store = (query.data?.stores || []).find((item) => item.id === manifest.storeId);
if (!store || store.name !== manifest.storeName || store.website !== "https://www.producerai.art") throw new Error(`Store mismatch: ${manifest.storeId}`);
const remote = [
  ...(store.onetimeProducts || []).map((product) => ({ ...product, metadata: parseMetadata(product.metadata), type: "onetime" })),
  ...(store.subscriptionProducts || []).map((product) => ({ ...product, metadata: parseMetadata(product.metadata), type: "subscription" })),
];
const report = [];
for (const definition of manifest.products) {
  const existing = remote.find((product) => product.id === definition.waffoProductId)
    || remote.find((product) => product.metadata?.businessProductId === definition.businessProductId);
  if (existing) {
    verifyProduct(existing, definition);
    definition.waffoProductId = existing.id;
    report.push({ businessProductId: definition.businessProductId, action: "verified", productId: existing.id });
    continue;
  }
  if (!apply) {
    report.push({ businessProductId: definition.businessProductId, action: "would-create" });
    continue;
  }
  const common = {
    storeId: manifest.storeId,
    name: definition.name,
    description: `${definition.credits.toLocaleString("en-US")} Producer AI credits`,
    prices: { USD: { amount: (definition.amount / 100).toFixed(2), taxCategory: TaxCategory.SaaS } },
    successUrl: manifest.successUrl,
    metadata: { businessProductId: definition.businessProductId, localProductId: definition.localProductId, credits: String(definition.credits), validMonths: definition.validMonths === null ? "never" : String(definition.validMonths), catalogVersion: String(manifest.catalogVersion) },
  };
  const billingPeriods = { weekly: BillingPeriod.Weekly, monthly: BillingPeriod.Monthly, yearly: BillingPeriod.Yearly };
  const result = definition.type === "subscription"
    ? await client.subscriptionProducts.create({ ...common, billingPeriod: billingPeriods[definition.billingPeriod] })
    : await client.onetimeProducts.create(common);
  definition.waffoProductId = result.product.id;
  report.push({ businessProductId: definition.businessProductId, action: "created", productId: result.product.id });
}
if (apply) {
  manifest.generatedAt = new Date().toISOString();
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
}
console.log(JSON.stringify({ environment: "test", storeId: store.id, apply, products: report }, null, 2));

function verifyProduct(existing, definition) {
  const price = existing.prices.find((item) => item.currency === "USD")?.priceInfo;
  const matches = existing.name === definition.name && existing.type === definition.type && existing.status === "active"
    && price?.amount === (definition.amount / 100).toFixed(2) && price?.taxCategory === "saas"
    && existing.metadata?.businessProductId === definition.businessProductId
    && existing.metadata?.credits === String(definition.credits)
    && existing.metadata?.validMonths === (definition.validMonths === null ? "never" : String(definition.validMonths))
    && (definition.type !== "subscription" || existing.billingPeriod === definition.billingPeriod);
  if (!matches) throw new Error(`Remote product mismatch: ${definition.businessProductId}`);
}

function parseMetadata(value) {
  if (value && typeof value === "object") return value;
  if (typeof value !== "string") return {};
  try { return JSON.parse(value) || {}; } catch { return {}; }
}
