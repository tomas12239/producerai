import { NextRequest, NextResponse } from "next/server";
import { getUuid } from "@/lib/hash";
import { assertSafeRemoteMediaUrl } from "@/lib/safe-remote-media-url";
import { createKieCallbackToken } from "@/lib/kie-callback-token";
import { rejectVpnProxyRequest } from "@/lib/vpn-proxy-guard";
import { getUserUuid } from "@/services/user";
import { CreditsAmount, getUserCredits } from "@/services/credit";
import { refundMusicGenerationCreditsOnce, reserveMusicGenerationCredits } from "@/services/music-generation-credits";
import { attachAddVocalsInput, transitionAddVocals } from "@/models/add-vocals-to-music";
import {
  isCopyrightCatalogRejection,
  isRunwareAudioTransformConfigured,
  submitRunwareAudioTransform,
} from "@/services/runware-audio-transform";
import { validateRunwareAudioInput } from "@/lib/runware-audio-helpers";

const MAX_CONCURRENT_TASKS = 2;
const MAX_AUDIO_SECONDS = 8 * 60;
const MIN_LYRICS_LENGTH = 10;
const MAX_LYRICS_LENGTH = 5000;
const MIN_STYLE_LENGTH = 3;
const MAX_STYLE_LENGTH = 1000;
const MAX_TITLE_LENGTH = 80;
const MAX_STYLE_TAGS = 3;
const ALLOWED_STYLE_TAGS = new Set(["Pop", "Rock", "Jazz", "R&B", "Electronic", "Folk", "Hip Hop", "Classical"]);

function callbackUrlFor(req: NextRequest, generationId: string, token: string) {
  const configured = process.env.ADD_VOCALS_WEBHOOK_URL;
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || req.nextUrl.origin;
  const callback = configured ? new URL(configured) : new URL("/api/add-vocals-to-music/webhook", baseUrl);
  callback.searchParams.set("generation_id", generationId);
  callback.searchParams.set("token", token);
  return callback.toString();
}

async function refund(userUuid: string, generationId: string, reason: string) {
  try {
    const result = await refundMusicGenerationCreditsOnce({ generationUuid: generationId, userUuid, errorMessage: reason });
    return result.result === "refunded" || result.result === "duplicate";
  } catch (error) {
    console.error("Add vocals refund failed:", error);
    return false;
  }
}

