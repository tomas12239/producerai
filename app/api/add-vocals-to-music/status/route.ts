import { NextRequest, NextResponse } from "next/server";
import { waitUntilMediaWork } from "@/lib/r2-media-storage";
import { findAddVocalsByUuid, transitionAddVocals } from "@/models/add-vocals-to-music";
import { getUserUuid } from "@/services/user";
import { failAddVocals, finalizeAddVocals } from "@/services/add-vocals-finalizer";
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

async function reconcileWithRunware(record: NonNullable<Awaited<ReturnType<typeof findAddVocalsByUuid>>>) {
  const poll = await pollRunwareAudioTransform(record.task_id, record.song_title || "Add Vocals to Music", record.updated_at);
  if (poll.status === "completed") {
    await finalizeAddVocals(record, poll.tracks);
  } else if (poll.status === "failed") {
    await failAddVocals(record, poll.error);
  }
}

async function reconcileWithKie(record: NonNullable<Awaited<ReturnType<typeof findAddVocalsByUuid>>>) {
  const kieApiKey = process.env.KIE_API_KEY || process.env.SUNO_API_KEY;
  if (!kieApiKey || !record.task_id || isRunwareAudioTaskId(record.task_id)) return;
  const response = await fetch(`${(process.env.KIE_API_BASE_URL || "https://kieai.erweima.ai").replace(/\/$/, "")}/api/v1/generate/record-info?taskId=${encodeURIComponent(record.task_id)}`, {
    headers: { Authorization: `Bearer ${kieApiKey}`, Accept: "application/json" },
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) return;
  const payload = await response.json();
  if (payload?.code !== 200 || !payload?.data) return;
  const status = String(payload.data.status || "").toUpperCase();
  if (status === "SUCCESS") {
    const tracks = Array.isArray(payload.data.response?.sunoData) ? payload.data.response.sunoData : [];
    await finalizeAddVocals(record, tracks);
  } else if (["CREATE_TASK_FAILED", "GENERATE_AUDIO_FAILED", "CALLBACK_EXCEPTION", "SENSITIVE_WORD_ERROR"].includes(status)) {
    const errMsg = payload.data.errorMessage || status.toLowerCase();
    const fb = await attemptRunwareCommercialFallback({
      currentTaskId: record.task_id,
      sourceAudioUrl: record.source_audio_url,
      prompt: `${record.singing_style || "Pop"}. Add expressive studio lead vocals over the uploaded instrumental.`,
      lyrics: record.prompt,
      instrumental: false,
      errorMessage: errMsg,
      statusCode: Number(payload.data.errorCode || 0) || null,
      claimFallback: (expectedTaskId, pendingTaskId) =>
        transitionAddVocals({ uuid: record.uuid, from: ["processing"], to: "processing", expectedTaskId, taskId: pendingTaskId }),
      commitTaskId: (expectedTaskId, runwareTaskId) =>
        transitionAddVocals({ uuid: record.uuid, from: ["processing"], to: "processing", expectedTaskId, taskId: runwareTaskId }),
    });
    if (fb === "claimed_and_submitted" || fb === "already_claimed") return;
    await failAddVocals(record, errMsg);
  }
}

export async function GET(req: NextRequest) {
  try {
    const userUuid = await getUserUuid();
    if (!userUuid) return NextResponse.json({ success: false, error: "sign_in_required" }, { status: 401 });
    const generationId = req.nextUrl.searchParams.get("generation_id") || "";
    if (!generationId) return NextResponse.json({ success: false, error: "missing_generation_id" }, { status: 400 });
    let record = await findAddVocalsByUuid(generationId);
    if (!record || record.user_uuid !== userUuid) return NextResponse.json({ success: false, error: "record_not_found" }, { status: 404 });
    if (record.status === "processing" && record.task_id) {
      if (isRunwareAudioTaskId(record.task_id)) {
        await reconcileWithRunware(record).catch((error) => console.error("Add Vocals Runware poll failed:", error));
        record = (await findAddVocalsByUuid(generationId)) || record;
      } else if (shouldQueryKie(record.task_id)) {
        await waitUntilMediaWork(reconcileWithKie(record).catch((error) => console.error("Add Vocals Kie reconciliation failed:", error)));
        record = (await findAddVocalsByUuid(generationId)) || record;
      }
    }
    return NextResponse.json({ success: true, data: { generation_id: record.uuid, status: record.status, generated_music_url: record.generated_music_url, music_tracks: record.music_tracks, error_message: record.error_message, retryable: record.status === "failed", created_at: record.created_at, updated_at: record.updated_at } });
  } catch (error) {
    console.error("Add Vocals status failed:", error);
    return NextResponse.json({ success: false, error: "status_query_failed" }, { status: 500 });
  }
}
