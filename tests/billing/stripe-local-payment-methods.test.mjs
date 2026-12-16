import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const checkoutSource = readFileSync(
  new URL("../../app/api/checkout/route.ts", import.meta.url),
  "utf8",
);
const webhookSource = readFileSync(
  new URL("../../app/api/stripe-notify/route.ts", import.meta.url),
  "utf8",
);

test("Stripe Checkout uses Dashboard-managed local payment methods", () => {
  assert.doesNotMatch(
    checkoutSource,
    /(^|[^_])payment_method_types(?:\[|\s*:|\s*=)/m,
  );
});

test("delayed Checkout payments are fulfilled only after confirmation", () => {
  assert.match(webhookSource, /checkout\.session\.async_payment_succeeded/);
  assert.match(webhookSource, /session\.payment_status !== ["']paid["']/);
});
