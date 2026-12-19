export const RUNWARE_MUSIC_MODEL = process.env.RUNWARE_MUSIC_MODEL || "runware:ace-step@v1.5-xl-turbo";
export const RUNWARE_MUSIC_FALLBACK_MODEL = process.env.RUNWARE_MUSIC_FALLBACK_MODEL || "runware:ace-step@v1.5-turbo";
export const RUNWARE_MUSIC_FALLBACK_DURATION_SECONDS = 120;
export const RUNWARE_MUSIC_FALLBACK_STEPS = 10;
export const RUNWARE_PRIMARY_POLL_TIMEOUT_MS = 15_000;

export function hasRunwarePrimaryPollDeadlineElapsed(acceptedAt: string | undefined, now = Date.now()) {
  const acceptedAtMs = Date.parse(acceptedAt || "");
  return Number.isFinite(acceptedAtMs) && now - acceptedAtMs >= RUNWARE_PRIMARY_POLL_TIMEOUT_MS;
}

export type RunwareMusicInput = {
  prompt: string;
  tags?: string;
  title?: string;
  music_style?: string;
  make_instrumental?: boolean;
  is_lyrics_mode?: boolean;
};

export type RunwareResult =
  | { kind: "accepted"; taskUUID: string; cost?: number }
  | { kind: "processing"; taskUUID: string; cost?: number }
  | { kind: "succeeded"; taskUUID: string; audioURL: string; audioUUID?: string; cost?: number; duration?: number }
  | { kind: "failed"; taskUUID: string; code?: string; message: string; retryable: boolean; fallbackable?: boolean }
  | { kind: "outcome_unknown"; taskUUID: string; message: string };

function apiUrl() {
  return `${(process.env.RUNWARE_API_BASE_URL || "https://api.runware.ai").replace(/\/$/, "")}/v1`;
}

function errorResult(taskUUID: string, value: any, httpStatus?: number): RunwareResult {
  const code = String(value?.code || value?.status || (httpStatus ? `http_${httpStatus}` : "provider_error"));
  const message = String(value?.message || value?.error || (httpStatus ? `Runware HTTP ${httpStatus}` : "Runware generation failed"));
  const normalized = `${code} ${message} ${httpStatus ?? ""}`.toLowerCase();
  const terminal = [
    "400", "401", "402", "403", "422", "invalid", "apikey", "api key", "unauthorized", "forbidden", "unauthenticated",
    "auth", "balance", "credit", "quota", "copyright", "moderation", "policy", "inappropriate",
  ].some((needle) => normalized.includes(needle));
  const policyBlocked = ["copyright", "moderation", "policy", "inappropriate"]
    .some((needle) => normalized.includes(needle));
  const fallbackable =
    !policyBlocked &&
    [
      "invalidlyrics",
      "invalidprompt",
      "invalidsettings",
      "invalidsteps",
      "unsupportedlanguage",
      "unsupported_language",
      "invalidapikey",
      "invalid_api_key",
      "apikey",
      "api key",
      "missing_api_key",
      "unauthorized",
      "forbidden",
      "unauthenticated",
      "insufficientcredits",
      "insufficient_credits",
      "insufficientbalance",
      "balance",
      "credit",
      "quota",
      "401",
      "402",
      "403",
      "auth",
    ].some((needle) => normalized.includes(needle));
  return { kind: "failed", taskUUID, code, message, retryable: !terminal, fallbackable };
}

export function normalizeRunwareResponse(payload: any, expectedTaskUUID: string): RunwareResult {
  const error = Array.isArray(payload?.errors) ? payload.errors[0] : undefined;
  if (error) return errorResult(expectedTaskUUID, error);
  const item = Array.isArray(payload?.data) ? payload.data[0] : payload?.taskUUID ? payload : undefined;
  if (!item) return { kind: "outcome_unknown", taskUUID: expectedTaskUUID, message: "Runware returned no task data" };
  const taskUUID = String(item.taskUUID || expectedTaskUUID);
  if (taskUUID !== expectedTaskUUID) return { kind: "failed", taskUUID: expectedTaskUUID, message: "Runware task mismatch", retryable: false };
  if (item.error || item.status === "error" || item.status === "failed") return errorResult(taskUUID, item.error || item);
  if (item.audioURL) {
    return {
      kind: "succeeded", taskUUID, audioURL: item.audioURL, audioUUID: item.audioUUID,
      cost: typeof item.cost === "number" ? item.cost : undefined,
      duration: typeof item.duration === "number" ? item.duration : undefined,
    };
  }
  return { kind: item.status === "processing" ? "processing" : "accepted", taskUUID, cost: item.cost };
}

