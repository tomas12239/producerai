import { createRunwareCallbackToken } from "@/lib/runware-callback-token";
import {
  claimMusicProviderAttempt, findMusicGenerationByUuid, MusicGenerationStatus,
  transitionMusicGenerationStatus, updateMusicGeneration,
} from "@/models/music-generation";
import { refundMusicGenerationCreditsOnce } from "@/services/music-generation-credits";
import { finalizeRunwareMusic } from "@/services/music-generation-finalizer";
import { submitKieMusicFallback } from "@/services/kie-music-fallback";
import {
  RUNWARE_MUSIC_FALLBACK_DURATION_SECONDS,
  RUNWARE_MUSIC_FALLBACK_MODEL,
  RUNWARE_MUSIC_FALLBACK_STEPS,
  RUNWARE_MUSIC_MODEL,
  RUNWARE_PRIMARY_POLL_TIMEOUT_MS,
  hasRunwarePrimaryPollDeadlineElapsed,
  submitRunwareMusic,
  type RunwareMusicInput,
  type RunwareResult,
} from "@/services/runware-music-provider";
import type { MusicGeneration } from "@/types/music-generation";

export const RUNWARE_MAX_ATTEMPTS = 2;

function history(record: MusicGeneration, event: Record<string, unknown>) {
  return [...(record.provider_attempt_history || []), { at: new Date().toISOString(), ...event }];
}

function primaryAcceptedAt(record: MusicGeneration) {
  const accepted = [...(record.provider_attempt_history || [])].reverse().find((event: any) =>
    event?.provider === "runware"
    && event?.state === "accepted"
    && event?.task_id === record.active_external_task_id
  );
  return typeof accepted?.at === "string" ? accepted.at : undefined;
}

export function hasPrimaryRunwarePollTimedOut(record: MusicGeneration, now = Date.now()) {
  if (
    record.actual_provider !== "runware"
    || record.route_stage !== 0
    || record.actual_model !== RUNWARE_MUSIC_MODEL
  ) return false;
  return hasRunwarePrimaryPollDeadlineElapsed(primaryAcceptedAt(record), now);
}

async function startKieFallback(record: MusicGeneration, result: Extract<RunwareResult, { kind: "failed" }>, attempt: number) {
  const claimed = await claimMusicProviderAttempt({
    uuid: record.uuid, externalTaskId: result.taskUUID,
    fromStatuses: [MusicGenerationStatus.PendingSubmission, MusicGenerationStatus.Processing, MusicGenerationStatus.SubmissionUnknown],
    updates: {
      status: MusicGenerationStatus.PendingSubmission, actual_provider: "kie", actual_model: record.model,
      actual_api_family: "kie-suno", active_external_task_id: "", route_stage: 2,
      stage_attempt: 1, fallback_status: "submitting", fallback_reason: result.message,
      provider_attempt_history: history(record, { provider: "runware", attempt, task_id: result.taskUUID, state: "fallback", code: result.code }),
    },
  });
  if (!claimed) return { kind: "duplicate" as const };
  const current = await findMusicGenerationByUuid(record.uuid);
  if (!current) throw new Error("music_generation_not_found_after_fallback_claim");
  let fallback;
  try {
    fallback = await submitKieMusicFallback(current);
  } catch (error) {
    const message = error instanceof Error ? error.message : "kie_fallback_failed";
    await refundMusicGenerationCreditsOnce({ generationUuid: current.uuid, userUuid: current.user_uuid, errorMessage: message });
    await updateMusicGeneration(current.uuid, { fallback_status: "failed", fallback_reason: message });
    return { kind: "rejected" as const, message };
  }
  if (fallback.kind === "rejected") {
    await refundMusicGenerationCreditsOnce({ generationUuid: current.uuid, userUuid: current.user_uuid, errorMessage: "kie_fallback_rejected" });
    await updateMusicGeneration(current.uuid, { fallback_status: "failed", fallback_reason: fallback.message });
  }
  return fallback;
}

