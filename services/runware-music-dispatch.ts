import { NextRequest, NextResponse } from "next/server";
import { getUserUuid } from "@/services/user";
import { CreditsAmount, getUserCredits } from "@/services/credit";
import { getUuid } from "@/lib/hash";
import { findUserByUuid } from "@/models/user";
import { delay, getMusicGenerationStartDelayMsByCountry } from "@/lib/country-strategy";
import { rejectVpnProxyRequest } from "@/lib/vpn-proxy-guard";
import { findMusicGenerationByUuid, MusicGenerationStatus, updateMusicGeneration } from "@/models/music-generation";
import { reserveMusicGenerationCredits } from "@/services/music-generation-credits";
import { RUNWARE_MUSIC_MODEL } from "@/services/runware-music-provider";
import { submitRunwareAttempt } from "@/services/runware-music-routing";
import type { UserCredits } from "@/types/user";

const MAX_CONCURRENT_MUSIC_GENERATIONS = 2;
const MAX_PROMPT_LENGTH = 5000;

export function isRunwareMusicConfigured(): boolean {
  return Boolean(
    process.env.RUNWARE_API_KEY
    && process.env.RUNWARE_MUSIC_WEBHOOK_URL
    && process.env.RUNWARE_WEBHOOK_SECRET,
  );
}

export function shouldUseRunwareMusic(isPaidUser: boolean): boolean {
  if (!isPaidUser) return true;
  return process.env.MUSIC_PAID_USE_KIE !== "true";
}

export interface RunwareMusicDispatchOptions {
  preloadedUserUuid?: string;
  preloadedCredits?: UserCredits;
  preloadedBody?: Record<string, any>;
  allowGeneratedClientRequestId?: boolean;
}

