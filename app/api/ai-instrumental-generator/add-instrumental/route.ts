import { NextRequest, NextResponse } from "next/server";

import { getUuid } from "@/lib/hash";
import { createKieCallbackToken } from "@/lib/kie-callback-token";
import { assertSafeRemoteMediaUrl } from "@/lib/safe-remote-media-url";
import { rejectVpnProxyRequest } from "@/lib/vpn-proxy-guard";
import {
  MusicGenerationStatus,
  transitionMusicGenerationStatus,
  updateMusicGeneration,
} from "@/models/music-generation";
import {
  refundMusicGenerationCreditsOnce,
  reserveMusicGenerationCredits,
} from "@/services/music-generation-credits";
import { CreditsAmount, getUserCredits } from "@/services/credit";
import { getUserUuid } from "@/services/user";

const MAX_CONCURRENT_TASKS = 2;
const MAX_AUDIO_SECONDS = 8 * 60;
const MAX_TITLE_LENGTH = 80;
const MIN_STYLE_LENGTH = 3;
const MAX_STYLE_LENGTH = 1000;
const MAX_NEGATIVE_TAGS_LENGTH = 1000;

function callbackUrlFor(req: NextRequest, generationId: string, token: string) {
  const configured = process.env.AI_INSTRUMENTAL_WEBHOOK_URL;
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || req.nextUrl.origin;
  const callback = configured
    ? new URL(configured)
    : new URL("/api/kie-webhook", baseUrl);
  callback.searchParams.set("generation_id", generationId);
  callback.searchParams.set("token", token);
  return callback.toString();
}

async function refund(userUuid: string, generationId: string, reason: string) {
  try {
    const result = await refundMusicGenerationCreditsOnce({
      generationUuid: generationId,
      userUuid,
      errorMessage: reason,
    });
    return result.result === "refunded" || result.result === "duplicate";
  } catch (error) {
    console.error("AI instrumental credit refund failed:", error);
    return false;
  }
}

