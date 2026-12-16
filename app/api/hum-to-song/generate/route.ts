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
import {
  MusicGenerationStatus,
  transitionMusicGenerationStatus,
} from "@/models/music-generation";

const KIE_API_BASE = (process.env.KIE_API_BASE_URL || "https://kieai.erweima.ai").replace(/\/$/, "");
const ALLOWED_MODELS = new Set(["V4", "V4_5", "V4_5PLUS", "V4_5ALL", "V5", "V5_5"]);
const MAX_CONCURRENT_HUM = 2;

export async function POST(req: NextRequest) {
  const requestId = `hum-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  let userUuid = "";
  let generationId = "";

  try {
    userUuid = (await getUserUuid()) || "";
    if (!userUuid) {
      return NextResponse.json({ success: false, error: "sign_in_required" }, { status: 401 });
    }

    const userCredits = await getUserCredits(userUuid);
    const vpnRejection = await rejectVpnProxyRequest(req, {
      isPaidUser: Boolean(userCredits?.is_recharged),
    });
    if (vpnRejection) return vpnRejection;

    const body = await req.json();
    const audioUrl = typeof body.audio_url === "string" ? body.audio_url.trim() : "";
    const style = typeof body.style === "string" ? body.style.trim() : "Pop, Studio Production";
    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    const title = typeof body.title === "string" ? body.title.trim() : "Hum to Song Studio Track";
    const instrumental = Boolean(body.instrumental);
    const audioWeight = Number.isFinite(Number(body.audio_weight))
      ? Math.min(0.95, Math.max(0.2, Number(body.audio_weight)))
      : 0.65;
    const rawModel = typeof body.model === "string" ? body.model.trim() : "V5";
    const model = ALLOWED_MODELS.has(rawModel) ? rawModel : "V5";
    const clientRequestId =
      typeof body.client_request_id === "string" && /^[A-Za-z0-9_-]{16,128}$/.test(body.client_request_id.trim())
        ? body.client_request_id.trim()
        : `hum_${getUuid().replace(/-/g, "")}`;

    if (!audioUrl) {
      return NextResponse.json({ success: false, error: "audio_url_required" }, { status: 400 });
    }
    try {
      assertSafeRemoteMediaUrl(audioUrl);
    } catch {
      return NextResponse.json({ success: false, error: "invalid_audio_url" }, { status: 400 });
    }

    const kieApiKey = process.env.KIE_API_KEY || process.env.SUNO_API_KEY;
    const callbackSecret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
    if (!kieApiKey || !callbackSecret) {
      return NextResponse.json({ success: false, error: "service_not_configured" }, { status: 503 });
    }

    const effectivePrompt = prompt || (instrumental
      ? `Transform this hummed melody into a full ${style} instrumental production while faithfully keeping the main tune.`
      : `Turn this hummed melody into a polished ${style} song with natural vocals that follow the recorded melody line.`);

    generationId = getUuid();
    const reservation = await reserveMusicGenerationCredits({
      userUuid,
      clientRequestId,
      generationUuid: generationId,
      requiredCredits: CreditsAmount.MusicGenerateCost,
      maxConcurrent: MAX_CONCURRENT_HUM,
      prompt: effectivePrompt.slice(0, 5000),
      tags: "hum_to_song",
      title: title.slice(0, 80),
      model,
      instrumental,
    });

    if (reservation.result === "insufficient_credits") {
      return NextResponse.json({ success: false, error: "insufficient_credits" }, { status: 402 });
    }
    if (reservation.result === "concurrency_limited") {
      return NextResponse.json({ success: false, error: "too_many_active_generations" }, { status: 429 });
    }
    if (reservation.result === "duplicate") {
      return NextResponse.json({
        success: reservation.status !== "failed" && reservation.status !== "submission_unknown",
        data: { generation_id: reservation.generation_id, status: reservation.status },
      });
    }

    const callbackToken = await createKieCallbackToken({ generationId, secret: callbackSecret });
    const callbackUrl = process.env.KIE_WEBHOOK_URL?.trim()
      ? new URL(process.env.KIE_WEBHOOK_URL.trim())
      : new URL("/api/kie-webhook", process.env.NEXT_PUBLIC_BASE_URL || req.nextUrl.origin);
    callbackUrl.searchParams.set("generation_id", generationId);
    callbackUrl.searchParams.set("token", callbackToken);

    const response = await fetch(`${KIE_API_BASE}/api/v1/generate/upload-cover`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${kieApiKey}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        uploadUrl: audioUrl,
        customMode: true,
        model,
        instrumental,
        style: style.slice(0, 1000),
        title: title.slice(0, 80),
        prompt: effectivePrompt.slice(0, 5000),
        audioWeight,
        callBackUrl: callbackUrl.toString(),
      }),
      signal: AbortSignal.timeout(30_000),
    }).catch(async (err) => {
      console.error(`[${requestId}] KIE upload-cover network error:`, err);
      await transitionMusicGenerationStatus({
        uuid: generationId,
        from: [MusicGenerationStatus.PendingSubmission],
        to: MusicGenerationStatus.SubmissionUnknown,
        updates: { error_message: "submission_unknown" },
      });
      return null;
    });

    if (!response) {
      return NextResponse.json({ success: false, error: "submission_unknown" }, { status: 503 });
    }

    const payload = await response.json().catch(() => null);
    if (!response.ok || payload?.code !== 200 || !payload?.data?.taskId) {
      const reason = payload?.msg || "provider_input_rejected";
      await refundMusicGenerationCreditsOnce({
        generationUuid: generationId,
        userUuid,
        errorMessage: reason,
      });
      return NextResponse.json(
        { success: false, error: response.status === 429 ? "provider_rate_limited" : reason },
        { status: response.status === 429 ? 503 : 502 },
      );
    }

    await transitionMusicGenerationStatus({
      uuid: generationId,
      from: [MusicGenerationStatus.PendingSubmission],
      to: MusicGenerationStatus.Processing,
      updates: { suno_task_id: String(payload.data.taskId) },
    });

    return NextResponse.json({
      success: true,
      data: {
        generation_id: generationId,
        task_id: String(payload.data.taskId),
        status: "processing",
      },
    });
  } catch (error) {
    console.error(`[${requestId}] hum-to-song failed:`, error);
    if (userUuid && generationId) {
      await refundMusicGenerationCreditsOnce({
        generationUuid: generationId,
        userUuid,
        errorMessage: error instanceof Error ? error.message : "generation_failed",
      }).catch(() => {});
    }
    return NextResponse.json({ success: false, error: "generation_failed" }, { status: 500 });
  }
}