/**
 * Query transport/provider availability errors do not prove that the original
 * generation failed. Keep reconciling the same task UUID instead of consuming
 * a retry and potentially creating duplicate music.
 */
export function normalizeRunwareQueryResponse(
  payload: any,
  taskUUID: string,
  httpStatus = 200,
): RunwareResult {
  if (httpStatus < 200 || httpStatus >= 300) {
    const failure = errorResult(
      taskUUID,
      payload?.errors?.[0] || { status: httpStatus, message: `Runware HTTP ${httpStatus}` },
      httpStatus,
    );
    if (failure.kind === "failed" && !failure.retryable) return failure;
    return { kind: "outcome_unknown", taskUUID, message: `Runware query HTTP ${httpStatus}` };
  }
  const result = normalizeRunwareResponse(payload, taskUUID);
  if (Array.isArray(payload?.errors) && result.kind === "failed" && result.retryable) {
    return { kind: "outcome_unknown", taskUUID, message: result.message };
  }
  return result;
}

function buildPrompt(input: RunwareMusicInput) {
  return [input.music_style || input.tags, input.is_lyrics_mode ? input.title : input.prompt]
    .filter(Boolean).join(". ").trim().slice(0, 3000) || "Instrumental music";
}

export async function submitRunwareMusic(input: {
  taskUUID: string;
  webhookURL: string;
  music: RunwareMusicInput;
  model?: string;
  durationSeconds?: number;
  steps?: number;
}): Promise<RunwareResult> {
  const key = process.env.RUNWARE_API_KEY;
  if (!key) return { kind: "failed", taskUUID: input.taskUUID, code: "missing_api_key", message: "RUNWARE_API_KEY is missing", retryable: false, fallbackable: true };
  const configuredDuration = input.durationSeconds ?? Number(process.env.RUNWARE_MUSIC_DURATION_SECONDS || 180);
  const duration = Math.min(300, Math.max(30, Number.isFinite(configuredDuration) ? configuredDuration : 180));
  const settings: Record<string, unknown> = {};
  if (!input.music.make_instrumental && input.music.is_lyrics_mode) {
    const lyrics = input.music.prompt?.trim() || "";
    if (lyrics.length < 10) {
      return {
        kind: "failed",
        taskUUID: input.taskUUID,
        code: "invalidLyrics",
        message: "Runware lyrics must contain at least 10 characters",
        retryable: false,
        fallbackable: true,
      };
    }
    settings.lyrics = lyrics.slice(0, 3000);
  }
  const body = [{
    taskType: "audioInference",
    taskUUID: input.taskUUID,
    model: input.model || RUNWARE_MUSIC_MODEL,
    positivePrompt: buildPrompt(input.music),
    duration,
    ...(input.steps !== undefined ? { steps: input.steps } : {}),
    numberResults: 1,
    outputType: "URL",
    outputFormat: "MP3",
    deliveryMethod: "async",
    webhookURL: input.webhookURL,
    includeCost: true,
    ...(Object.keys(settings).length ? { settings } : {}),
  }];
  let response: Response;
  try {
    response = await fetch(apiUrl(), {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify(body),
    });
  } catch (error) {
    return { kind: "outcome_unknown", taskUUID: input.taskUUID, message: error instanceof Error ? error.message : "network_error" };
  }
  let payload: any;
  try { payload = await response.json(); } catch { payload = undefined; }
  if (response.status >= 500) return { kind: "outcome_unknown", taskUUID: input.taskUUID, message: `Runware HTTP ${response.status}` };
  if (!response.ok) return errorResult(input.taskUUID, payload?.errors?.[0] || { status: response.status, message: `Runware HTTP ${response.status}` }, response.status);
  return normalizeRunwareResponse(payload, input.taskUUID);
}

export async function queryRunwareMusic(taskUUID: string): Promise<RunwareResult> {
  const key = process.env.RUNWARE_API_KEY;
  if (!key) return { kind: "failed", taskUUID, code: "missing_api_key", message: "RUNWARE_API_KEY is missing", retryable: false, fallbackable: true };
  try {
    const response = await fetch(apiUrl(), {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify([{ taskType: "getResponse", taskUUID }]),
    });
    const payload = await response.json().catch(() => undefined);
    return normalizeRunwareQueryResponse(payload, taskUUID, response.status);
  } catch (error) {
    return { kind: "outcome_unknown", taskUUID, message: error instanceof Error ? error.message : "network_error" };
  }
}