export async function POST(req: NextRequest) {
  const requestId = `add-vocals-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  let userUuid = "";
  let generationId = "";
  try {
    userUuid = (await getUserUuid()) || "";
    if (!userUuid) return NextResponse.json({ success: false, error: "sign_in_required", creditStatus: "not_charged" }, { status: 401 });
    const userCredits = await getUserCredits(userUuid);
    const isPaidUser = Boolean(userCredits?.is_recharged);
    const vpnProxyRejection = await rejectVpnProxyRequest(req, { isPaidUser });
    if (vpnProxyRejection) return vpnProxyRejection;

    const body = await req.json();
    const sourceAudioUrl = typeof body.source_audio_url === "string" ? body.source_audio_url.trim() : "";
    const sourceDuration = Number(body.source_audio_duration);
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const lyrics = typeof body.lyrics === "string" ? body.lyrics.trim() : "";
    const styleInput = typeof body.style === "string" ? body.style.trim() : "";
    const styleTags = Array.isArray(body.style_tags) ? [...new Set<string>(body.style_tags.map((value: unknown) => String(value).trim()).filter(Boolean))] : [];
    const negativeTags = typeof body.negative_tags === "string"
      ? body.negative_tags.trim()
      : typeof body.negativeTags === "string"
        ? body.negativeTags.trim()
        : "";
    const clientRequestId = typeof body.client_request_id === "string" ? body.client_request_id.trim() : "";

    if (!sourceAudioUrl) return NextResponse.json({ success: false, error: "audio_file_required", creditStatus: "not_charged" }, { status: 400 });
    if (!title || title.length > MAX_TITLE_LENGTH) return NextResponse.json({ success: false, error: title ? "title_too_long" : "title_required", maxLength: MAX_TITLE_LENGTH, creditStatus: "not_charged" }, { status: 400 });
    if (lyrics.length < MIN_LYRICS_LENGTH) return NextResponse.json({ success: false, error: "lyrics_too_short", minLength: MIN_LYRICS_LENGTH, creditStatus: "not_charged" }, { status: 400 });
    if (lyrics.length > MAX_LYRICS_LENGTH) return NextResponse.json({ success: false, error: "lyrics_too_long", maxLength: MAX_LYRICS_LENGTH, creditStatus: "not_charged" }, { status: 400 });
    if (styleTags.length > MAX_STYLE_TAGS || styleTags.some((tag) => !ALLOWED_STYLE_TAGS.has(tag))) return NextResponse.json({ success: false, error: "invalid_style_tags", maxStyles: MAX_STYLE_TAGS, creditStatus: "not_charged" }, { status: 400 });
    const style = [styleTags.join(", "), styleInput].filter(Boolean).join(". ").trim();
    if (style.length < MIN_STYLE_LENGTH) return NextResponse.json({ success: false, error: "style_too_short", minLength: MIN_STYLE_LENGTH, creditStatus: "not_charged" }, { status: 400 });
    if (style.length > MAX_STYLE_LENGTH) return NextResponse.json({ success: false, error: "style_too_long", maxLength: MAX_STYLE_LENGTH, creditStatus: "not_charged" }, { status: 400 });
    try { assertSafeRemoteMediaUrl(sourceAudioUrl); } catch { return NextResponse.json({ success: false, error: "invalid_audio_url", creditStatus: "not_charged" }, { status: 400 }); }
    if (!Number.isFinite(sourceDuration) || sourceDuration <= 0 || sourceDuration >= MAX_AUDIO_SECONDS) return NextResponse.json({ success: false, error: "invalid_audio_duration", maxSeconds: MAX_AUDIO_SECONDS, creditStatus: "not_charged" }, { status: 400 });
    if (!/^[A-Za-z0-9_-]{16,128}$/.test(clientRequestId)) return NextResponse.json({ success: false, error: "invalid_client_request_id", creditStatus: "not_charged" }, { status: 400 });

    const kieApiKey = process.env.KIE_API_KEY || process.env.SUNO_API_KEY;
    const callbackSecret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
    if (isPaidUser && (!kieApiKey || !callbackSecret)) return NextResponse.json({ success: false, error: "service_not_configured", creditStatus: "not_charged" }, { status: 503 });
    if (!isPaidUser && !isRunwareAudioTransformConfigured()) return NextResponse.json({ success: false, error: "service_not_configured", creditStatus: "not_charged" }, { status: 503 });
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
      maxConcurrent: MAX_CONCURRENT_TASKS,
      prompt: lyrics,
      tags: "add_vocals_to_music",
      title,
      model: "V4_5PLUS-add-vocals",
      instrumental: false,
    });
    if (reservation.result === "insufficient_credits") return NextResponse.json({ success: false, error: "insufficient_credits", creditStatus: "not_charged" }, { status: 402 });
    if (reservation.result === "concurrency_limited") return NextResponse.json({ success: false, error: "too_many_active_generations", creditStatus: "not_charged" }, { status: 429 });
    if (reservation.result === "duplicate") return NextResponse.json({ success: reservation.status !== "failed" && reservation.status !== "submission_unknown", generation_id: reservation.generation_id, status: reservation.status, error: reservation.status === "failed" ? "generation_failed" : undefined, duplicate: true, status_endpoint: "/api/add-vocals-to-music/status" }, { status: reservation.status === "submission_unknown" ? 503 : 200 });

    try {
      await attachAddVocalsInput({ uuid: generationId, sourceAudioUrl, sourceDuration, title, style, styleTags });
    } catch (error) {
      console.error(`[${requestId}] failed to save Add Vocals input:`, error);
      const refunded = await refund(userUuid, generationId, "database_update_failed");
      return NextResponse.json({ success: false, error: "database_update_failed", creditStatus: refunded ? "refunded" : "reservation_held" }, { status: 500 });
    }

    const runwarePrompt = `${style}. Add expressive studio lead vocals over the uploaded instrumental.`;
    if (!isPaidUser) {
      const rw = await submitRunwareAudioTransform({ sourceAudioUrl, sourceDuration, prompt: runwarePrompt, lyrics, instrumental: false });
      if (!rw.ok) {
        const refunded = await refund(userUuid, generationId, rw.error);
        return NextResponse.json({ success: false, error: rw.retryable ? "provider_rate_limited" : "generation_failed", creditStatus: refunded ? "refunded" : "reservation_held" }, { status: rw.retryable ? 503 : 502 });
      }
      const submitted = await transitionAddVocals({ uuid: generationId, from: ["pending_submission"], to: "processing", taskId: rw.taskId });
      if (!submitted) throw new Error("generation_submission_state_conflict");
      return NextResponse.json({ success: true, generation_id: generationId, status: "processing", status_endpoint: "/api/add-vocals-to-music/status" });
    }

    const callbackToken = await createKieCallbackToken({ generationId, secret: callbackSecret! });
    const response = await fetch(`${(process.env.KIE_API_BASE_URL || "https://kieai.erweima.ai").replace(/\/$/, "")}/api/v1/generate/add-vocals`, {
      method: "POST",
      headers: { Authorization: `Bearer ${kieApiKey}`, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        uploadUrl: sourceAudioUrl,
        prompt: lyrics,
        title,
        style,
        negativeTags: negativeTags || "none",
        callBackUrl: callbackUrlFor(req, generationId, callbackToken),
        model: "V4_5PLUS",
        styleWeight: 0.65,
        weirdnessConstraint: 0.5,
        audioWeight: 0.65,
      }),
      signal: AbortSignal.timeout(30_000),
    }).catch(async (error) => {
      console.error(`[${requestId}] Kie add-vocals request failed:`, error);
      await transitionAddVocals({ uuid: generationId, from: ["pending_submission"], to: "submission_unknown", errorMessage: "submission_unknown" });
      return null;
    });
    if (!response) return NextResponse.json({ success: false, error: "submission_unknown", creditStatus: "reservation_held", generation_id: generationId }, { status: 503 });
    const responseText = await response.text();
    let payload: any = null;
    try { payload = JSON.parse(responseText); } catch {}
    if (response.status >= 500 || (response.ok && (payload?.code === 200 || payload?.code == null) && !payload?.data?.taskId)) {
      await transitionAddVocals({ uuid: generationId, from: ["pending_submission"], to: "submission_unknown", errorMessage: "submission_unknown" });
      return NextResponse.json({ success: false, error: "submission_unknown", creditStatus: "reservation_held", generation_id: generationId }, { status: 503 });
    }
    if (!response.ok || payload?.code !== 200) {
      const providerCode = Number(payload?.code || response.status);
      if (isRunwareAudioTransformConfigured() && isCopyrightCatalogRejection(payload?.msg, providerCode)) {
        const rw = await submitRunwareAudioTransform({ sourceAudioUrl, prompt: runwarePrompt, lyrics, instrumental: false });
        if (rw.ok) {
          const submitted = await transitionAddVocals({ uuid: generationId, from: ["pending_submission"], to: "processing", taskId: rw.taskId });
          if (submitted) {
            return NextResponse.json({ success: true, generation_id: generationId, status: "processing", status_endpoint: "/api/add-vocals-to-music/status" });
          }
        }
      }
      const reason = providerCode === 400 ? "lyrics_rejected" : providerCode === 413 ? "audio_matched_existing_work" : payload?.msg || "provider_input_rejected";
      const refunded = await refund(userUuid, generationId, reason);
      return NextResponse.json({ success: false, error: providerCode === 408 || response.status === 429 ? "provider_rate_limited" : reason, creditStatus: refunded ? "refunded" : "reservation_held" }, { status: providerCode === 408 || response.status === 429 ? 503 : 502 });
    }
    const submitted = await transitionAddVocals({ uuid: generationId, from: ["pending_submission"], to: "processing", taskId: String(payload.data.taskId) });
    if (!submitted) throw new Error("generation_submission_state_conflict");
    return NextResponse.json({ success: true, generation_id: generationId, status: "processing", status_endpoint: "/api/add-vocals-to-music/status" });
  } catch (error) {
    console.error(`[${requestId}] Add Vocals create failed:`, error);
    if (userUuid && generationId) await refund(userUuid, generationId, error instanceof Error ? error.message : "generation_failed");
    return NextResponse.json({ success: false, error: "generation_failed", creditStatus: generationId ? "refunded" : "not_charged" }, { status: 500 });
  }
}
