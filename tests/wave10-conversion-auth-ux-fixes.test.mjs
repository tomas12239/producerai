import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { detectInAppWebView } from "../lib/in-app-webview.ts";
import { isStripeCheckoutAllowedForInterval } from "../lib/payment/provider-availability.ts";

const ROOT = process.cwd();
const read = (relPath) => fs.readFileSync(path.join(ROOT, relPath), "utf8");

test("A2: detectInAppWebView accurately flags mobile WebViews and never false-positives standard browsers", () => {
  const mustMatch = [
    ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) GSA/325.0.65 Mobile/15E148 Safari/604.1", "Google App"],
    ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Instagram 350.0.0.0", "Instagram"],
    ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 [FBAN/FBIOS;FBAV/480.0]", "Facebook"],
    ["Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/UQ1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/130.0.0.0 Mobile Safari/537.36", "In-app browser"],
    ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 MicroMessenger/8.0.50", "WeChat"],
    ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Line/14.12.0", "LINE"],
    ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 BytedanceWebview/d8a21c6", "TikTok"],
  ];

  for (const [ua, expectedApp] of mustMatch) {
    const res = detectInAppWebView(ua);
    assert.equal(res.isWebView, true, `Expected WebView match for ${expectedApp}`);
    assert.equal(res.appName, expectedApp);
  }

  const mustNotMatch = [
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
    "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "",
    null,
    undefined,
  ];

  for (const ua of mustNotMatch) {
    const res = detectInAppWebView(ua);
    assert.equal(res.isWebView, false, `Unexpected WebView false positive for ${String(ua)}`);
    assert.equal(res.appName, null);
  }
});

