import { NextRequest, NextResponse } from "next/server";

import { getUuid } from "@/lib/hash";
import { assertSafeRemoteMediaUrl } from "@/lib/safe-remote-media-url";
import { rejectVpnProxyRequest } from "@/lib/vpn-proxy-guard";
import { insertTask } from "@/models/task";
import { CreditsAmount, CreditsTransType, decreaseCredits, getUserCredits } from "@/services/credit";
import { cancelVocalRemoverPrediction, createVocalRemoverPrediction } from "@/services/replicate-vocal-remover";
import { getUserUuid } from "@/services/user";
import { refundVocalRemoverCreditsOnce } from "@/services/vocal-remover-credits";

const MAX_AUDIO_SECONDS = 6 * 60;
const VALID_MODES = new Set(["separate_vocal", "split_stem"]);
const CREDITS_COST = CreditsAmount.MusicGenerateCost;

export async function POST(req: NextRequest) {
  try {
    const userUuid = await getUserUuid();
    if (!userUuid) return NextResponse.json({ success: false, error: "sign_in_required" }, { status: 401 });

    const body = await req.json();
    const sourceUrl = String(body?.sourceUrl || "");
    const mode = String(body?.mode || "");
    const duration = Number(body?.duration || 0);
    if (!sourceUrl) return NextResponse.json({ success: false, error: "audio_required" }, { status: 400 });
    if (!VALID_MODES.has(mode)) return NextResponse.json({ success: false, error: "provider_failed" }, { status: 400 });
    if (!Number.isFinite(duration) || duration <= 0) return NextResponse.json({ success: false, error: "audio_unreadable" }, { status: 400 });
    if (duration > MAX_AUDIO_SECONDS) return NextResponse.json({ success: false, error: "audio_too_long" }, { status: 400 });
    assertSafeRemoteMediaUrl(sourceUrl);

    const credits = await getUserCredits(userUuid);
    const vpnProxyRejection = await rejectVpnProxyRequest(req, { isPaidUser: Boolean(credits?.is_recharged) });
    if (vpnProxyRejection) return vpnProxyRejection;
    if (credits.left_credits < CREDITS_COST) {
      return NextResponse.json({ success: false, error: "insufficient_credits", creditsReserved: false }, { status: 402 });
    }

    const generationId = getUuid();
    let charged = false;
    let predictionId = "";
    try {
      await decreaseCredits({ user_uuid: userUuid, trans_type: CreditsTransType.GenerateMusic, credits: CREDITS_COST });
      charged = true;
      const prediction = await createVocalRemoverPrediction({
        sourceUrl,
        mode: mode as "separate_vocal" | "split_stem",
      });
      predictionId = prediction.id;
      const now = new Date().toISOString();
      await insertTask({
        uuid: generationId,
        user_uuid: userUuid,
        tool_type: "ai-vocal-remover",
        input_params: {
          sourceUrl,
          duration,
          mode,
          provider: prediction.provider || "replicate",
          clientRequestId: String(body?.clientRequestId || ""),
        },
        result: null,
        status: "processing",
        task_id: prediction.id,
        credits_used: CREDITS_COST,
        created_at: now,
        updated_at: now,
      });
      return NextResponse.json({
        success: true,
        data: { generation_id: generationId, status: prediction.status },
        creditsReserved: true,
      });
    } catch (error) {
      if (predictionId) await cancelVocalRemoverPrediction(predictionId);
      if (charged) await refundVocalRemoverCreditsOnce({ generationId, userUuid, credits: CREDITS_COST }).catch(() => undefined);
      throw error;
    }
  } catch (error) {
    console.error("AI vocal remover request failed:", error);
    const code = error instanceof Error ? error.message : "provider_failed";
    const safeCode = ["service_not_configured", "provider_balance_required", "provider_rate_limited", "provider_timeout"].includes(code) ? code : "provider_failed";
    return NextResponse.json({ success: false, error: safeCode, creditsReserved: false }, { status: safeCode === "service_not_configured" ? 503 : 502 });
  }
}
