import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  createKieCallbackToken,
  verifyKieCallbackToken,
} from "../lib/kie-callback-token.ts";
import {
  createRunwareCallbackToken,
  verifyRunwareCallbackToken,
} from "../lib/runware-callback-token.ts";
import { assertSafeRemoteMediaUrl } from "../lib/safe-remote-media-url.ts";
import {
  RUNWARE_MUSIC_FALLBACK_DURATION_SECONDS,
  RUNWARE_MUSIC_FALLBACK_MODEL,
  RUNWARE_MUSIC_FALLBACK_STEPS,
  RUNWARE_PRIMARY_POLL_TIMEOUT_MS,
  hasRunwarePrimaryPollDeadlineElapsed,
  normalizeRunwareQueryResponse,
  normalizeRunwareResponse,
  submitRunwareMusic,
} from "../services/runware-music-provider.ts";

const generationId = "generation-123";
const secret = "test-webhook-secret";
const token = await createKieCallbackToken({ generationId, secret });

assert.deepEqual(await verifyKieCallbackToken({
  generationId,
  token,
  secret,
}), { valid: true });
assert.deepEqual(await verifyKieCallbackToken({
  generationId,
  token: `${token}tampered`,
  secret,
}), { valid: false, reason: "invalid_token" });
assert.deepEqual(await verifyKieCallbackToken({
  generationId: "different-generation",
  token,
  secret,
}), { valid: false, reason: "invalid_token" });
assert.deepEqual(await verifyKieCallbackToken({
  generationId,
  token,
  secret: undefined,
}), { valid: false, reason: "missing_secret" });

const runwareTaskUUID = "11111111-1111-4111-8111-111111111111";
const acceptedAt = "2026-08-23T00:00:00.000Z";
const acceptedAtMs = Date.parse(acceptedAt);
assert.equal(RUNWARE_PRIMARY_POLL_TIMEOUT_MS, 15_000);
assert.equal(hasRunwarePrimaryPollDeadlineElapsed(acceptedAt, acceptedAtMs + 14_999), false);
assert.equal(hasRunwarePrimaryPollDeadlineElapsed(acceptedAt, acceptedAtMs + 15_000), true);
assert.equal(hasRunwarePrimaryPollDeadlineElapsed(undefined, acceptedAtMs + 60_000), false);
const runwareToken = await createRunwareCallbackToken({
  generationId,
  taskUUID: runwareTaskUUID,
  attempt: 1,
  secret,
});
assert.deepEqual(await verifyRunwareCallbackToken({
  generationId,
  taskUUID: runwareTaskUUID,
  attempt: 1,
  token: runwareToken,
  secret,
}), { valid: true });
assert.deepEqual(await verifyRunwareCallbackToken({
  generationId,
  taskUUID: runwareTaskUUID,
  attempt: 2,
  token: runwareToken,
  secret,
}), { valid: false, reason: "invalid_token" });

for (const status of [404, 429, 500, 503]) {
  assert.equal(
    normalizeRunwareQueryResponse({ errors: [{ status, message: "temporary query error" }] }, runwareTaskUUID, status).kind,
    "outcome_unknown",
  );
}
assert.equal(
  normalizeRunwareQueryResponse({ data: [{ taskUUID: runwareTaskUUID, status: "failed", message: "generation failed" }] }, runwareTaskUUID).kind,
  "failed",
);
assert.deepEqual(
  normalizeRunwareResponse({ errors: [{ code: "invalidLyrics", message: "Invalid Lyrics" }] }, runwareTaskUUID),
  {
    kind: "failed",
    taskUUID: runwareTaskUUID,
    code: "invalidLyrics",
    message: "Invalid Lyrics",
    retryable: false,
    fallbackable: true,
  },
);
assert.equal(
  normalizeRunwareResponse({ errors: [{ code: "invalidSteps", message: "Invalid steps" }] }, runwareTaskUUID).fallbackable,
  true,
);

const originalFetch = globalThis.fetch;
const originalRunwareKey = process.env.RUNWARE_API_KEY;
const submittedBodies = [];
process.env.RUNWARE_API_KEY = "test-key";
globalThis.fetch = async (_url, init) => {
  submittedBodies.push(JSON.parse(init.body));
  const taskUUID = submittedBodies.at(-1)[0].taskUUID;
  return new Response(JSON.stringify({ data: [{ taskUUID, status: "processing" }] }), { status: 200 });
};
try {
  await submitRunwareMusic({
    taskUUID: runwareTaskUUID,
    webhookURL: "https://example.com/webhook",
    music: { prompt: "Instrumental piano", make_instrumental: true, is_lyrics_mode: false },
  });
  assert.equal("settings" in submittedBodies.at(-1)[0], false);

  const fallbackTaskUUID = "44444444-4444-4444-8444-444444444444";
  await submitRunwareMusic({
    taskUUID: fallbackTaskUUID,
    webhookURL: "https://example.com/webhook",
    music: { prompt: "Instrumental fallback", make_instrumental: true, is_lyrics_mode: false },
    model: RUNWARE_MUSIC_FALLBACK_MODEL,
    durationSeconds: RUNWARE_MUSIC_FALLBACK_DURATION_SECONDS,
    steps: RUNWARE_MUSIC_FALLBACK_STEPS,
  });
  assert.equal(submittedBodies.at(-1)[0].model, "runware:ace-step@v1.5-turbo");
  assert.equal(submittedBodies.at(-1)[0].duration, 120);
  assert.equal(submittedBodies.at(-1)[0].steps, 10);

  const lyricsTaskUUID = "22222222-2222-4222-8222-222222222222";
  await submitRunwareMusic({
    taskUUID: lyricsTaskUUID,
    webhookURL: "https://example.com/webhook",
    music: { prompt: `  ${"a".repeat(3010)}  `, make_instrumental: false, is_lyrics_mode: true },
  });
  assert.equal(submittedBodies.at(-1)[0].settings.lyrics.length, 3000);

  const beforeShortLyrics = submittedBodies.length;
  const shortLyrics = await submitRunwareMusic({
    taskUUID: "33333333-3333-4333-8333-333333333333",
    webhookURL: "https://example.com/webhook",
    music: { prompt: "short", make_instrumental: false, is_lyrics_mode: true },
  });
  assert.equal(shortLyrics.kind, "failed");
  assert.equal(shortLyrics.kind === "failed" && shortLyrics.fallbackable, true);
  assert.equal(submittedBodies.length, beforeShortLyrics);
} finally {
  globalThis.fetch = originalFetch;
  if (originalRunwareKey === undefined) delete process.env.RUNWARE_API_KEY;
  else process.env.RUNWARE_API_KEY = originalRunwareKey;
}

