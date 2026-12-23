import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { buildVocalRemoverTracks } from "../lib/vocal-remover-parser.ts";
import {
  isCopyrightCatalogRejection,
  isRunwareAudioTaskId,
  extractRunwareAudioTaskUuid,
} from "../lib/runware-audio-helpers.ts";

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

test("Vocal Remover & Stem Splitter run on Replicate Demucs (no commercial copyright block) and allow free trial", () => {
  const service = read("services/replicate-vocal-remover.ts");
  assert.match(service, /api\.replicate\.com\/v1/);
  assert.match(service, /htdemucs_6s/);
  assert.match(service, /stem:\s*"vocals"/);
  assert.match(service, /provider:\s*"replicate"/);
  assert.match(service, /if \(provider === "kie"\)/);

  const upload = read("app/api/ai-vocal-remover/upload/route.ts");
  assert.doesNotMatch(upload, /paid_account_required/);
  assert.match(upload, /rejectVpnProxyRequest\(req,\s*\{\s*isPaidUser:\s*Boolean\(credits\?\.is_recharged\)\s*\}\)/);

  const proc = read("app/api/ai-vocal-remover/process/route.ts");
  assert.match(proc, /rejectVpnProxyRequest/);
  assert.match(proc, /provider:\s*prediction\.provider\s*\|\|\s*"replicate"/);

  const status = read("app/api/ai-vocal-remover/status/route.ts");
  assert.match(status, /getVocalRemoverPrediction\(task\.task_id,\s*provider\)/);
});

test("Vocal remover parser formats 2-stem Vocal+Instrumental and 6-stem Demucs tracks accurately", () => {
  const validate = (raw) => new URL(raw);
  const twoStem = buildVocalRemoverTracks(
    {
      vocals: "https://replicate.delivery/v.mp3",
      other: "https://replicate.delivery/o.mp3",
      drums: null,
    },
    "separate_vocal",
    validate,
  );
  assert.deepEqual(
    twoStem.map((t) => [t.id, t.title]),
    [
      ["vocals", "Vocals"],
      ["other", "Instrumental"],
    ],
  );

  const sixStem = buildVocalRemoverTracks(
    {
      vocals: "https://replicate.delivery/v.mp3",
      drums: "https://replicate.delivery/d.mp3",
      bass: "https://replicate.delivery/b.mp3",
      guitar: "https://replicate.delivery/g.mp3",
      piano: "https://replicate.delivery/p.mp3",
      other: "https://replicate.delivery/o.mp3",
    },
    "split_stem",
    validate,
  );
  assert.deepEqual(
    sixStem.map((t) => [t.id, t.title]),
    [
      ["vocals", "Vocals"],
      ["drums", "Drums"],
      ["bass", "Bass"],
      ["guitar", "Guitar"],
      ["piano", "Piano"],
      ["other", "Other Instruments"],
    ],
  );
});

test("Copyright/catalog rejection detection & Runware task ID helpers work cleanly", () => {
  assert.equal(isCopyrightCatalogRejection("This audio matches an existing recording in our catalog."), true);
  assert.equal(isCopyrightCatalogRejection("audio_matched_existing_work"), true);
  assert.equal(isCopyrightCatalogRejection("", 413), true);
  assert.equal(isCopyrightCatalogRejection("timeout", 504), false);

  assert.equal(isRunwareAudioTaskId("runware:abc-123"), true);
  assert.equal(isRunwareAudioTaskId("runware:pending"), true);
  assert.equal(isRunwareAudioTaskId("9da4b435180b2e39a5c31fd731916f84"), false);
  assert.equal(extractRunwareAudioTaskUuid("runware:abc-123"), "abc-123");
  assert.equal(extractRunwareAudioTaskUuid("runware:pending"), "");
});

test("All 4 Studio audio-transform tools unlock free trials via Runware & wire atomic Kie-413 commercial fallback", () => {
  const tools = [
    "ai-cover-generator",
    "ai-music-remixer",
    "add-vocals-to-music",
    "ai-voice-changer",
  ];
  for (const tool of tools) {
    const gen = read(`app/api/${tool}/generate/route.ts`);
    assert.doesNotMatch(gen, /error:\s*"free_users_use_runware"/, `${tool} should not block free users with 403`);
    assert.doesNotMatch(gen, /error:\s*"paid_account_required"/, `${tool} should not block free users with 403`);
    assert.match(gen, /submitRunwareAudioTransform/, `${tool} generate must route free users & sync 413 fallback to Runware`);
    assert.match(gen, /rejectVpnProxyRequest\(req,\s*\{\s*isPaidUser\s*\}\)/, `${tool} must keep VPN guard active`);
    assert.match(gen, /payload\?\.code === 200 \|\| payload\?\.code == null/, `${tool} must not short-circuit HTTP 200 Kie code=413 to submission_unknown`);

    const status = read(`app/api/${tool}/status/route.ts`);
    assert.match(status, /isRunwareAudioTaskId/, `${tool} status must poll Runware tasks`);
    assert.match(status, /pollRunwareAudioTransform\([^)]*record\.updated_at/, `${tool} status must pass updated_at for runware:pending staleness timeout`);
    assert.match(status, /attemptRunwareCommercialFallback/, `${tool} status must run atomic Runware fallback on Kie 413`);

    const webhook = read(`app/api/${tool}/webhook/route.ts`);
    assert.match(webhook, /attemptRunwareCommercialFallback/, `${tool} webhook must run atomic Runware fallback on Kie 413`);
  }
  const transformSvc = read("services/runware-audio-transform.ts");
  assert.match(transformSvc, /FALLBACK_PENDING_TIMEOUT_MS/);
  assert.match(transformSvc, /fallback_submission_timeout/);
  assert.match(transformSvc, /const committed = await params\.commitTaskId/);
});

test("Boss strategy whitelist (15s delay) and download paywalls remain intact", () => {
  assert.match(read("lib/country-strategy.ts"), /MUSIC_GENERATION_START_DELAY_MS\s*=\s*15\s*\*\s*1000/);
  assert.match(read("components/ai-vocal-remover/workspace.tsx"), /GatedTrackDownloadButton/);
  assert.match(read("components/ai-cover-generator/cover-form.tsx"), /GatedTrackDownloadButton/);
  assert.match(read("components/music-remixer/remixer-form.tsx"), /GatedTrackDownloadButton/);
  assert.match(read("components/add-vocals-to-music/add-vocals-form.tsx"), /GatedTrackDownloadButton/);
  assert.match(read("components/ai-voice-changer/voice-changer-form.tsx"), /GatedTrackDownloadButton/);
});
