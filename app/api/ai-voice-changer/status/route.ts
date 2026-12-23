import { NextRequest, NextResponse } from "next/server";
import { waitUntilMediaWork } from "@/lib/r2-media-storage";
import { findAiVoiceChangerByUuid, transitionAiVoiceChanger } from "@/models/ai-voice-changer";
import { getUserUuid } from "@/services/user";
import { failAiVoiceChanger, finalizeAiVoiceChanger } from "@/services/ai-voice-changer-finalizer";
import {
  attemptRunwareCommercialFallback,
  isRunwareAudioTaskId,
  pollRunwareAudioTransform,
} from "@/services/runware-audio-transform";

const fallbackPollCache = new Map<string, number>();
const FALLBACK_MIN_INTERVAL_MS = 30_000;

function shouldQueryKie(taskId: string) {
  const now = Date.now();
  const last = fallbackPollCache.get(taskId) || 0;
  if (now - last < FALLBACK_MIN_INTERVAL_MS) return false;
  fallbackPollCache.set(taskId, now);
  return true;
}

async function reconcileWithRunware(record: NonNullable<Awaited<ReturnType<typeof findAiVoiceChangerByUuid>>>) {
  const poll = await pollRunwareAudioTransform(record.task_id, "AI Voice Version", record.updated_at);
  if (poll.status === "completed") {
    await finalizeAiVoiceChanger(record, poll.tracks);
  } else if (poll.status === "failed") {
    await failAiVoiceChanger(record, poll.error);
  }
}

async function reconcileWithKie(record: NonNullable<Awaited<ReturnType<typeof findAiVoiceChangerByUuid>>>) {
  const kieApiKey = process.env.KIE_API_KEY || process.env.SUNO_API_KEY;
  if (!kieApiKey || !record.task_id || isRunwareAudioTaskId(record.task_id)) return;
  const response = await fetch(
    `${(process.env.KIE_API_BASE_URL || "https://kieai.erweima.ai").replace(/\/$/, "")}/api/v1/generate/record-info?taskId=${encodeURIComponent(record.task_id)}`,
    {
      headers: { Authorization: `Bearer ${kieApiKey}`, Accept: "application/json" },
      signal: AbortSignal.timeout(10_000),
    },
  );
  if (!response.ok) return;
  const payload = await response.json();
  if (payload?.code !== 200 || !payload?.data) return;
  const status = String(payload.data.status || "").toUpperCase();
  if (status === "SUCCESS") {
    const tracks = Array.isArray(payload.data.response?.sunoData) ? payload.data.response.sunoData : [];
    await finalizeAiVoiceChanger(record, tracks);
    return;
  }
  if (["CREATE_TASK_FAILED", "GENERATE_AUDIO_FAILED", "CALLBACK_EXCEPTION", "SENSITIVE_WORD_ERROR"].includes(status)) {
    const errMsg = payload.data.errorMessage || status.toLowerCase();
    const genderHint = record.vocal_gender === "m" ? "Male lead vocalist." : record.vocal_gender === "f" ? "Female lead vocalist." : "";
    const fb = await attemptRunwareCommercialFallback({
      currentTaskId: record.task_id,
      sourceAudioUrl: record.source_audio_url,
      prompt: [genderHint, record.prompt].filter(Boolean).join(" ").trim(),
      instrumental: false,
      errorMessage: errMsg,
      statusCode: Number(payload.data.errorCode || 0) || null,
      claimFallback: (expectedTaskId, pendingTaskId) =>
        transitionAiVoiceChanger({ uuid: record.uuid, from: ["processing"], to: "processing", expectedTaskId, taskId: pendingTaskId }),
      commitTaskId: (expectedTaskId, runwareTaskId) =>
        transitionAiVoiceChanger({ uuid: record.uuid, from: ["processing"], to: "processing", expectedTaskId, taskId: runwareTaskId }),
    });
    if (fb === "claimed_and_submitted" || fb === "already_claimed") return;
    await failAiVoiceChanger(record, errMsg);
  }
}

export async function GET(req: NextRequest) {
  try {
    const userUuid = await getUserUuid();
    if (!userUuid) return NextResponse.json({ success: false, error: "sign_in_required" }, { status: 401 });
    const generationId = req.nextUrl.searchParams.get("generation_id") || "";
    if (!generationId) return NextResponse.json({ success: false, error: "missing_generation_id" }, { status: 400 });
    let record = await findAiVoiceChangerByUuid(generationId);
    if (!record || record.user_uuid !== userUuid) {
      return NextResponse.json({ success: false, error: "record_not_found" }, { status: 404 });
    }
    if (record.status === "processing" && record.task_id) {
      if (isRunwareAudioTaskId(record.task_id)) {
        await reconcileWithRunware(record).catch((error) => console.error("AI voice version Runware poll failed:", error));
        record = (await findAiVoiceChangerByUuid(generationId)) || record;
      } else if (shouldQueryKie(record.task_id)) {
        await waitUntilMediaWork(
          reconcileWithKie(record).catch((error) => console.error("AI voice version Kie reconciliation failed:", error)),
        );
        record = (await findAiVoiceChangerByUuid(generationId)) || record;
      }
    }
    return NextResponse.json({
      success: true,
      data: {
        generation_id: record.uuid,
        status: record.status,
        generated_music_url: record.generated_music_url,
        music_tracks: record.music_tracks,
        error_message: record.error_message,
        retryable: record.status === "failed",
        created_at: record.created_at,
        updated_at: record.updated_at,
      },
    });
  } catch (error) {
    console.error("AI voice version status failed:", error);
    return NextResponse.json({ success: false, error: "status_query_failed" }, { status: 500 });
  }
}