async function startRunwareModelFallback(
  record: MusicGeneration,
  result: Extract<RunwareResult, { kind: "failed" }>,
  attempt: number,
) {
  if (RUNWARE_MUSIC_FALLBACK_MODEL === RUNWARE_MUSIC_MODEL) {
    return startKieFallback(record, result, attempt);
  }
  const nextTaskUUID = crypto.randomUUID();
  const claimed = await claimMusicProviderAttempt({
    uuid: record.uuid,
    externalTaskId: result.taskUUID,
    fromStatuses: [MusicGenerationStatus.PendingSubmission, MusicGenerationStatus.Processing, MusicGenerationStatus.SubmissionUnknown],
    updates: {
      status: MusicGenerationStatus.PendingSubmission,
      actual_provider: "runware",
      actual_model: RUNWARE_MUSIC_FALLBACK_MODEL,
      actual_api_family: "runware-audio",
      active_external_task_id: nextTaskUUID,
      runware_task_uuid: nextTaskUUID,
      route_stage: 1,
      stage_attempt: 1,
      fallback_status: "submitting",
      fallback_reason: result.message,
      provider_attempt_history: history(record, {
        provider: "runware",
        model: RUNWARE_MUSIC_MODEL,
        attempt,
        task_id: result.taskUUID,
        state: "model_fallback",
        fallback_model: RUNWARE_MUSIC_FALLBACK_MODEL,
        code: result.code,
      }),
    },
  });
  if (!claimed) return { kind: "duplicate" as const };
  const current = await findMusicGenerationByUuid(record.uuid);
  if (!current) throw new Error("music_generation_not_found_after_runware_fallback_claim");
  return submitRunwareAttempt(current, nextTaskUUID, 1, {
    model: RUNWARE_MUSIC_FALLBACK_MODEL,
    durationSeconds: RUNWARE_MUSIC_FALLBACK_DURATION_SECONDS,
    steps: RUNWARE_MUSIC_FALLBACK_STEPS,
  });
}

async function callbackUrl(record: MusicGeneration, taskUUID: string, attempt: number) {
  const configured = process.env.RUNWARE_MUSIC_WEBHOOK_URL;
  const secret = process.env.RUNWARE_WEBHOOK_SECRET;
  if (!configured || !secret) throw new Error("runware_webhook_not_configured");
  const url = new URL(configured);
  url.searchParams.set("generation_id", record.uuid);
  url.searchParams.set("task_uuid", taskUUID);
  url.searchParams.set("attempt", String(attempt));
  url.searchParams.set("token", await createRunwareCallbackToken({ generationId: record.uuid, taskUUID, attempt, secret }));
  return url.toString();
}

export async function submitRunwareAttempt(
  record: MusicGeneration,
  taskUUID: string,
  attempt: number,
  options: { model?: string; durationSeconds?: number; steps?: number } = {},
): Promise<any> {
  const model = options.model || record.actual_model || RUNWARE_MUSIC_MODEL;
  const result = await submitRunwareMusic({
    taskUUID,
    webhookURL: await callbackUrl(record, taskUUID, attempt),
    music: (record.provider_request_payload || { prompt: record.prompt || "" }) as RunwareMusicInput,
    model,
    durationSeconds: options.durationSeconds,
    steps: options.steps,
  });
  if (result.kind === "accepted" || result.kind === "processing") {
    await transitionMusicGenerationStatus({
      uuid: record.uuid,
      from: [MusicGenerationStatus.PendingSubmission],
      to: MusicGenerationStatus.Processing,
      updates: {
        actual_provider: "runware", actual_model: model,
        actual_api_family: "runware-audio", active_external_task_id: taskUUID,
        runware_task_uuid: taskUUID, stage_attempt: attempt, error_message: "",
        provider_attempt_history: history(record, { provider: "runware", model, attempt, task_id: taskUUID, state: "accepted" }),
      },
    });
    return result;
  }
  if (result.kind === "outcome_unknown") {
    await transitionMusicGenerationStatus({
      uuid: record.uuid, from: [MusicGenerationStatus.PendingSubmission], to: MusicGenerationStatus.SubmissionUnknown,
      updates: {
        active_external_task_id: taskUUID, runware_task_uuid: taskUUID, stage_attempt: attempt,
        error_message: "runware_submission_unknown",
        provider_attempt_history: history(record, { provider: "runware", model, attempt, task_id: taskUUID, state: "submission_unknown" }),
      },
    });
    return result;
  }
  return handleRunwareResult({ ...record, active_external_task_id: taskUUID, runware_task_uuid: taskUUID, stage_attempt: attempt }, result);
}

