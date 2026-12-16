import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  getFreeCreditsByCountry,
  getMusicGenerationStartDelayMsByCountry,
} from "../lib/country-strategy.ts";
import { runInsufficientCreditsFakeLoading } from "../lib/insufficient-credits-flow.ts";

const read = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");

test("Brazil, Mexico, and Chile receive 20 trial credits while 50s delay stays untouched", () => {
  for (const cc of ["BR", "MX", "CL", "US", "DE", "GB"]) {
    assert.equal(getFreeCreditsByCountry(cc), 20, cc);
  }
  assert.equal(getFreeCreditsByCountry("MM"), 0);
  assert.equal(getFreeCreditsByCountry("SO"), 0);
  // Confirm 50s start delay was NOT modified
  assert.equal(getMusicGenerationStartDelayMsByCountry("US"), 50_000);
  assert.equal(getMusicGenerationStartDelayMsByCountry("BR"), 50_000);
  assert.equal(getMusicGenerationStartDelayMsByCountry("IN"), 0);
});

test("Pricing defaults restored to monthly Lite ($9.90) on desktop and mobile", () => {
  const desktop = read("../components/blocks/pricing-i18n/index.tsx");
  const mobile = read("../components/pricing/mobile-starter-pricing-modal.tsx");
  assert.match(desktop, /useState\("monthly"\)/);
  assert.match(desktop, /setGroup\("monthly"\)/);
  assert.match(mobile, /DEFAULT_PURCHASE_TYPE: PurchaseType = "subscription"/);
  assert.match(mobile, /DEFAULT_SUBSCRIPTION_PERIOD: SubscriptionPeriod = "monthly"/);
  assert.match(mobile, /product\.product_id === "lite_monthly"/);
});

test("pt-br, de, and nl pricing plans use USD ($) without wrong R$ or € symbols", () => {
  for (const loc of ["pt-br", "de", "nl"]) {
    const json = JSON.parse(read(`../i18n/messages/${loc}.json`));
    for (const plan of json.pricing.plans) {
      if (typeof plan.price === "string") {
        assert.doesNotMatch(plan.price, /R\$|€/, `${loc} ${plan.title} still has wrong currency: ${plan.price}`);
      }
    }
  }
});

test("Waffo checkout reports client errors and does not trigger fake 30% exit offer", () => {
  const waffoUi = read("../components/waffo/waffo-pricing-checkout.tsx");
  const diagApi = read("../app/api/payment-diagnostics/route.ts");
  assert.match(waffoUi, /reportPaymentError\(/);
  assert.match(waffoUi, /provider:\s*"waffo"/);
  assert.doesNotMatch(waffoUi, /rememberCheckoutExitCandidate/);
  assert.match(diagApi, /"waffo"/);
  assert.match(diagApi, /"waffo_checkout"/);
});

test("Pricing payment methods removes banned Stripe logo and unsupported local methods", () => {
  const pm = read("../components/blocks/pricing-payment-methods/index.tsx");
  assert.doesNotMatch(pm, /alt="Stripe"/);
  assert.doesNotMatch(pm, /Bancontact|eftpos|SEPA|iDEAL/i);
});

test("Root legal paths bypass next-intl middleware so /privacy-policy, /terms-of-service, /refund-policy return 200", () => {
  const mw = read("../middleware.ts");
  assert.match(mw, /rootLegalPath/);
  assert.match(mw, /if \(rootLegalPath\.test\(request\.nextUrl\.pathname\)\)\s*\{\s*return NextResponse\.next\(\);/);
});

test("Insufficient credits flow opens paywall immediately without 20s fake loading", () => {
  let called = false;
  runInsufficientCreditsFakeLoading({ onComplete: () => { called = true; } });
  assert.equal(called, true);
});

test("Runware route accepts up to 5000 chars matching frontend while keeping 50s delay intact", () => {
  const route = read("../app/api/generate-music-runware/route.ts");
  assert.match(route, /prompt\.length > 5000/);
  assert.match(route, /getMusicGenerationStartDelayMsByCountry/);
});

test("R2 media storage retries transient 404/5xx propagation errors", () => {
  const r2 = read("../lib/r2-media-storage.ts");
  assert.match(r2, /RETRYABLE_MEDIA_STATUSES = new Set\(\[404,/);
  assert.match(r2, /MEDIA_FETCH_RETRY_DELAYS_MS/);
});

test("Auth config persists background diagnostics via Cloudflare waitUntil", () => {
  const auth = read("../auth/config.ts");
  assert.match(auth, /ctx\.waitUntil\(task\)/);
  assert.match(auth, /recordAuthDiagnosticInBackground/);
});
