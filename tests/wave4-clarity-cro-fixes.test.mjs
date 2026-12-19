import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  normalizeRunwareQueryResponse,
  normalizeRunwareResponse,
  submitRunwareMusic,
} from "../services/runware-music-provider.ts";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const readRepoFile = (relPath) => fs.readFileSync(path.join(repoRoot, relPath), "utf8");

test("A1: submitRunwareMusic marks HTTP 401 invalidApiKey and missing RUNWARE_API_KEY as fallbackable to KIE", async () => {
  const originalFetch = globalThis.fetch;
  const originalKey = process.env.RUNWARE_API_KEY;
  try {
    delete process.env.RUNWARE_API_KEY;
    const missingKeyRes = await submitRunwareMusic({
      taskUUID: "rw-missing-key",
      webhookURL: "https://www.producerai.art/api/music-webhook",
      music: { prompt: "Upbeat synthwave track" },
    });
    assert.equal(missingKeyRes.kind, "failed");
    assert.equal(missingKeyRes.code, "missing_api_key");
    assert.equal(missingKeyRes.retryable, false);
    assert.equal(missingKeyRes.fallbackable, true);

    process.env.RUNWARE_API_KEY = "rw_test_invalid_key";
    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({
          errors: [
            {
              code: "invalidApiKey",
              message: "Invalid API key. Get one at https://my.runware.ai/signup",
            },
          ],
        }),
        { status: 401, headers: { "Content-Type": "application/json" } },
      );

    const invalidKeyRes = await submitRunwareMusic({
      taskUUID: "rw-401-task",
      webhookURL: "https://www.producerai.art/api/music-webhook",
      music: { prompt: "Upbeat synthwave track" },
    });
    assert.equal(invalidKeyRes.kind, "failed");
    assert.equal(invalidKeyRes.code, "invalidApiKey");
    assert.equal(invalidKeyRes.retryable, false);
    assert.equal(invalidKeyRes.fallbackable, true);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.RUNWARE_API_KEY;
    else process.env.RUNWARE_API_KEY = originalKey;
  }
});

test("A1: Runware query 401/402/balance errors are fallbackable while policy/copyright errors remain non-fallbackable", () => {
  const query401 = normalizeRunwareQueryResponse(
    { errors: [{ code: "invalidApiKey", message: "Invalid API key" }] },
    "rw-q-401",
    401,
  );
  assert.equal(query401.kind, "failed");
  assert.equal(query401.retryable, false);
  assert.equal(query401.fallbackable, true);

  const balanceErr = normalizeRunwareResponse(
    { errors: [{ code: "insufficientCredits", message: "Insufficient credits balance" }] },
    "rw-bal-1",
  );
  assert.equal(balanceErr.kind, "failed");
  assert.equal(balanceErr.retryable, false);
  assert.equal(balanceErr.fallbackable, true);

  const policyErr = normalizeRunwareResponse(
    { errors: [{ code: "moderationBlocked", message: "Copyright policy violation" }] },
    "rw-pol-1",
  );
  assert.equal(policyErr.kind, "failed");
  assert.equal(policyErr.retryable, false);
  assert.equal(policyErr.fallbackable, false);
});

test("A4: Web Audio studio tools safely guard AudioContext.close and AudioBufferSourceNode.stop", () => {
  const cutter = readRepoFile("components/studio-tools/audio-cutter-workspace.tsx");
  assert.match(cutter, /safeCloseAudioContext/);
  assert.match(cutter, /ctx\.state === "closed"/);
  assert.match(cutter, /\.catch\(\(\) => \{\}\)/);

  for (const rel of [
    "components/studio-tools/hum-to-song-workspace.tsx",
    "components/studio-tools/key-bpm-finder-workspace.tsx",
    "components/studio-tools/slowed-reverb-workspace.tsx",
  ]) {
    const src = readRepoFile(rel);
    assert.match(src, /\.state !== "closed"/, `${rel} must guard AudioContext state before closing`);
    assert.match(src, /\.close\(\)\.catch\(\(\) => \{\}\)/, `${rel} must catch close rejections`);
  }
});

