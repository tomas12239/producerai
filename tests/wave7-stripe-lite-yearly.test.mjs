import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { resolveStripeCheckoutPlan } from "../lib/pricing-plans.ts";

const ROOT = process.cwd();

function read(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

test("Closed-world Stripe server-side plan resolver rejects tampered amounts, currencies, and unknown products", () => {
  // Reject unknown/arbitrary product_id
  assert.equal(
    resolveStripeCheckoutPlan({
      product_id: "exploit_pack",
      amount: 50,
      interval: "one-time",
      valid_months: null,
      currency: "usd",
    }),
    null,
  );

  // Reject non-USD currency spoofing even on canonical plan
  assert.equal(
    resolveStripeCheckoutPlan({
      product_id: "lite_yearly",
      amount: 9480,
      interval: "year",
      valid_months: 12,
      currency: "vnd",
    }),
    null,
  );

  // Reject tampered slider tier amount
  assert.equal(
    resolveStripeCheckoutPlan({
      product_id: "pro_monthly_custom",
      amount: 50,
      interval: "month",
      valid_months: 1,
      currency: "usd",
    }),
    null,
  );

  // Reject invalid valid_months on one-time pack
  assert.equal(
    resolveStripeCheckoutPlan({
      product_id: "growth_pack",
      amount: 5000,
      interval: "one-time",
      valid_months: 12,
      currency: "usd",
    }),
    null,
  );

  // Fixed plans ignore tampered client amount and return authoritative server price/credits/currency
  const liteYearly = resolveStripeCheckoutPlan({
    product_id: "lite_yearly",
    amount: 14280,
    interval: "year",
    valid_months: 12,
    currency: "USD",
  });
  assert.deepEqual(liteYearly, {
    productId: "lite_yearly",
    productName: "Lite Yearly",
    interval: "year",
    valid_months: 12,
    usdCents: 9480,
    credits: 12000,
    currency: "usd",
  });

  const growth = resolveStripeCheckoutPlan({
    product_id: "growth_pack",
    amount: 1,
    interval: "one-time",
    valid_months: null,
    currency: "usd",
  });
  assert.equal(growth?.usdCents, 5000);
  assert.equal(growth?.credits, 3000);
  assert.equal(growth?.currency, "usd");

  // Valid slider tier resolves accurately
  const proYearly = resolveStripeCheckoutPlan({
    product_id: "pro_yearly_custom",
    amount: 38280,
    interval: "year",
    valid_months: 12,
    currency: "usd",
  });
  assert.equal(proYearly?.usdCents, 38280);
  assert.equal(proYearly?.credits, 54000);
  assert.equal(proYearly?.currency, "usd");
});

test("Stripe checkout is enabled and wired to healthy account acct_1U6B9FBGydxAAeow", () => {
  const availability = read("lib/payment/provider-availability.ts");
  assert.match(availability, /export const STRIPE_CHECKOUT_ENABLED = true;/);
  assert.match(availability, /export const WAFFO_CHECKOUT_ENABLED = true;/);

  const wrangler = read("wrangler.toml");
  assert.match(
    wrangler,
    /STRIPE_PUBLIC_KEY\s*=\s*"pk_live_51U6B9FBGydxAAeowOliAP0NGwSFfk22tmoF3RKQDckmvCkdj8Yn8zfidpe72ezNVHq1q6eDSnFJgUjMhTK1obJZZ00bB2qnS6E"/,
  );
  assert.doesNotMatch(wrangler, /pk_live_51U4D0eEhljAx3LFG/);
});

test("Stripe /api/checkout supports direct Guest checkout and does NOT override branding display_name", () => {
  const route = read("app/api/checkout/route.ts");
  assert.match(route, /ensureGuestSession\(/);
  assert.match(route, /attachGuestCookies\(resp,\s*guestCookiesToSet\)/);
  assert.match(route, /checkEdgeRateLimit\(`stripe-checkout:/);
  assert.doesNotMatch(route, /params\.append\(\s*["']branding_settings/);
  assert.doesNotMatch(route, /STRIPE_BRANDING_API_VERSION/);
});

test("Silent Stripe reconciliation is wired into credits, user-info, and my-orders", () => {
  const orderService = read("services/order.ts");
  assert.match(orderService, /export async function reconcilePendingStripeOrdersForUser/);
  assert.match(read("app/api/get-user-credits/route.ts"), /reconcilePendingStripeOrdersForUser/);
  assert.match(read("app/api/get-user-info/route.ts"), /reconcilePendingStripeOrdersForUser/);
  assert.match(
    read("app/[locale]/(default)/(console)/my-orders/page.tsx"),
    /reconcilePendingStripeOrdersForUser/,
  );
});

test("Lite Yearly is $94.80/yr ($7.90/mo, 20% off) across backend, frontend, Waffo, PayPal, and all 11 locales", () => {
  const plans = read("lib/pricing-plans.ts");
  assert.match(plans, /LITE_YEARLY_USD_CENTS = 9480/);
  assert.match(plans, /LITE_YEARLY_CREDITS = 12000/);
  assert.match(plans, /lite_yearly:\s*\{[\s\S]*?usdCents:\s*LITE_YEARLY_USD_CENTS/);

  const pricing = read("components/blocks/pricing-i18n/index.tsx");
  assert.match(pricing, /product_id:\s*"lite_yearly"[\s\S]*?amount:\s*LITE_YEARLY_USD_CENTS/);
  assert.doesNotMatch(pricing, /amount:\s*14280/);
  assert.doesNotMatch(pricing, /product_id === "lite_yearly"[\s\S]{0,40}hideLiteDiscountBadge/);
  assert.doesNotMatch(pricing, /product_id === "lite_monthly"\s*\|\|\s*productInfo\?\.product_id === "lite_yearly"/);

  const waffoCatalog = JSON.parse(read("data/waffo-product-catalog.json"));
  const liteYearlyWaffo = waffoCatalog.products.find((p) => p.businessProductId === "lite_yearly");
  assert.equal(liteYearlyWaffo?.amount, 9480);
  assert.equal(liteYearlyWaffo?.credits, 12000);
  assert.equal(liteYearlyWaffo?.waffoProductId, "PROD_5FBuVYM6qghKJjZD6oSK5G");

  const paypal = read("lib/paypal-pricing.ts");
  assert.match(paypal, /lite_yearly:\s*\{[\s\S]*?amount:\s*LITE_YEARLY_USD_CENTS/);

  const license = read("data/inner-pages/commercial-license.json");
  assert.match(license, /Annual \$7\.90\/mo/);
  assert.doesNotMatch(license, /11\.90/);

  const locales = ["ar", "de", "en", "es", "fr", "it", "ja", "ko", "nl", "pt-br", "th"];
  for (const loc of locales) {
    const json = JSON.parse(read(`i18n/messages/${loc}.json`));
    const yearly = json.pricing.plans.filter((p) => p.group === "yearly");
    const lite = yearly[yearly.length - 1];
    assert.ok(lite, `Missing lite yearly plan in ${loc}.json`);
    assert.match(String(lite.price), /7[.,]90/, `${loc}.json Lite Yearly price should be 7.90, got ${lite.price}`);
    assert.equal(lite.discount_percent, 20, `${loc}.json Lite Yearly discount_percent should be 20`);
  }
});

test("Mobile Stripe-first / Desktop Waffo-first routing & Guest Stripe checkout on all pricing surfaces", () => {
  const pricing = read("components/blocks/pricing-i18n/index.tsx");
  assert.match(pricing, /flex flex-col-reverse gap-2\.5 md:flex-col/);
  assert.doesNotMatch(pricing, /if \(!user\)\s*\{\s*openSignModal\("payment_stripe_pricing"\)/);

  const mobileModal = read("components/pricing/mobile-starter-pricing-modal.tsx");
  assert.doesNotMatch(mobileModal, /const handleStripeCheckout = async \(\) => \{\s*if \(!user\) return requireLogin\(\)/);

  const downloadModal = read("components/pricing/download-checkout.tsx");
  assert.match(downloadModal, /STRIPE_CHECKOUT_ENABLED/);
  assert.match(downloadModal, /flex flex-col-reverse gap-2\.5 md:flex-col/);
  assert.match(downloadModal, /\/api\/checkout/);
});

test("Boss strategy whitelist (15s generation delay) remains untouched", () => {
  const strategy = read("lib/country-strategy.ts");
  assert.match(strategy, /MUSIC_GENERATION_START_DELAY_MS\s*=\s*15\s*\*\s*1000/);
});
