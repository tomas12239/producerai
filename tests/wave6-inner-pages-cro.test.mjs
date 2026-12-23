import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { clearToolDraft, loadToolDraft, saveToolDraft } from "../lib/tool-draft-storage.ts";

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

test("tool-draft-storage saves, loads, expires, and clears drafts safely", () => {
  const store = new Map();
  globalThis.window = {
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
    },
  };

  saveToolDraft("test_draft", { prompt: "chill lofi beats", styles: ["Pop"] });
  assert.deepEqual(loadToolDraft("test_draft"), {
    prompt: "chill lofi beats",
    styles: ["Pop"],
  });

  // Expired TTL returns null and cleans up
  store.set(
    "test_draft_expired",
    JSON.stringify({ savedAt: Date.now() - 40 * 60 * 1000, data: { prompt: "old" } }),
  );
  assert.equal(loadToolDraft("test_draft_expired", 30 * 60 * 1000), null);
  assert.equal(store.has("test_draft_expired"), false);

  clearToolDraft("test_draft");
  assert.equal(loadToolDraft("test_draft"), null);
  delete globalThis.window;
});

test("all 4 audio forms map free_users_use_runware / paid_account_required, emit clickable Upgrade toast, and persist drafts", () => {
  const forms = [
    "components/ai-cover-generator/cover-form.tsx",
    "components/add-vocals-to-music/add-vocals-form.tsx",
    "components/music-remixer/remixer-form.tsx",
    "components/ai-voice-changer/voice-changer-form.tsx",
  ];
  for (const rel of forms) {
    const src = read(rel);
    assert.match(src, /free_users_use_runware/, `${rel} must map free_users_use_runware`);
    assert.match(src, /paid_account_required/, `${rel} must map paid_account_required`);
    assert.match(src, /label:\s*"Upgrade"/, `${rel} must render clickable Upgrade toast action`);
    assert.match(src, /loadToolDraft/, `${rel} must restore draft after OAuth redirect`);
    assert.match(src, /saveToolDraft/, `${rel} must persist draft before OAuth redirect`);
  }
});

test("5 previously bypassable download surfaces now enforce paid download gate", () => {
  for (const rel of [
    "components/ai-vocal-remover/workspace.tsx",
    "components/image-to-music/workspace.tsx",
    "components/ai-instrumental-generator/instrumental-workspace.tsx",
  ]) {
    const src = read(rel);
    assert.match(src, /GatedTrackDownloadButton/, `${rel} must use GatedTrackDownloadButton`);
    assert.doesNotMatch(src, /<a href=\{track\.(?:url|audio_url)\} download/, `${rel} must not expose raw download anchor`);
  }

  for (const rel of [
    "components/studio-tools/audio-cutter-workspace.tsx",
    "components/studio-tools/slowed-reverb-workspace.tsx",
  ]) {
    const src = read(rel);
    assert.match(src, /fromStudioHandoff/, `${rel} must track StudioHandoff origin`);
    assert.match(src, /canDownloadGeneratedMusic\(user\)/, `${rel} must check paid download gate for handoff tracks`);
    assert.match(src, /openPricingModal/, `${rel} must open pricing modal on gated handoff export`);
  }
});

test("instrumental workspace fixes track title dead-click, adds seekable controls, and fixes sample card overlay", () => {
  const src = read("components/ai-instrumental-generator/instrumental-workspace.tsx");
  assert.match(src, /controls src=\{track\.audio_url\}/);
  assert.match(src, /pointer-events-none absolute bottom-0/);
  assert.match(src, /pointer-events-none absolute right-2 top-2/);
});

test("SignUser Guest menu provides clickable Sign In & Pricing; Waffo wallet hint is pointer-events-none", () => {
  const userSrc = read("components/sign/user.tsx");
  assert.match(userSrc, /user\.signin_type === "guest"/);
  assert.match(userSrc, /openSignModal\("guest_avatar_menu"\)/);
  assert.match(userSrc, /href=\{"\/pricing" as any\}/);

  const waffoSrc = read("components/waffo/waffo-pricing-checkout.tsx");
  assert.match(waffoSrc, /pointer-events-none select-none.*wallet_hint/);
});