test("A2 & B1-B3: GeneratorForm, Mobile Pricing Modal, Creations, SampleWorks, MusicGallery eliminate dead clicks", () => {
  const genForm = readRepoFile("components/music/generator-form.tsx");
  assert.match(genForm, /rawError === "runware_generation_failed"/);
  assert.match(genForm, /role="alert"/);
  assert.match(genForm, /toast\.error\(<span>\{messageText\}<\/span>/);
  assert.match(genForm, /onClick=\{openUpgradeFromToast\}/);
  assert.match(genForm, /promptTextareaRef\.current\?\.focus\(\)/);

  const extendForm = readRepoFile("components/music/extend-music-form.tsx");
  assert.match(extendForm, /label: "Upgrade"/);
  assert.match(extendForm, /onClick=\{openUpgradeFromToast\}/);

  const uploadSec = readRepoFile("components/blocks/upload-section/index.tsx");
  assert.match(uploadSec, /label: "Upgrade"/);
  assert.match(uploadSec, /onClick=\{openUpgradeFromToast\}/);

  const modal = readRepoFile("components/pricing/mobile-starter-pricing-modal.tsx");
  assert.match(modal, /h-\[92dvh\] max-h-\[92dvh\]/);
  assert.match(modal, /triggerPrimaryCheckout/);
  assert.match(modal, /ref=\{checkoutFooterRef\}/);
  assert.match(modal, /onClick=\{triggerPrimaryCheckout\}/);

  const creationsPage = readRepoFile("app/[locale]/(default)/creations/page.tsx");
  assert.match(creationsPage, /grid-cols-1 sm:grid-cols-2/);

  const multiCard = readRepoFile("components/music/multi-music-card.tsx");
  assert.match(multiCard, /generation\.status === "failed"/);
  assert.match(multiCard, /href="\/"/);

  const sampleWorks = readRepoFile("components/music/sample-works.tsx");
  assert.match(sampleWorks, /loadingId/);
  assert.match(sampleWorks, /pointer-events-none/);

  const gallery = readRepoFile("components/blocks/music-gallery/index.tsx");
  assert.match(gallery, /likedIds/);
  assert.match(gallery, /toggleLike/);
  assert.match(gallery, /opacity-100 md:opacity-0/);
});

test("Strategy whitelist: 15s pre-generation start delay remains untouched", () => {
  const countryStrategy = readRepoFile("lib/country-strategy.ts");
  assert.match(countryStrategy, /const MUSIC_GENERATION_START_DELAY_MS\s*=\s*15\s*\*\s*1000\s*;/);
});

test("Cloud build guard: wrangler [env.production.vars] injects NEXT_PUBLIC_* and blocks localhost/ngrok", async () => {
  const os = await import("node:os");
  const { parseWranglerProdVars, extractCompileTimeProdEnv, scanOpenNextArtifacts } = await import(
    "../scripts/build-worker-prod.mjs"
  );
  const prodVars = parseWranglerProdVars(readRepoFile("wrangler.toml"));
  const compileEnv = extractCompileTimeProdEnv(prodVars);
  assert.equal(compileEnv.NEXT_PUBLIC_WEB_URL, "https://www.producerai.art");
  assert.equal(compileEnv.NEXT_PUBLIC_MICROSOFT_ANALYTICS_ID, "x7nszeqo6q");
  assert.equal(compileEnv.NEXT_PUBLIC_AUTH_GOOGLE_ENABLED, "true");
  assert.equal(compileEnv.NEXT_PUBLIC_USE_PRICING_MODAL, "true");
  assert.equal(compileEnv.NEXT_PUBLIC_PAYPAL_ENABLED, "false");
  assert.equal(compileEnv.NEXT_PUBLIC_ANYWAY_ENABLED, "false");
  assert.throws(() =>
    extractCompileTimeProdEnv({ NEXT_PUBLIC_WEB_URL: "http://localhost:3000" }),
  );
  assert.throws(() =>
    extractCompileTimeProdEnv({ NEXT_PUBLIC_WEB_URL: "https://abc.ngrok-free.app" }),
  );

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "cf-build-guard-"));
  try {
    fs.mkdirSync(path.join(tmpRoot, ".open-next", "assets"), { recursive: true });
    fs.mkdirSync(path.join(tmpRoot, ".open-next", "server-functions", "default", "node_modules", "next"), {
      recursive: true,
    });
    fs.writeFileSync(
      path.join(tmpRoot, ".open-next", "server-functions", "default", "node_modules", "next", "dev.js"),
      'const devUrl = "http://127.0.0.1:9229/json/list";',
    );
    fs.writeFileSync(
      path.join(tmpRoot, ".open-next", "worker.js"),
      [
        'const u="https://www.producerai.art";',
        'const authFallback=new URL("http://localhost:3000/api/auth");',
        'const doc={curl_example:"curl -H \'CF-IPCountry: CN\' http://localhost:3000/api/test-country"};',
        'const isLocal=["localhost","127.0.0.1"].includes(host);',
        't4.host="localhost:3000",t4.protocol="http";',
      ].join("\n"),
    );
    assert.equal(scanOpenNextArtifacts(tmpRoot).scannedFiles, 1);

    for (const leaked of [
      'const base="http://localhost:3000";',
      'const base="http://127.0.0.1:3000/api/webhook";',
      'const hook="https://demo.ngrok-free.app/api/kie-webhook";',
    ]) {
      fs.writeFileSync(path.join(tmpRoot, ".open-next", "bad.js"), leaked);
      assert.throws(() => scanOpenNextArtifacts(tmpRoot), `expected throw for ${leaked}`);
      fs.rmSync(path.join(tmpRoot, ".open-next", "bad.js"));
    }

    fs.writeFileSync(
      path.join(tmpRoot, ".open-next", "assets", "._indexnow-key.txt"),
      "junk",
    );
    assert.throws(() => scanOpenNextArtifacts(tmpRoot));
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