export async function handleRunwareMusicSubmission(
  req: NextRequest,
  options: RunwareMusicDispatchOptions = {},
): Promise<NextResponse> {
  try {
    const userUuid = options.preloadedUserUuid ?? (await getUserUuid());
    if (!userUuid) {
      return NextResponse.json(
        { success: false, error: "sign_in_required", creditStatus: "not_charged" },
        { status: 401 },
      );
    }

    const credits = options.preloadedCredits ?? (await getUserCredits(userUuid));
    const isPaidUser = Boolean(credits?.is_recharged);
    if (isPaidUser && !shouldUseRunwareMusic(true)) {
      return NextResponse.json(
        { success: false, error: "paid_users_use_kie", creditStatus: "not_charged" },
        { status: 403 },
      );
    }

    const vpnRejection = await rejectVpnProxyRequest(req, { isPaidUser });
    if (vpnRejection) return vpnRejection;

    const raw = options.preloadedBody ?? (await req.json());
    const prompt = typeof raw?.prompt === "string" ? raw.prompt.trim() : "";
    const tags = typeof raw?.tags === "string" ? raw.tags.trim() : "";
    const title = typeof raw?.title === "string" ? raw.title.trim() : "";
    const musicStyle = typeof raw?.music_style === "string" ? raw.music_style.trim() : "";
    let clientRequestId = typeof raw?.client_request_id === "string" ? raw.client_request_id.trim() : "";
    if (!clientRequestId && options.allowGeneratedClientRequestId) {
      clientRequestId = `auto_${getUuid().replace(/[^A-Za-z0-9_-]/g, "")}`;
    }
    const instrumental = raw?.make_instrumental === true || raw?.instrumental === true;
    const requestedModel = typeof raw?.mv === "string" && raw.mv.trim()
      ? raw.mv.trim()
      : typeof raw?.model === "string" && raw.model.trim()
        ? raw.model.trim()
        : "chirp-v4";

    if (!/^[A-Za-z0-9_-]{16,128}$/.test(clientRequestId)) {
      return NextResponse.json(
        { success: false, error: "invalid_client_request_id", creditStatus: "not_charged" },
        { status: 400 },
      );
    }
    if (!prompt && !instrumental) {
      return NextResponse.json(
        { success: false, error: "prompt_required", creditStatus: "not_charged" },
        { status: 400 },
      );
    }
    if (prompt.length > MAX_PROMPT_LENGTH || `${musicStyle || tags}`.length > 1000 || title.length > 80) {
      return NextResponse.json(
        { success: false, error: "input_too_long", creditStatus: "not_charged" },
        { status: 400 },
      );
    }
    if (!isRunwareMusicConfigured()) {
      return NextResponse.json(
        { success: false, error: "runware_not_configured", creditStatus: "not_charged" },
        { status: 503 },
      );
    }

    const user = await findUserByUuid(userUuid);
    const startDelayMs = getMusicGenerationStartDelayMsByCountry(user?.country_code);
    if (startDelayMs > 0) await delay(startDelayMs);

    const generationId = getUuid();
    const reservation = await reserveMusicGenerationCredits({
      userUuid,
      clientRequestId,
      generationUuid: generationId,
      requiredCredits: CreditsAmount.MusicGenerateCost,
      maxConcurrent: MAX_CONCURRENT_MUSIC_GENERATIONS,
      prompt,
      tags,
      title,
      model: requestedModel,
      instrumental,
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
      return NextResponse.json(
        {
          success: reservation.status !== MusicGenerationStatus.Failed,
          generation_id: reservation.generation_id,
          status: reservation.status,
          duplicate: true,
          status_endpoint: "/api/music-task-status-runware",
          data: {
            generation_id: reservation.generation_id,
            status: reservation.status,
            status_endpoint: "/api/music-task-status-runware",
          },
          ...(reservation.status === MusicGenerationStatus.Failed
            ? { error: "generation_failed", creditStatus: "refunded" }
            : {}),
        },
        { status: reservation.status === MusicGenerationStatus.Failed ? 409 : 200 },
      );
    }

    const taskUUID = crypto.randomUUID();
    const providerPayload = {
      prompt,
      tags,
      title,
      music_style: musicStyle,
      mv: requestedModel,
      make_instrumental: instrumental,
      is_lyrics_mode: raw?.is_lyrics_mode === true,
      vocal_gender: raw?.vocal_gender,
      exclude_tags: raw?.exclude_tags,
      style_weight: raw?.style_weight,
      creativity: raw?.creativity,
      audio_consistency: raw?.audio_consistency,
    };
    await updateMusicGeneration(generationId, {
      requested_provider: "runware",
      requested_model: RUNWARE_MUSIC_MODEL,
      requested_api_family: "runware-audio",
      actual_provider: "runware",
      actual_model: RUNWARE_MUSIC_MODEL,
      actual_api_family: "runware-audio",
      active_external_task_id: taskUUID,
      runware_task_uuid: taskUUID,
      route_stage: 0,
      stage_attempt: 1,
      fallback_status: "not_used",
      provider_request_payload: providerPayload,
      provider_attempt_history: [
        { at: new Date().toISOString(), provider: "runware", attempt: 1, task_id: taskUUID, state: "submitting" },
      ],
    });
    const record = await findMusicGenerationByUuid(generationId);
    if (!record) throw new Error("reserved_music_generation_not_found");
    const result = await submitRunwareAttempt(record, taskUUID, 1);
    if (result.kind === "terminal_failure") {
      return NextResponse.json(
        { success: false, error: "runware_generation_failed", creditStatus: "refunded" },
        { status: 422 },
      );
    }
    if (result.kind === "rejected") {
      return NextResponse.json(
        { success: false, error: "generation_failed", creditStatus: "refunded" },
        { status: 503 },
      );
    }
    if (result.kind === "outcome_unknown") {
      return NextResponse.json({
        success: true,
        generation_id: generationId,
        status: "submission_unknown",
        status_endpoint: "/api/music-task-status-runware",
        data: {
          generation_id: generationId,
          status: "submission_unknown",
          status_endpoint: "/api/music-task-status-runware",
        },
      });
    }
    return NextResponse.json({
      success: true,
      generation_id: generationId,
      status_endpoint: "/api/music-task-status-runware",
      data: {
        generation_id: generationId,
        status_endpoint: "/api/music-task-status-runware",
      },
    });
  } catch (error) {
    console.error("Runware music submission failed", error);
    return NextResponse.json(
      {
        success: false,
        error: "generation_failed",
        details: error instanceof Error ? error.message : "unknown_error",
      },
      { status: 500 },
    );
  }
}