assert.equal(assertSafeRemoteMediaUrl("https://cdn.example.com/song.mp3").hostname, "cdn.example.com");
for (const unsafeUrl of [
  "http://cdn.example.com/song.mp3",
  "https://localhost/song.mp3",
  "https://127.0.0.1/song.mp3",
  "https://10.0.0.1/song.mp3",
  "https://169.254.169.254/latest/meta-data",
  "https://[::1]/song.mp3",
  "https://user:pass@example.com/song.mp3",
]) {
  assert.throws(() => assertSafeRemoteMediaUrl(unsafeUrl), /unsafe_media_url/);
}

const generateRoute = await readFile(new URL("../app/api/generate-music/route.ts", import.meta.url), "utf8");
const webhookRoute = await readFile(new URL("../app/api/kie-webhook/route.ts", import.meta.url), "utf8");
const statusRoute = await readFile(new URL("../app/api/music-task-status/route.ts", import.meta.url), "utf8");
const generatorForm = await readFile(new URL("../components/music/generator-form.tsx", import.meta.url), "utf8");
const migration = await readFile(new URL("../data/migrate_music_generation_cost_guards.sql", import.meta.url), "utf8");
const runwareGenerateRoute = await readFile(new URL("../app/api/generate-music-runware/route.ts", import.meta.url), "utf8");
const runwareStatusRoute = await readFile(new URL("../app/api/music-task-status-runware/route.ts", import.meta.url), "utf8");
const runwareWebhookRoute = await readFile(new URL("../app/api/runware-music-webhook/route.ts", import.meta.url), "utf8");
const runwareRouting = await readFile(new URL("../services/runware-music-routing.ts", import.meta.url), "utf8");
const runwareFinalizer = await readFile(new URL("../services/music-generation-finalizer.ts", import.meta.url), "utf8");

assert.ok(generateRoute.indexOf('if (!user_uuid)') < generateRoute.indexOf("Calling KIE API"));
assert.doesNotMatch(generateRoute, /will retry once|Retrying after 2s|const callKie/);
assert.match(generateRoute, /reserveMusicGenerationCredits/);
assert.match(generateRoute, /client_request_id/);
assert.match(webhookRoute, /verifyKieCallbackToken/);
assert.doesNotMatch(webhookRoute, /increaseCredits/);
assert.match(webhookRoute, /refundMusicGenerationCreditsOnce/);
assert.match(statusRoute, /record\.user_uuid !== userUuid/);
assert.doesNotMatch(statusRoute, /increaseCredits/);
assert.ok(generatorForm.indexOf("if (isGeneratingRef.current) return") < generatorForm.indexOf("const generationEndpoint"));
assert.match(migration, /pg_advisory_xact_lock/);
assert.match(migration, /music_reserve:/);
assert.match(migration, /music_refund:/);
assert.match(migration, /ON CONFLICT \(trans_no\) DO NOTHING/);
assert.match(migration, /SECURITY DEFINER/);
assert.match(migration, /REVOKE EXECUTE/);
assert.match(migration, /daily_music_used_date/);
assert.match(migration, /credit_source/);
assert.match(migration, /daily_free/);
assert.match(migration, /AT TIME ZONE 'UTC'/);
assert.match(runwareGenerateRoute, /reserveMusicGenerationCredits/);
assert.match(runwareGenerateRoute, /paid_users_use_kie/);
assert.match(runwareWebhookRoute, /verifyRunwareCallbackToken/);
assert.match(runwareWebhookRoute, /active_external_task_id !== taskUUID/);
assert.match(runwareRouting, /RUNWARE_MAX_ATTEMPTS = 2/);
assert.match(runwareRouting, /hasPrimaryRunwarePollTimedOut/);
assert.match(runwareRouting, /handleRunwarePollingResult/);
assert.match(runwareRouting, /code: "primary_timeout"/);
assert.match(runwareRouting, /startRunwareModelFallback/);
assert.match(runwareRouting, /RUNWARE_MUSIC_FALLBACK_DURATION_SECONDS/);
assert.match(runwareRouting, /claimMusicProviderAttempt/);
assert.match(runwareRouting, /result\.fallbackable/);
assert.match(runwareStatusRoute, /waitUntilMediaWork\(handleRunwarePollingResult/);
assert.doesNotMatch(runwareStatusRoute, /await handleRunwarePollingResult/);
assert.match(runwareFinalizer, /from: \[MusicGenerationStatus\.Finalizing\]/);
assert.match(runwareFinalizer, /to: MusicGenerationStatus\.Processing/);

console.log("music cost guard tests: OK");
