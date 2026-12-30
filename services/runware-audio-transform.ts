import { getUuid } from "@/lib/hash";
import { assertSafeRemoteMediaUrl } from "@/lib/safe-remote-media-url";
import {
  RUNWARE_AUDIO_TASK_PREFIX,
  RUNWARE_FALLBACK_PENDING_TASK_ID,
  extractRunwareAudioTaskUuid,
  isCopyrightCatalogRejection,
  isRunwareAudioTaskId,
  isRunwareAudioTaskTimedOut,
  validateRunwareAudioInput,
} from "@/lib/runware-audio-helpers";
import {
  RUNWARE_MUSIC_MODEL,
  normalizeRunwareResponse,
  queryRunwareMusic,
} from "@/services/runware-music-provider";

export {
  RUNWARE_AUDIO_TASK_PREFIX,
  RUNWARE_FALLBACK_PENDING_TASK_ID,
  extractRunwareAudioTaskUuid,
  isCopyrightCatalogRejection,
  isRunwareAudioTaskId,
};

export function isRunwareAudioTransformConfigured(): boolean {
  return Boolean((process.env.RUNWARE_API_KEY || "").trim());
}

export async function submitRunwareAudioTransform(input: {
  sourceAudioUrl: string;
  sourceDuration?: number | null;
  prompt: string;
  lyrics?: string;
  instrumental?: boolean;
  model?: string;
}): Promise<
  | { ok: true; taskId: string; taskUUID: string }
  | { ok: false; error: string; retryable: boolean }
> {
  const apiKey = (process.env.RUNWARE_API_KEY || "").trim();
  if (!apiKey) {
    return { ok: false, error: "service_not_configured", retryable: false };
  }

  assertSafeRemoteMediaUrl(input.sourceAudioUrl);
  const precheck = validateRunwareAudioInput({
    sourceAudioUrl: input.sourceAudioUrl,
    sourceDuration: input.sourceDuration,
  });
  if (!precheck.ok) {
    return { ok: false, error: precheck.error, retryable: false };
  }

  const taskUUID = getUuid();
  const baseUrl = (process.env.RUNWARE_API_BASE_URL || "https://api.runware.ai").replace(/\/$/, "");
  const positivePrompt = (input.prompt || "Studio quality music arrangement").trim().slice(0, 3000);
  const settings: Record<string, unknown> = {};
  if (!input.instrumental && input.lyrics && input.lyrics.trim().length >= 10) {
    settings.lyrics = input.lyrics.trim().slice(0, 3000);
  }

  // Note: Runware audioInference matches input audio duration automatically and rejects explicit `duration` when `inputs.audio` is set.
  const payloadBody = [
    {
      taskType: "audioInference",
      taskUUID,
      model: input.model || RUNWARE_MUSIC_MODEL,
      positivePrompt,
      numberResults: 1,
      outputType: "URL",
      outputFormat: "MP3",
      deliveryMethod: "async",
      includeCost: true,
      inputs: {
        audio: input.sourceAudioUrl,
      },
      ...(Object.keys(settings).length ? { settings } : {}),
    },
  ];

  let response: Response;
  try {
    response = await fetch(`${baseUrl}/v1`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(payloadBody),
      signal: AbortSignal.timeout(25_000),
    });
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "network_error",
      retryable: true,
    };
  }

  const payload = await response.json().catch(() => undefined);
  if (response.status >= 500) {
    return { ok: false, error: `runware_http_${response.status}`, retryable: true };
  }
  if (!response.ok) {
    const errMsg = payload?.errors?.[0]?.message || payload?.errors?.[0]?.code || `runware_http_${response.status}`;
    return { ok: false, error: String(errMsg), retryable: response.status === 429 };
  }

  const normalized = normalizeRunwareResponse(payload, taskUUID);
  if (normalized.kind === "failed") {
    return { ok: false, error: normalized.message || normalized.code || "runware_failed", retryable: normalized.retryable };
  }

  return {
    ok: true,
    taskId: `${RUNWARE_AUDIO_TASK_PREFIX}${taskUUID}`,
    taskUUID,
  };
}