export async function handleRunwareResult(record: MusicGeneration, result: RunwareResult): Promise<any> {
  if (record.actual_provider !== "runware" || record.active_external_task_id !== result.taskUUID) {
    return { kind: "stale" as const };
  }
  if (result.kind === "accepted" || result.kind === "processing" || result.kind === "outcome_unknown") return result;
  if (result.kind === "succeeded") {
    await finalizeRunwareMusic({ record, taskUUID: result.taskUUID, audioURL: result.audioURL,
      audioUUID: result.audioUUID, duration: result.duration, cost: result.cost });
    return result;
  }

  const attempt = record.stage_attempt || 1;
  const isRunwareFallback = record.route_stage === 1 && record.actual_model === RUNWARE_MUSIC_FALLBACK_MODEL;
  if (!result.retryable) {
    if (result.fallbackable) return startKieFallback(record, result, attempt);
    const claimed = await claimMusicProviderAttempt({
      uuid: record.uuid,
      externalTaskId: result.taskUUID,
      fromStatuses: [MusicGenerationStatus.PendingSubmission, MusicGenerationStatus.Processing, MusicGenerationStatus.SubmissionUnknown],
      updates: {
        status: MusicGenerationStatus.PendingSubmission,
        actual_provider: "runware",
        active_external_task_id: `terminal:${result.taskUUID}`,
        provider_error_code: result.code,
        fallback_status: "not_allowed",
        fallback_reason: result.message,
        provider_attempt_history: history(record, { provider: "runware", attempt, task_id: result.taskUUID, state: "terminal_failure", code: result.code }),
      },
    });
    if (!claimed) return { kind: "duplicate" as const };
    await refundMusicGenerationCreditsOnce({
      generationUuid: record.uuid, userUuid: record.user_uuid,
      errorMessage: result.code ? `runware_${result.code}` : "runware_generation_failed",
    });
    return { kind: "terminal_failure" as const };
  }

  if (!isRunwareFallback && attempt < RUNWARE_MAX_ATTEMPTS) {
    const nextTaskUUID = crypto.randomUUID();
    const nextAttempt = attempt + 1;
    const claimed = await claimMusicProviderAttempt({
      uuid: record.uuid, externalTaskId: result.taskUUID,
      fromStatuses: [MusicGenerationStatus.PendingSubmission, MusicGenerationStatus.Processing, MusicGenerationStatus.SubmissionUnknown],
      updates: {
        status: MusicGenerationStatus.PendingSubmission, active_external_task_id: nextTaskUUID,
        runware_task_uuid: nextTaskUUID, stage_attempt: nextAttempt,
        fallback_reason: result.message,
        provider_attempt_history: history(record, { provider: "runware", attempt, task_id: result.taskUUID, state: "retrying", code: result.code }),
      },
    });
    if (!claimed) return { kind: "duplicate" as const };
    const current = await findMusicGenerationByUuid(record.uuid);
    if (!current) throw new Error("music_generation_not_found_after_retry_claim");
    return submitRunwareAttempt(current, nextTaskUUID, nextAttempt, { model: RUNWARE_MUSIC_MODEL });
  }

  if (!isRunwareFallback) return startRunwareModelFallback(record, result, attempt);
  return startKieFallback(record, result, attempt);
}

export async function handleRunwarePollingResult(
  record: MusicGeneration,
  result: RunwareResult,
  now = Date.now(),
): Promise<any> {
  if (
    (result.kind === "accepted" || result.kind === "processing" || result.kind === "outcome_unknown")
    && hasPrimaryRunwarePollTimedOut(record, now)
  ) {
    return startRunwareModelFallback(record, {
      kind: "failed",
      taskUUID: result.taskUUID,
      code: "primary_timeout",
      message: `Runware primary model exceeded ${RUNWARE_PRIMARY_POLL_TIMEOUT_MS}ms`,
      retryable: true,
    }, record.stage_attempt || 1);
  }
  return handleRunwareResult(record, result);
}