test("GSC Top 20 / core inner pages embed PricingI18n and preserve 15s strategy whitelist", () => {
  const pages = [
    "app/[locale]/(default)/about/page.tsx",
    "components/blocks/ai-tools-index/index.tsx",
    "app/[locale]/(default)/tools/tad-ai/page.tsx",
    "app/[locale]/(default)/tools/flow-music/page.tsx",
    "app/[locale]/(default)/tools/insmelo-ai/page.tsx",
    "app/[locale]/(default)/tools/fadr-ai/page.tsx",
    "app/[locale]/(default)/tools/sonauto-ai/page.tsx",
    "app/[locale]/(default)/tools/brev-ai/page.tsx",
    "app/[locale]/(default)/tools/soniva-music-ai/page.tsx",
    "app/[locale]/(default)/tools/mureka-ai/page.tsx",
    "app/[locale]/(default)/tools/music-gpt/page.tsx",
    "app/[locale]/(default)/tools/udio-music/page.tsx",
    "app/[locale]/(default)/tools/loudly-ai/page.tsx",
    "app/[locale]/(default)/tools/aiva-music/page.tsx",
    "app/[locale]/(default)/ai-music-extender/page.tsx",
    "app/[locale]/(default)/ai-stem-splitter/page.tsx",
    "app/[locale]/(default)/ai-vocal-remover/page.tsx",
    "app/[locale]/(default)/ai-cover-generator/page.tsx",
    "app/[locale]/(default)/hum-to-song/page.tsx",
    "app/[locale]/(default)/ai-instrumental-generator/page.tsx",
    "app/[locale]/(default)/image-to-music/page.tsx",
    "app/[locale]/(default)/add-vocals-to-music/page.tsx",
    "app/[locale]/(default)/ai-music-remixer/page.tsx",
    "app/[locale]/(default)/ai-voice-changer/page.tsx",
  ];
  for (const rel of pages) {
    assert.match(read(rel), /<PricingI18n\s*\/>/, `${rel} must embed <PricingI18n />`);
  }

  // Boss strategy whitelist invariant: 15s delay untouched
  const strategy = read("lib/country-strategy.ts");
  assert.match(strategy, /MUSIC_GENERATION_START_DELAY_MS\s*=\s*15\s*\*\s*1000/);
});

test("tool-page-messages never lets stale per-tool pricing overwrite globalMessages.pricing", () => {
  const src = read("i18n/tool-page-messages.ts");
  assert.match(src, /pricing:\s*_staleToolPricing/);
  assert.match(src, /mergeMessages\(globalMessages,\s*safeToolMessages\)/);
});

test("audio-cutter and slowed-reverb only update fromStudioHandoff after decodeAudioData succeeds", () => {
  const cutter = read("components/studio-tools/audio-cutter-workspace.tsx");
  assert.match(cutter, /decodeFile\s*=\s*async\s*\(file:\s*File,\s*isHandoff\s*=\s*false\)/);
  assert.match(cutter, /setAudioBuffer\(decoded\);\s*\n\s*setFromStudioHandoff\(isHandoff\);/);
  assert.doesNotMatch(cutter, /setFromStudioHandoff\(false\);\s*void decodeFile/);

  const slowed = read("components/studio-tools/slowed-reverb-workspace.tsx");
  assert.match(slowed, /loadAudioFile\s*=\s*async\s*\(file:\s*File,\s*isHandoff\s*=\s*false\)/);
  assert.match(slowed, /setSourceBuffer\(decoded\);\s*\n\s*setFromStudioHandoff\(isHandoff\);/);
  assert.doesNotMatch(slowed, /setFromStudioHandoff\(false\);\s*void loadAudioFile/);
});

test("voice-changer draft effect does not write spurious default draft on initial mount", () => {
  const vc = read("components/ai-voice-changer/voice-changer-form.tsx");
  assert.match(vc, /draftLoadedRef\.current/);
  assert.match(vc, /vocalGender\s*!==\s*"random"/);
});
