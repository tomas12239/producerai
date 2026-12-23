import { NextRequest, NextResponse } from "next/server";
import { verifyKieCallbackToken } from "@/lib/kie-callback-token";
import { waitUntilMediaWork } from "@/lib/r2-media-storage";
import {
  findAiVoiceChangerByTaskId,
  findAiVoiceChangerByUuid,
  transitionAiVoiceChanger,
} from "@/models/ai-voice-changer";
import { failAiVoiceChanger, finalizeAiVoiceChanger } from "@/services/ai-voice-changer-finalizer";
import { attemptRunwareCommercialFallback } from "@/services/runware-audio-transform";

export async function POST(req: NextRequest) {
  const requestId = `ai-voice-changer-webhook-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  try {
    const callbackGenerationId = req.nextUrl.searchParams.get("generation_id");
    const verification = await verifyKieCallbackToken({
      generationId: callbackGenerationId,
      token: req.nextUrl.searchParams.get("token"),
      secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET,
    });
    if (!verification.valid) {
      return NextResponse.json(
        { success: false, error: verification.reason },
        { status: verification.reason === "missing_secret" ? 503 : 401 },
      );
    }
    const body = await req.json();
    const callbackCode = Number(body?.code);
    const callbackMessage = typeof body?.msg === "string" ? body.msg : "";
    const callbackData = body?.data || {};
    const taskId = typeof callbackData.task_id === "string" ? callbackData.task_id : "";
    const callbackType = typeof callbackData.callbackType === "string" ? callbackData.callbackType : "";
    const tracks = Array.isArray(callbackData.data) ? callbackData.data : [];
    if (!taskId) return NextResponse.json({ success: false, error: "missing_task_id" }, { status: 400 });

    let record = await findAiVoiceChangerByTaskId(taskId);
    if (!record && callbackGenerationId) {
      const pending = await findAiVoiceChangerByUuid(callbackGenerationId);
      if (pending && !pending.task_id) {
        const bound = await transitionAiVoiceChanger({
          uuid: pending.uuid,
          from: ["pending_submission", "submission_unknown"],
          to: "processing",
          taskId,
        });
        if (bound) record = await findAiVoiceChangerByUuid(pending.uuid);
      }
    }
    if (!record) return NextResponse.json({ success: false, error: "record_not_found" }, { status: 404 });
    if (record.uuid !== callbackGenerationId) {
      return NextResponse.json({ success: false, error: "callback_task_mismatch" }, { status: 401 });
    }

    if (callbackType === "complete" && callbackCode === 200) {
      await waitUntilMediaWork(
        finalizeAiVoiceChanger(record, tracks).catch((error) => {
          console.error(`[${requestId}] AI voice version finalization failed:`, error);
        }),
      );
      return NextResponse.json({ success: true, accepted: true });
    }
    if (callbackType === "text" || callbackType === "first") {
      return NextResponse.json({ success: true });
    }
    if (callbackType === "error" || callbackCode !== 200) {
      const genderHint = record.vocal_gender === "m" ? "Male lead vocalist." : record.vocal_gender === "f" ? "Female lead vocalist." : "";
      const fb = await attemptRunwareCommercialFallback({
        currentTaskId: record.task_id,
        sourceAudioUrl: record.source_audio_url,
        prompt: [genderHint, record.prompt].filter(Boolean).join(" ").trim(),
        instrumental: false,
        errorMessage: callbackMessage,
        statusCode: callbackCode,
        claimFallback: (expectedTaskId, pendingTaskId) =>
          transitionAiVoiceChanger({ uuid: record.uuid, from: ["processing"], to: "processing", expectedTaskId, taskId: pendingTaskId }),
        commitTaskId: (expectedTaskId, runwareTaskId) =>
          transitionAiVoiceChanger({ uuid: record.uuid, from: ["processing"], to: "processing", expectedTaskId, taskId: runwareTaskId }),
      });
      if (fb === "claimed_and_submitted" || fb === "already_claimed") {
        return NextResponse.json({ success: true, fallback: "runware" });
      }
      const refund = await failAiVoiceChanger(record, callbackMessage || "generation_failed");
      return NextResponse.json({ success: true, refund: refund.result });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(`[${requestId}] AI voice version webhook failed:`, error);
    return NextResponse.json({ success: false, error: "webhook_processing_failed" }, { status: 500 });
  }
}




