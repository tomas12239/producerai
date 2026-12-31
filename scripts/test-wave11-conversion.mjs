import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

test("Pricing page, DownloadCheckout & MobileStarterPricingModal put Waffo first on Desktop and Mobile", () => {
  const pricingI18n = read("components/blocks/pricing-i18n/index.tsx");
  assert.ok(
    !pricingI18n.includes("flex-col-reverse gap-2.5 md:flex-col"),
    "pricing-i18n must not reverse Stripe above Waffo on mobile",
  );
  assert.ok(
    pricingI18n.includes('<div className="flex flex-col gap-2.5">'),
    "pricing-i18n CTA stack must keep Waffo primary on both desktop and mobile",
  );
  assert.ok(
    pricingI18n.includes("amount: 2000") && pricingI18n.includes('product_id: "starter_pack"'),
    "Starter Pack price must remain unchanged at $20.00 (2000 cents)",
  );

  const downloadCheckout = read("components/pricing/download-checkout.tsx");
  assert.ok(
    !downloadCheckout.includes("flex-col-reverse gap-2.5 md:flex-col"),
    "DownloadCheckout must not reverse Stripe above Waffo on mobile",
  );
  assert.ok(
    downloadCheckout.includes('<div className="flex flex-col gap-2.5">'),
    "DownloadCheckout CTA stack must keep Waffo primary on both desktop and mobile",
  );

  const mobileModal = read("components/pricing/mobile-starter-pricing-modal.tsx");
  const footerStart = mobileModal.indexOf("ref={checkoutFooterRef}");
  assert.ok(footerStart > 0, "MobileStarterPricingModal sticky footer must exist");
  const footerSlice = mobileModal.slice(footerStart);
  assert.ok(
    footerSlice.includes("{WAFFO_CHECKOUT_ENABLED ? (") &&
      footerSlice.indexOf("<WaffoPricingCheckout") < footerSlice.indexOf("onClick={handleStripeCheckout}"),
    "MobileStarterPricingModal sticky footer must render WaffoPricingCheckout as primary CTA",
  );
});

test("GenerationProgress exposes post-audition conversion strip and resets per track", () => {
  const progress = read("components/music/generation-progress.tsx");
  assert.ok(progress.includes("hasAuditionedTrack"), "must track audition milestone");
  assert.ok(progress.includes("nextTime >= 8"), "must trigger post-audition CTA at 8s playback");
  assert.ok(progress.includes("data-post-audition-cta"), "must render post-audition CTA container");
  assert.ok(progress.includes("openSignModal(\"after_first_song_save\")"), "must offer guest sign-in save CTA");
  assert.ok(progress.includes("setHasAuditionedTrack(false)"), "must reset audition state when track changes");
});

test("GeneratorForm exposes localized one-click quick prompt chips when prompt is empty", () => {
  const form = read("components/music/generator-form.tsx");
  assert.ok(form.includes("data-quick-prompt-chips"), "must render quick prompt chips container");
  assert.ok(form.includes('t.raw("random_prompts")'), "must reuse localized random_prompts");
  assert.ok(form.includes("QuickPromptChipClicked"), "must emit analytics event on chip click");
});

test("Audio tools expose Try Sample Audio CTA backed by real 9s MP3 and 11 locales", async () => {
  const sampleMp3Path = path.join(ROOT, "public/audio/showworks/3.mp3");
  assert.ok(fs.existsSync(sampleMp3Path), "public/audio/showworks/3.mp3 must exist");
  assert.ok(fs.statSync(sampleMp3Path).size > 10_000, "sample MP3 must be non-empty");

  const helper = read("lib/studio-sample-audio.ts");
  for (const loc of ["en", "de", "es", "fr", "it", "ja", "ko", "nl", "pt-br", "th", "ar"]) {
    assert.ok(
      helper.includes(`${loc}:`) || helper.includes(`"${loc}":`),
      `lib/studio-sample-audio.ts must define locale ${loc}`,
    );
  }

  for (const rel of [
    "components/ai-voice-changer/voice-changer-form.tsx",
    "components/music-remixer/remixer-form.tsx",
  ]) {
    const src = read(rel);
    assert.ok(src.includes("data-try-sample-audio"), `${rel} must render Try Sample Audio button`);
    assert.ok(src.includes("fetchSampleStudioAudioFile"), `${rel} must call fetchSampleStudioAudioFile`);
  }
});
