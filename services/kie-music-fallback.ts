import { createKieCallbackToken } from "@/lib/kie-callback-token";
import { MusicGenerationStatus, transitionMusicGenerationStatus, updateMusicGeneration } from "@/models/music-generation";
import type { MusicGeneration } from "@/types/music-generation";

function kieModel(mv?: string) {
  return ({
    "chirp-v3-5": "V3_5", "chirp-v4": "V4", "chirp-auk": "V4_5",
    "chirp-bluejay": "V4_5PLUS", "chirp-crow": "V5",
  } as Record<string, string>)[mv || "chirp-v4"] || "V4";
}

export async function submitKieMusicFallback(record: MusicGeneration) {
  const key = process.env.KIE_API_KEY || process.env.SUNO_API_KEY;
  const webhook = process.env.SUNO_WEBHOOK_URL || process.env.KIE_WEBHOOK_URL || process.env.WEBHOOK_URL;
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  if (!key || !webhook || !secret) throw new Error("kie_fallback_not_configured");
  const input = record.provider_request_payload || {};
  const callback = new URL(webhook);
  callback.searchParams.set("generation_id", record.uuid);
  callback.searchParams.set("token", await createKieCallbackToken({ generationId: record.uuid, secret }));
  const customMode = input.is_lyrics_mode === true || Boolean(input.tags || input.title);
  const body: Record<string, unknown> = {
    customMode,
    instrumental: input.make_instrumental === true,
    model: kieModel(input.mv),
    callBackUrl: callback.toString(),
  };
  if (input.prompt) body.prompt = input.prompt;
  if (customMode) {
    body.style = input.music_style || input.tags || "pop";
    body.title = input.title || "My Song";
  }
  if (input.vocal_gender && input.vocal_gender !== "random") body.vocalGender = input.vocal_gender;
  if (input.exclude_tags) body.negativeTags = input.exclude_tags;
  if (input.style_weight != null) body.styleWeight = input.style_weight;
  if (input.creativity != null) body.weirdnessConstraint = input.creativity;
  if (input.audio_consistency != null) body.audioWeight = input.audio_consistency;

  let response: Response;
  try {
    response = await fetch(`${(process.env.KIE_API_BASE_URL || "https://kieai.erweima.ai").replace(/\/$/, "")}/api/v1/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify(body),
    });
  } catch {
    await transitionMusicGenerationStatus({
      uuid: record.uuid, from: [MusicGenerationStatus.PendingSubmission], to: MusicGenerationStatus.SubmissionUnknown,
      updates: { error_message: "kie_fallback_submission_unknown" },
    });
    return { kind: "outcome_unknown" as const };
  }
  const payload = await response.json().catch(() => undefined);
  if (response.status >= 500 || (response.ok && !payload?.data?.taskId)) {
    await transitionMusicGenerationStatus({
      uuid: record.uuid, from: [MusicGenerationStatus.PendingSubmission], to: MusicGenerationStatus.SubmissionUnknown,
      updates: { error_message: "kie_fallback_submission_unknown" },
    });
    return { kind: "outcome_unknown" as const };
  }
  if (!response.ok || payload?.code !== 200 || !payload?.data?.taskId) {
    return { kind: "rejected" as const, message: payload?.msg || `KIE HTTP ${response.status}` };
  }
  const taskId = String(payload.data.taskId);
  const accepted = await transitionMusicGenerationStatus({
    uuid: record.uuid, from: [MusicGenerationStatus.PendingSubmission], to: MusicGenerationStatus.Processing,
    updates: {
      suno_task_id: taskId, active_external_task_id: taskId, actual_provider: "kie",
      actual_model: kieModel(input.mv), actual_api_family: "kie-suno", fallback_status: "active",
      error_message: "",
    },
  });
  if (!accepted) throw new Error("kie_fallback_state_conflict");
  await updateMusicGeneration(record.uuid, { fallback_status: "active" });
  return { kind: "accepted" as const, taskId };
}
