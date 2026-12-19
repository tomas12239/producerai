import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const readRepoFile = (relPath) => fs.readFileSync(path.join(repoRoot, relPath), "utf8");

test("Wave 5 A3: Guest session fetch has 15s timeout and GeneratorForm shows preparing state + saves draft + non-overlapping toolbars", () => {
  const guestClient = readRepoFile("lib/guest-client.ts");
  assert.match(guestClient, /new AbortController\(\)/);
  assert.match(guestClient, /15000/);
  assert.match(guestClient, /error\.name === "AbortError"/);

  const genForm = readRepoFile("components/music/generator-form.tsx");
  assert.match(genForm, /isPreparingSession/);
  assert.match(genForm, /producerai_studio_draft_v1/);
  assert.match(genForm, /setIsPreparingSession\(true\)/);
  assert.match(genForm, /setIsPreparingSession\(false\)/);
  assert.doesNotMatch(genForm, /absolute bottom-1 left-1 right-1/);
  assert.doesNotMatch(genForm, /absolute bottom-2 left-2 right-2/);
});

test("Wave 5 A4: OAuth PKCE & state cookie maxAge extended to 30m", () => {
  const authCfg = readRepoFile("auth/config.ts");
  assert.match(authCfg, /pkceCodeVerifier:[\s\S]*?maxAge: 60 \* 30/);
  assert.match(authCfg, /state:[\s\S]*?maxAge: 60 \* 30/);
});

test("Wave 5 B2-B3: Pricing layout avoids collision/mid-word wrap, uses 10 credits/song, hides misleading monthly badge & free /month pill", () => {
  const pricing = readRepoFile("components/blocks/pricing-i18n/index.tsx");
  assert.match(pricing, /const songCreditsDivisor = 10;/);
  assert.doesNotMatch(pricing, /monthlyCredits \/ 5/);
  assert.match(pricing, /item\.name !== "monthly"/);
  assert.match(pricing, /!productInfo\?\.is_free && !\(productInfo\?\.is_slider/);
  assert.doesNotMatch(pricing, /md:scale-\[1\.03\]/);

  const en = JSON.parse(readRepoFile("i18n/messages/en.json"));
  assert.doesNotMatch(en.login_upgrade_offer.title, /50%/i);
  assert.doesNotMatch(en.login_upgrade_offer.offer_line, /50%/i);
  assert.doesNotMatch(en.login_upgrade_offer.cta, /50%/i);
  assert.equal(en.creations.upgrade_banner.plan_credits, "Create up to 80 songs");
  assert.equal(en.pricing.groups.find((g) => g.name === "monthly")?.label, undefined);

  const trigger = readRepoFile("components/blocks/landing-pricing-modal-trigger.tsx");
  assert.match(trigger, /user\.signin_type === "guest"/);
});

test("Wave 5 B4: Arabic RTL sidebar, Creations column density & paid banner suppression, first-party highlight images, and clean lyrics copy", () => {
  const sidebar = readRepoFile("components/music/sidebar.tsx");
  assert.match(sidebar, /useLocale/);
  assert.match(sidebar, /side=\{isRtl \? "right" : "left"\}/);

  const creations = readRepoFile("app/[locale]/(default)/creations/page.tsx");
  assert.match(creations, /grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4/);

  const banner = readRepoFile("app/[locale]/(default)/creations/creations-upgrade-banner.tsx");
  assert.match(banner, /isPaidWithCredits/);
  assert.match(banner, /if \(isPaidWithCredits\)/);

  const aiFeatures = readRepoFile("components/blocks/ai-features/index.tsx");
  assert.doesNotMatch(aiFeatures, /suno\.com/i);
  for (let i = 1; i <= 6; i++) {
    assert.match(aiFeatures, new RegExp(`/imgs/highlights/highlight-${i}\\.webp`));
    assert.equal(
      fs.existsSync(path.join(repoRoot, `public/imgs/highlights/highlight-${i}.webp`)),
      true,
      `highlight-${i}.webp must exist`,
    );
  }

  const lyricsEn = readRepoFile("i18n/messages/tools/ai-lyrics-generator/en.json");
  assert.doesNotMatch(lyricsEn, /producer ai AI/);
  assert.doesNotMatch(lyricsEn, /for free/);
});

test("Wave 5 Guardrails: Stripe remains disabled (acct charges_enabled=false) and 15s delay whitelist untouched", () => {
  const availability = readRepoFile("lib/payment/provider-availability.ts");
  assert.match(availability, /STRIPE_CHECKOUT_ENABLED = false/);
  assert.match(availability, /WAFFO_CHECKOUT_ENABLED = true/);

  const countryStrategy = readRepoFile("lib/country-strategy.ts");
  assert.match(countryStrategy, /const MUSIC_GENERATION_START_DELAY_MS\s*=\s*15\s*\*\s*1000\s*;/);
});