export const FALLBACK_PENDING_TIMEOUT_MS = 60_000;

export async function pollRunwareAudioTransform(
  prefixedTaskId: string,
  defaultTitle: string,
  updatedAt?: string | null,
): Promise<
  | { status: "processing" }
  | { status: "completed"; tracks: Array<{ id: string; title: string; audio_url: string; duration?: number; metadata: Record<string, unknown> }> }
  | { status: "failed"; error: string }
> {
  if (prefixedTaskId === RUNWARE_FALLBACK_PENDING_TASK_ID) {
    const updatedMs = updatedAt ? Date.parse(updatedAt) : NaN;
    if (Number.isFinite(updatedMs) && Date.now() - updatedMs > FALLBACK_PENDING_TIMEOUT_MS) {
      return { status: "failed", error: "fallback_submission_timeout" };
    }
    return { status: "processing" };
  }
  const taskUUID = extractRunwareAudioTaskUuid(prefixedTaskId);
  if (!taskUUID) return { status: "processing" };

  const result = await queryRunwareMusic(taskUUID);
  if (result.kind === "succeeded") {
    return {
      status: "completed",
      tracks: [
        {
          id: result.audioUUID || taskUUID,
          title: defaultTitle,
          audio_url: result.audioURL,
          duration: result.duration,
          metadata: {
            provider: "runware",
            model: RUNWARE_MUSIC_MODEL,
            ...(result.cost !== undefined ? { provider_cost_usd: result.cost } : {}),
          },
        },
      ],
    };
  }
  if (result.kind === "failed" && !result.retryable) {
    return { status: "failed", error: result.message || result.code || "generation_failed" };
  }
  if (isRunwareAudioTaskTimedOut(updatedAt)) {
    return { status: "failed", error: "runware_generation_timeout" };
  }
  return { status: "processing" };
}

/**
 * Atomically transitions a Kie copyright/catalog-rejected task to Runware ACE-Step audio-to-audio
 * so commercial songs succeed seamlessly without refunding/failing the user.
 */
export async function attemptRunwareCommercialFallback(params: {
  currentTaskId: string;
  sourceAudioUrl: string;
  prompt: string;
  lyrics?: string;
  instrumental?: boolean;
  errorMessage?: string | null;
  statusCode?: number | null;
  claimFallback: (expectedTaskId: string, pendingTaskId: string) => Promise<boolean>;
  commitTaskId: (expectedTaskId: string, runwareTaskId: string) => Promise<boolean>;
}): Promise<"claimed_and_submitted" | "already_claimed" | "not_eligible" | "fallback_failed"> {
  if (
    !params.sourceAudioUrl ||
    !params.currentTaskId ||
    isRunwareAudioTaskId(params.currentTaskId) ||
    !isRunwareAudioTransformConfigured() ||
    !isCopyrightCatalogRejection(params.errorMessage, params.statusCode)
  ) {
    return "not_eligible";
  }

  // Validate URL before claiming DB state so malformed URLs cannot strand a row in runware:pending.
  try {
    assertSafeRemoteMediaUrl(params.sourceAudioUrl);
  } catch {
    return "not_eligible";
  }

  let claimed = false;
  try {
    claimed = await params.claimFallback(params.currentTaskId, RUNWARE_FALLBACK_PENDING_TASK_ID);
  } catch {
    return "fallback_failed";
  }
  if (!claimed) return "already_claimed";

  try {
    const submitted = await submitRunwareAudioTransform({
      sourceAudioUrl: params.sourceAudioUrl,
      prompt: params.prompt,
      lyrics: params.lyrics,
      instrumental: params.instrumental,
    });
    if (!submitted.ok) {
      return "fallback_failed";
    }

    const committed = await params.commitTaskId(RUNWARE_FALLBACK_PENDING_TASK_ID, submitted.taskId);
    if (!committed) {
      return "fallback_failed";
    }
    return "claimed_and_submitted";
  } catch {
    return "fallback_failed";
  }
}