test("A1: Stripe checkout is restricted to one-time packs while Waffo handles recurring subscriptions cleanly", () => {
  assert.equal(isStripeCheckoutAllowedForInterval("one-time"), true);
  assert.equal(isStripeCheckoutAllowedForInterval("month"), false);
  assert.equal(isStripeCheckoutAllowedForInterval("year"), false);
  assert.equal(isStripeCheckoutAllowedForInterval("week"), false);

  const pricing = read("components/blocks/pricing-i18n/index.tsx");
  assert.match(pricing, /isStripeCheckoutAllowedForInterval\(selectedDetails\.productInfo\.interval\)/);
  assert.match(pricing, /isStripeCheckoutAllowedForInterval\(productInfo\.interval\)/);
  // Desktop demotes secondary Stripe button so Waffo remains unmistakable primary CTA on md+
  assert.match(pricing, /md:bg-none md:bg-white\/\[0\.06\]/);

  const downloadModal = read("components/pricing/download-checkout.tsx");
  assert.match(downloadModal, /isStripeCheckoutAllowedForInterval\(currentInterval\)/);
  assert.match(downloadModal, /Apple Pay \/ Card/);

  const mobileModal = read("components/pricing/mobile-starter-pricing-modal.tsx");
  assert.match(mobileModal, /isStripeCheckoutAllowedForInterval\(\s*selectedProduct\.interval/);
});

test("B2: MobileStarterPricingModal card tap focuses sticky CTA instead of hijacking user directly to Stripe", () => {
  const mobileModal = read("components/pricing/mobile-starter-pricing-modal.tsx");
  const triggerBody = mobileModal.slice(
    mobileModal.indexOf("const triggerPrimaryCheckout = () => {"),
    mobileModal.indexOf("if (!selectedProduct) return null;"),
  );
  assert.doesNotMatch(
    triggerBody,
    /handleStripeCheckout\(/,
    "Tapping info cards must not fire immediate Stripe redirect",
  );
  assert.match(triggerBody, /checkoutFooterRef\.current\?\.scrollIntoView/);
  assert.match(triggerBody, /primaryBtn\?\.focus\(/);
  assert.match(triggerBody, /setCtaHighlighted\(true\)/);
});

test("A2: WebView OAuth guard mounted across SignModal, NewUserGiftModal, AuthErrorActions & PKCE self-heal active", () => {
  assert.match(read("components/sign/modal.tsx"), /WebViewOAuthGuard/);
  assert.match(read("components/sign/modal.tsx"), /repositionInputs=\{false\}/);
  assert.match(read("components/sign/modal.tsx"), /data-vaul-no-drag/);

  assert.match(read("components/sign/new-user-gift-modal.tsx"), /WebViewOAuthGuard/);
  assert.match(read("components/sign/new-user-gift-modal.tsx"), /SHOW_DELAY_MS = 20_000/);
  assert.match(read("components/sign/new-user-gift-modal.tsx"), /pointerdown/);

  assert.match(read("components/sign/auth-error-actions.tsx"), /WebViewOAuthGuard/);

  const authRoute = read("app/api/auth/[...nextauth]/route.ts");
  assert.match(authRoute, /buildExpiredOAuthCookieHeaders/);
  assert.match(authRoute, /__Secure-authjs\.pkce\.code_verifier/);
  assert.match(authRoute, /Domain=\.producerai\.art/);

  const locales = ["ar", "de", "en", "es", "fr", "it", "ja", "ko", "nl", "pt-br", "th"];
  for (const loc of locales) {
    const json = JSON.parse(read(`i18n/messages/${loc}.json`));
    assert.ok(json.sign_modal.webview_warning_title, `${loc} missing webview_warning_title`);
    assert.match(
      json.sign_modal.webview_warning_description,
      /\{app\}/,
      `${loc} webview_warning_description must preserve {app}`,
    );
    assert.ok(json.sign_modal.webview_copy_link, `${loc} missing webview_copy_link`);
    assert.ok(json.sign_modal.webview_link_copied, `${loc} missing webview_link_copied`);
    assert.doesNotMatch(
      json.mobile_starter_pricing_modal.guest_checkout_hint,
      /Waffo/i,
      `${loc} guest_checkout_hint should not mention scary Waffo email warning`,
    );
  }
});

test("A3 & B2: InstrumentalWorkspace shows immediate busy state before 15s delay & Creations eliminates banner CLS", () => {
  const inst = read("components/ai-instrumental-generator/instrumental-workspace.tsx");
  assert.match(inst, /submitInFlightRef/);
  assert.match(inst, /role="alert"/);
  const submitIdx = inst.indexOf("async function handleSubmit()");
  const submitBlock = inst.slice(submitIdx, submitIdx + 1800);
  const setBusyPos = submitBlock.indexOf('setTaskState(mode === "add" ? "uploading" : "processing")');
  const awaitCallPos = submitBlock.indexOf("await submitTextMode()");
  assert.ok(setBusyPos > 0 && awaitCallPos > 0 && setBusyPos < awaitCallPos, "setTaskState must fire BEFORE await submitTextMode()");

  const creationsPage = read("app/[locale]/(default)/creations/page.tsx");
  assert.match(creationsPage, /getUserCredits\(user_uuid\)/);
  assert.match(creationsPage, /initialHide=\{initialHideUpgradeBanner\}/);

  const creationsBanner = read("app/[locale]/(default)/creations/creations-upgrade-banner.tsx");
  assert.match(creationsBanner, /initialHide = false/);

  const trigger = read("components/blocks/landing-pricing-modal-trigger.tsx");
  assert.match(trigger, /SHOW_IDLE_DELAY_MS = 18_000/);
  assert.match(trigger, /pointerdown/);

  const loginOffer = read("components/pricing/login-upgrade-offer-modal.tsx");
  assert.match(loginOffer, /onClick=\{onUpgrade\}/);
});

test("Guardrails: Stripe Flow AI branding and 15s pre-generation delay remain completely untouched", () => {
  const checkoutRoute = read("app/api/checkout/route.ts");
  assert.doesNotMatch(checkoutRoute, /params\.append\(\s*["']branding_settings/);
  assert.doesNotMatch(checkoutRoute, /STRIPE_BRANDING_API_VERSION/);

  const strategy = read("lib/country-strategy.ts");
  assert.match(strategy, /const MUSIC_GENERATION_START_DELAY_MS\s*=\s*15\s*\*\s*1000\s*;/);
});
