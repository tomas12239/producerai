import { NextRequest, NextResponse } from "next/server";
import { getUuid } from "@/lib/hash";
import { assertSafeRemoteMediaUrl } from "@/lib/safe-remote-media-url";
import { createKieCallbackToken } from "@/lib/kie-callback-token";
import { rejectVpnProxyRequest } from "@/lib/vpn-proxy-guard";
import { getUserUuid } from "@/services/user";
import { CreditsAmount, getUserCredits } from "@/services/credit";
import {
  refundMusicGenerationCreditsOnce,
  reserveMusicGenerationCredits,
} from "@/services/music-generation-credits";
import { attachAiVoiceChangerInput, transitionAiVoiceChanger } from "@/models/ai-voice-changer";
import {
  isCopyrightCatalogRejection,
  isRunwareAudioTransformConfigured,
  submitRunwareAudioTransform,
} from "@/services/runware-audio-transform";
import { validateRunwareAudioInput } from "@/lib/runware-audio-helpers";

const MAX_CONCURRENT_VOICE_CHANGES = 2;
const MAX_AUDIO_SECONDS = 8 * 60;
const MIN_PROMPT_LENGTH = 5;
const MAX_PROMPT_LENGTH = 500;
const MAX_MUSIC_STYLES = 3;
const ALLOWED_MODELS = new Set(["V4", "V4_5", "V4_5PLUS", "V4_5ALL", "V5", "V5_5", "V6", "V6_MINI", "V6_WILD"]);
const ALLOWED_MUSIC_STYLES = new Set([
  "Country", "Folk", "Rock", "Blues", "Classical", "Disco",
  "Funk", "Pop", "Jazz", "Electronic", "Hip Hop", "R&B",
]);

function callbackUrlFor(req: NextRequest, generationId: string, token: string) {
  const configured = process.env.AI_VOICE_CHANGER_WEBHOOK_URL;
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || req.nextUrl.origin;
  const callback = configured ? new URL(configured) : new URL("/api/ai-voice-changer/webhook", baseUrl);
  callback.searchParams.set("generation_id", generationId);
  callback.searchParams.set("token", token);
  return callback.toString();
}

function buildVoiceChangerPrompt(userPrompt: string, styles: string[]) {
  const styleText = styles.length ? `Style direction: ${styles.join(", ")}.` : "";
  return [styleText, userPrompt].filter(Boolean).join(" ").trim();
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
    console.error("AI voice version refund failed:", error);
    return false;
  }
}