export async function POST(req: NextRequest) {
  const requestId = `add-instrumental-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  let userUuid = "";
  let generationId = "";

  try {
    userUuid = (await getUserUuid()) || "";
    if (!userUuid) {
      return NextResponse.json(
        { success: false, error: "sign_in_required", creditStatus: "not_charged" },
        { status: 401 },
      );
    }

    const userCredits = await getUserCredits(userUuid);
    const vpnProxyRejection = await rejectVpnProxyRequest(req, {
      isPaidUser: Boolean(userCredits?.is_recharged),
    });
    if (vpnProxyRejection) return vpnProxyRejection;

    const body = await req.json();
    const sourceAudioUrl =
      typeof body.source_audio_url === "string" ? body.source_audio_url.trim() : "";
    const sourceDuration = Number(body.source_audio_duration);
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const tags = typeof body.tags === "string" ? body.tags.trim() : "";
    const negativeTags =
      typeof body.negative_tags === "string" ? body.negative_tags.trim() : "";
    const clientRequestId =
      typeof body.client_request_id === "string"
        ? body.client_request_id.trim()
        : "";

    if (!sourceAudioUrl) {
      return NextResponse.json(
        { success: false, error: "audio_file_required", creditStatus: "not_charged" },
        { status: 400 },
      );
    }
    if (!title || title.length > MAX_TITLE_LENGTH) {
      return NextResponse.json(
        {
          success: false,
          error: title ? "title_too_long" : "title_required",
          maxLength: MAX_TITLE_LENGTH,
          creditStatus: "not_charged",
        },
        { status: 400 },
      );
    }
    if (tags.length < MIN_STYLE_LENGTH || tags.length > MAX_STYLE_LENGTH) {
      return NextResponse.json(
        {
          success: false,
          error: tags.length < MIN_STYLE_LENGTH ? "style_too_short" : "style_too_long",
          minLength: MIN_STYLE_LENGTH,
          maxLength: MAX_STYLE_LENGTH,
          creditStatus: "not_charged",
        },
        { status: 400 },
      );
    }
    if (negativeTags.length > MAX_NEGATIVE_TAGS_LENGTH) {
      return NextResponse.json(
        {
          success: false,
          error: "negative_tags_too_long",
          maxLength: MAX_NEGATIVE_TAGS_LENGTH,
          creditStatus: "not_charged",
        },
        { status: 400 },
      );
    }
    if (
      !Number.isFinite(sourceDuration) ||
      sourceDuration <= 0 ||
      sourceDuration >= MAX_AUDIO_SECONDS
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "invalid_audio_duration",
          maxSeconds: MAX_AUDIO_SECONDS,
          creditStatus: "not_charged",
        },
        { status: 400 },
      );
    }
    if (!/^[A-Za-z0-9_-]{16,128}$/.test(clientRequestId)) {
      return NextResponse.json(
        { success: false, error: "invalid_client_request_id", creditStatus: "not_charged" },
        { status: 400 },
      );
    }
    try {
      assertSafeRemoteMediaUrl(sourceAudioUrl);
    } catch {
      return NextResponse.json(
        { success: false, error: "invalid_audio_url", creditStatus: "not_charged" },
        { status: 400 },
      );
    }

    const kieApiKey = process.env.KIE_API_KEY || process.env.SUNO_API_KEY;
    const callbackSecret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
    if (!kieApiKey || !callbackSecret) {
      return NextResponse.json(
        { success: false, error: "service_not_configured", creditStatus: "not_charged" },
        { status: 503 },
      );
    }

    generationId = getUuid();
    const reservation = await reserveMusicGenerationCredits({
      userUuid,
      clientRequestId,
      generationUuid: generationId,
      requiredCredits: CreditsAmount.MusicGenerateCost,
      maxConcurrent: MAX_CONCURRENT_TASKS,
      prompt: tags,
      tags: "ai_instrumental_generator",
      title,
      model: "V4_5PLUS-add-instrumental",
      instrumental: true,
    });

    if (reservation.result === "insufficient_credits") {
      return NextResponse.json(
        { success: false, error: "insufficient_credits", creditStatus: "not_charged" },
        { status: 402 },
      );
    }
    if (reservation.result === "concurrency_limited") {
      return NextResponse.json(
        { success: false, error: "too_many_active_generations", creditStatus: "not_charged" },
        { status: 429 },
      );
    }
    if (reservation.result === "duplicate") {
      const duplicateSuccess =
        reservation.status !== MusicGenerationStatus.Failed &&
        reservation.status !== MusicGenerationStatus.SubmissionUnknown;
      return NextResponse.json(
        {
          success: duplicateSuccess,
          generation_id: reservation.generation_id,
          status: reservation.status,
          error: duplicateSuccess ? undefined : "generation_failed",
          duplicate: true,
          status_endpoint: "/api/music-task-status",
        },
        {
          status:
            reservation.status === MusicGenerationStatus.SubmissionUnknown ? 503 : 200,
        },
      );
    }

    await updateMusicGeneration(generationId, {
      original_music_url: sourceAudioUrl,
      tags: JSON.stringify({
        generation_type: "ai_instrumental_generator",
        source_duration: sourceDuration,
        requested_tags: tags,
        negative_tags: negativeTags,
      }),
      requested_provider: "kie",
      requested_model: "V4_5PLUS",
      requested_api_family: "kie-add-instrumental",
      actual_provider: "kie",
      actual_model: "V4_5PLUS",
      actual_api_family: "kie-add-instrumental",
      route_stage: 0,
      stage_attempt: 1,
      fallback_status: "not_used",
    });

    const token = await createKieCallbackToken({
      generationId,
      secret: callbackSecret,
    });
    const apiUrl = `${(process.env.KIE_API_BASE_URL || "https://kieai.erweima.ai").replace(/\/$/, "")}/api/v1/generate/add-instrumental`;
    let response: Response;
    try {
      response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${kieApiKey}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          uploadUrl: sourceAudioUrl,
          title,
          tags,
          negativeTags: negativeTags || "none",
          callBackUrl: callbackUrlFor(req, generationId, token),
          model: "V4_5PLUS",
        }),
        signal: AbortSignal.timeout(30_000),
      });
    } catch (error) {
      console.error(`[${requestId}] Kie add-instrumental request failed:`, error);
      await transitionMusicGenerationStatus({
        uuid: generationId,
        from: [MusicGenerationStatus.PendingSubmission],
        to: MusicGenerationStatus.SubmissionUnknown,
        updates: { error_message: "submission_unknown" },
      });
      return NextResponse.json(
        {
          success: false,
          error: "submission_unknown",
          creditStatus: "reservation_held",
          generation_id: generationId,
        },
        { status: 503 },
      );
    }

    const responseText = await response.text();
    let payload: any = null;
    try {
      payload = JSON.parse(responseText);
    } catch {}

    if (response.status >= 500 || (response.ok && (payload?.code === 200 || payload?.code == null) && !payload?.data?.taskId)) {
      await transitionMusicGenerationStatus({
        uuid: generationId,
        from: [MusicGenerationStatus.PendingSubmission],
        to: MusicGenerationStatus.SubmissionUnknown,
        updates: { error_message: "submission_unknown" },
      });
      return NextResponse.json(
        {
          success: false,
          error: "submission_unknown",
          creditStatus: "reservation_held",
          generation_id: generationId,
        },
        { status: 503 },
      );
    }

    if (!response.ok || payload?.code !== 200) {
      const providerCode = Number(payload?.code || response.status);
      const providerMessage = String(payload?.msg || "provider_input_rejected");
      const reason =
        providerCode === 413
          ? "audio_matched_existing_work"
          : providerCode === 408 || response.status === 429
            ? "provider_rate_limited"
            : providerMessage;
      const refunded = await refund(userUuid, generationId, reason);
      return NextResponse.json(
        {
          success: false,
          error: reason,
          creditStatus: refunded ? "refunded" : "reservation_held",
        },
        {
          status:
            providerCode === 408 || response.status === 429 ? 503 : 502,
        },
      );
    }

    const submitted = await transitionMusicGenerationStatus({
      uuid: generationId,
      from: [MusicGenerationStatus.PendingSubmission],
      to: MusicGenerationStatus.Processing,
      updates: { suno_task_id: String(payload.data.taskId) },
    });
    if (!submitted) throw new Error("generation_submission_state_conflict");

    return NextResponse.json({
      success: true,
      generation_id: generationId,
      status: "processing",
      status_endpoint: "/api/music-task-status",
    });
  } catch (error) {
    console.error(`[${requestId}] AI instrumental generation failed:`, error);
    if (userUuid && generationId) {
      await refund(
        userUuid,
        generationId,
        error instanceof Error ? error.message : "generation_failed",
      );
    }
    return NextResponse.json(
      {
        success: false,
        error: "generation_failed",
        creditStatus: generationId ? "refunded" : "not_charged",
      },
      { status: 500 },
    );
  }
}