export async function POST(req: NextRequest) {
  const requestId = `ai-voice-changer-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  let userUuid = "";
  let generationId = "";
  try {
    userUuid = (await getUserUuid()) || "";
    if (!userUuid) {
      return NextResponse.json({ success: false, error: "sign_in_required", creditStatus: "not_charged" }, { status: 401 });
    }
    const userCredits = await getUserCredits(userUuid);
    const isPaidUser = Boolean(userCredits?.is_recharged);
    const vpnProxyRejection = await rejectVpnProxyRequest(req, { isPaidUser });
    if (vpnProxyRejection) return vpnProxyRejection;

    const body = await req.json();
    const sourceAudioUrl = typeof body.source_audio_url === "string" ? body.source_audio_url.trim() : "";
    const sourceDuration = Number(body.source_audio_duration);
    const userPrompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    const musicStyles = Array.isArray(body.music_styles)
      ? [...new Set<string>(body.music_styles.map((value: unknown) => String(value).trim()).filter(Boolean))]
      : [];
    const clientRequestId = typeof body.client_request_id === "string" ? body.client_request_id.trim() : "";
    const vocalGender = ["random", "m", "f"].includes(body.vocal_gender) ? body.vocal_gender : "random";

    if (!sourceAudioUrl) {
      return NextResponse.json({ success: false, error: "audio_file_required", creditStatus: "not_charged" }, { status: 400 });
    }
    if (!userPrompt && musicStyles.length === 0) {
      return NextResponse.json({ success: false, error: "voice_direction_required", creditStatus: "not_charged" }, { status: 400 });
    }
    if (userPrompt.length > 0 && userPrompt.length < MIN_PROMPT_LENGTH) {
      return NextResponse.json({ success: false, error: "prompt_too_short", minLength: MIN_PROMPT_LENGTH, creditStatus: "not_charged" }, { status: 400 });
    }
    if (musicStyles.length > MAX_MUSIC_STYLES) {
      return NextResponse.json({ success: false, error: "too_many_music_styles", maxStyles: MAX_MUSIC_STYLES, creditStatus: "not_charged" }, { status: 400 });
    }
    if (musicStyles.some((style) => !ALLOWED_MUSIC_STYLES.has(style))) {
      return NextResponse.json({ success: false, error: "invalid_music_style", creditStatus: "not_charged" }, { status: 400 });
    }
    const prompt = buildVoiceChangerPrompt(userPrompt, musicStyles);
    if (prompt.length > MAX_PROMPT_LENGTH) {
      return NextResponse.json({ success: false, error: "prompt_too_long", maxLength: MAX_PROMPT_LENGTH, creditStatus: "not_charged" }, { status: 400 });
    }
    try {
      assertSafeRemoteMediaUrl(sourceAudioUrl);
    } catch {
      return NextResponse.json({ success: false, error: "invalid_audio_url", creditStatus: "not_charged" }, { status: 400 });
    }
    if (!Number.isFinite(sourceDuration) || sourceDuration <= 0 || sourceDuration >= MAX_AUDIO_SECONDS) {
      return NextResponse.json({ success: false, error: "invalid_audio_duration", maxSeconds: MAX_AUDIO_SECONDS, creditStatus: "not_charged" }, { status: 400 });
    }
    if (!/^[A-Za-z0-9_-]{16,128}$/.test(clientRequestId)) {
      return NextResponse.json({ success: false, error: "invalid_client_request_id", creditStatus: "not_charged" }, { status: 400 });
    }

    const kieApiKey = process.env.KIE_API_KEY || process.env.SUNO_API_KEY;
    const callbackSecret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
    if (isPaidUser && (!kieApiKey || !callbackSecret)) {
      return NextResponse.json({ success: false, error: "service_not_configured", creditStatus: "not_charged" }, { status: 503 });
    }
    if (!isPaidUser && !isRunwareAudioTransformConfigured()) {
      return NextResponse.json({ success: false, error: "service_not_configured", creditStatus: "not_charged" }, { status: 503 });
    }
    if (!isPaidUser) {
      const rwCheck = validateRunwareAudioInput({ sourceAudioUrl, sourceDuration });
      if (!rwCheck.ok) {
        return NextResponse.json(
          {
            success: false,
            error: rwCheck.error === "runware_unsupported_audio_format" ? "invalid_audio_format" : "invalid_audio_duration",
            detail: rwCheck.error,
            maxSeconds: 300,
            creditStatus: "not_charged",
          },
          { status: 400 },
        );
      }
    }

    generationId = getUuid();
    const reservation = await reserveMusicGenerationCredits({
      userUuid,
      clientRequestId,
      generationUuid: generationId,
      requiredCredits: CreditsAmount.MusicGenerateCost,
      maxConcurrent: MAX_CONCURRENT_VOICE_CHANGES,
      prompt,
      tags: "ai_voice_changer",
      title: "AI Voice Changer",
      model: "upload-cover",
      instrumental: false,
    });
    if (reservation.result === "insufficient_credits") {
      return NextResponse.json({ success: false, error: "insufficient_credits", creditStatus: "not_charged" }, { status: 402 });
    }
    if (reservation.result === "concurrency_limited") {
      return NextResponse.json({ success: false, error: "too_many_active_generations", creditStatus: "not_charged" }, { status: 429 });
    }
    if (reservation.result === "duplicate") {
      return NextResponse.json({
        success: reservation.status !== "failed" && reservation.status !== "submission_unknown",
        generation_id: reservation.generation_id,
        status: reservation.status,
        error: reservation.status === "failed" ? "generation_failed" : undefined,
        duplicate: true,
        status_endpoint: "/api/ai-voice-changer/status",
      }, { status: reservation.status === "submission_unknown" ? 503 : 200 });
    }

    try {
      await attachAiVoiceChangerInput({
        uuid: generationId,
        sourceAudioUrl,
        sourceDuration,
        musicStyles,
        vocalGender,
      });
    } catch (error) {
      console.error(`[${requestId}] failed to save AI voice version input:`, error);
      const refunded = await refund(userUuid, generationId, "database_update_failed");
      return NextResponse.json({ success: false, error: "database_update_failed", creditStatus: refunded ? "refunded" : "reservation_held" }, { status: 500 });
    }

    const genderHint = vocalGender === "m" ? "Male lead vocalist." : vocalGender === "f" ? "Female lead vocalist." : "";
    const runwarePrompt = [genderHint, prompt].filter(Boolean).join(" ").trim();
    if (!isPaidUser) {
      const rw = await submitRunwareAudioTransform({ sourceAudioUrl, sourceDuration, prompt: runwarePrompt, instrumental: false });
      if (!rw.ok) {
        const refunded = await refund(userUuid, generationId, rw.error);
        return NextResponse.json({ success: false, error: rw.retryable ? "provider_rate_limited" : "generation_failed", creditStatus: refunded ? "refunded" : "reservation_held" }, { status: rw.retryable ? 503 : 502 });
      }
      const submitted = await transitionAiVoiceChanger({ uuid: generationId, from: ["pending_submission"], to: "processing", taskId: rw.taskId });
      if (!submitted) throw new Error("generation_submission_state_conflict");
      return NextResponse.json({ success: true, generation_id: generationId, status: "processing", status_endpoint: "/api/ai-voice-changer/status" });
    }

    const configuredModel = process.env.AI_VOICE_CHANGER_MODEL || "V5";
    const model = ALLOWED_MODELS.has(configuredModel) ? configuredModel : "V5";
    const useCustomGenderMode = vocalGender === "m" || vocalGender === "f";
    const callbackToken = await createKieCallbackToken({ generationId, secret: callbackSecret! });
    const response = await fetch(`${(process.env.KIE_API_BASE_URL || "https://kieai.erweima.ai").replace(/\/$/, "")}/api/v1/generate/upload-cover`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${kieApiKey}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(
        useCustomGenderMode
          ? {
              uploadUrl: sourceAudioUrl,
              model,
              customMode: true,
              instrumental: false,
              style: prompt.slice(0, 1000),
              title: "AI Voice Version",
              prompt: "",
              vocalGender,
              callBackUrl: callbackUrlFor(req, generationId, callbackToken),
            }
          : {
              uploadUrl: sourceAudioUrl,
              model,
              prompt,
              customMode: false,
              instrumental: false,
              callBackUrl: callbackUrlFor(req, generationId, callbackToken),
            },
      ),
      signal: AbortSignal.timeout(30_000),
    }).catch(async (error) => {
      console.error(`[${requestId}] Kie upload-cover request failed:`, error);
      await transitionAiVoiceChanger({
        uuid: generationId,
        from: ["pending_submission"],
        to: "submission_unknown",
        errorMessage: "submission_unknown",
      });
      return null;
    });
    if (!response) {
      return NextResponse.json({ success: false, error: "submission_unknown", creditStatus: "reservation_held", generation_id: generationId }, { status: 503 });
    }
    const responseText = await response.text();
    let payload: any = null;
    try { payload = JSON.parse(responseText); } catch {}
    if (response.status >= 500 || (response.ok && (payload?.code === 200 || payload?.code == null) && !payload?.data?.taskId)) {
      await transitionAiVoiceChanger({
        uuid: generationId,
        from: ["pending_submission"],
        to: "submission_unknown",
        errorMessage: "submission_unknown",
      });
      return NextResponse.json({ success: false, error: "submission_unknown", creditStatus: "reservation_held", generation_id: generationId }, { status: 503 });
    }
    if (!response.ok || payload?.code !== 200) {
      if (isRunwareAudioTransformConfigured() && isCopyrightCatalogRejection(payload?.msg, Number(payload?.code || response.status))) {
        const rw = await submitRunwareAudioTransform({ sourceAudioUrl, prompt: runwarePrompt, instrumental: false });
        if (rw.ok) {
          const submitted = await transitionAiVoiceChanger({ uuid: generationId, from: ["pending_submission"], to: "processing", taskId: rw.taskId });
          if (submitted) {
            return NextResponse.json({ success: true, generation_id: generationId, status: "processing", status_endpoint: "/api/ai-voice-changer/status" });
          }
        }
      }
      const refunded = await refund(userUuid, generationId, payload?.msg || "provider_input_rejected");
      return NextResponse.json({
        success: false,
        error: response.status === 429 ? "provider_rate_limited" : "provider_input_rejected",
        creditStatus: refunded ? "refunded" : "reservation_held",
      }, { status: response.status === 429 ? 503 : 502 });
    }
    const submitted = await transitionAiVoiceChanger({
      uuid: generationId,
      from: ["pending_submission"],
      to: "processing",
      taskId: String(payload.data.taskId),
    });
    if (!submitted) throw new Error("generation_submission_state_conflict");
    return NextResponse.json({
      success: true,
      generation_id: generationId,
      status: "processing",
      status_endpoint: "/api/ai-voice-changer/status",
    });
  } catch (error) {
    console.error(`[${requestId}] AI voice version create failed:`, error);
    if (userUuid && generationId) {
      await refund(userUuid, generationId, error instanceof Error ? error.message : "generation_failed");
    }
    return NextResponse.json({ success: false, error: "generation_failed", creditStatus: generationId ? "refunded" : "not_charged" }, { status: 500 });
  }
}



