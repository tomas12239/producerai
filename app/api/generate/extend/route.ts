import { NextRequest, NextResponse } from "next/server";
import { getUserUuid } from "@/services/user";
import { getUserCredits, decreaseCredits, increaseCredits, CreditsTransType } from "@/services/credit";
import { getUuid } from "@/lib/hash";
import { getOneYearLaterTimestr } from "@/lib/time";
import { fetchWithTimeout } from "@/lib/fetch-with-timeout";
import { insertMusicGeneration, MusicGenerationStatus } from "@/models/music-generation";
import { MusicGeneration } from "@/types/music-generation";
import { rejectVpnProxyRequest } from "@/lib/vpn-proxy-guard";
import { createKieCallbackToken } from "@/lib/kie-callback-token";
import { assertSafeRemoteMediaUrl } from "@/lib/safe-remote-media-url";

const KIE_API_BASE = (process.env.KIE_API_BASE_URL || "https://kieai.erweima.ai").replace(/\/$/, "");
const EXTEND_COST = 10;
const ALLOWED_EXTEND_MODELS = new Set(["V4", "V4_5", "V4_5PLUS", "V4_5ALL", "V5", "V5_5"]);

export async function POST(req: NextRequest) {
  const requestId = `extend-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  console.log(`🎵 [${requestId}] ===== Music Extend Request Started =====`);

  try {
    // 1. Auth
    const user_uuid = await getUserUuid();
    console.log(`👤 [${requestId}] User: ${user_uuid || "anonymous"}`);
    if (!user_uuid) {
      return NextResponse.json({ success: false, error: "sign_in_required" }, { status: 401 });
    }

    // 2. Credit check
    const userCredits = await getUserCredits(user_uuid);
    const vpnProxyRejection = await rejectVpnProxyRequest(req, {
      isPaidUser: Boolean(userCredits.is_recharged),
    });
    if (vpnProxyRejection) return vpnProxyRejection;

    console.log(`💰 [${requestId}] Credits: ${userCredits.left_credits}, need: ${EXTEND_COST}`);
    if (userCredits.left_credits < EXTEND_COST) {
      return NextResponse.json({ success: false, error: "insufficient_credits" }, { status: 402 });
    }

    // 3. Parse body
    const body = await req.json();
    const { audio_url, prompt, model, style, title, continue_at, mood, instrumental, negative_tags, style_weight, vocal_gender } = body;
    const trimmedPrompt = typeof prompt === "string" ? prompt.trim() : "";
    const trimmedStyle = typeof style === "string" ? style.trim() : "";
    const trimmedTitle = typeof title === "string" ? title.trim() : "";
    const isInstrumental = Boolean(instrumental);

    if (!audio_url || typeof audio_url !== "string") {
      return NextResponse.json({ success: false, error: "audio_url_required" }, { status: 400 });
    }
    try {
      assertSafeRemoteMediaUrl(audio_url.trim());
    } catch {
      return NextResponse.json({ success: false, error: "invalid_audio_url" }, { status: 400 });
    }
    if (!isInstrumental && !trimmedPrompt) {
      return NextResponse.json({ success: false, error: "prompt_required" }, { status: 400 });
    }

    const kieApiKey = process.env.KIE_API_KEY || process.env.SUNO_API_KEY;
    const callbackSecret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
    if (!kieApiKey || !callbackSecret) {
      return NextResponse.json({ success: false, error: "service_not_configured" }, { status: 503 });
    }

    // 4. Deduct credits
    const generationId = getUuid();
    await decreaseCredits({
      user_uuid,
      trans_type: CreditsTransType.GenerateMusic,
      credits: EXTEND_COST,
    });
    console.log(`✅ [${requestId}] Credits deducted: ${EXTEND_COST}`);

    // 5. Build KIE request (ref: https://docs.kie.ai/suno-api/upload-and-extend-audio)
    const rawModel = typeof model === "string" ? model.trim().replace(/-extend$/i, "") : "V5";
    const kieModel = ALLOWED_EXTEND_MODELS.has(rawModel) ? rawModel : "V5";
    const callbackToken = await createKieCallbackToken({
      generationId,
      secret: callbackSecret,
    });
    const callbackBase = process.env.KIE_WEBHOOK_URL?.trim()
      ? new URL(process.env.KIE_WEBHOOK_URL.trim())
      : new URL("/api/kie-webhook", process.env.NEXT_PUBLIC_BASE_URL || req.nextUrl.origin);
    callbackBase.searchParams.set("generation_id", generationId);
    callbackBase.searchParams.set("token", callbackToken);
    const callBackUrl = callbackBase.toString();

    const parsedContinueAt = Number(continue_at);
    const safeContinueAt = Number.isFinite(parsedContinueAt) && parsedContinueAt >= 1 ? Math.round(parsedContinueAt) : 10;
    const effectiveStyle = [trimmedStyle, mood && mood !== "auto" ? String(mood) : ""].filter(Boolean).join(", ") || "Pop, Studio Production";

    // ── Required fields (upload-extend endpoint) ──
    const kieBody: Record<string, any> = {
      uploadUrl: audio_url.trim(),
      defaultParamFlag: true,
      instrumental: isInstrumental,
      continueAt: safeContinueAt,
      model: kieModel,
      style: effectiveStyle.slice(0, 1000),
      title: (trimmedTitle || "Extended Track").slice(0, 80),
      callBackUrl,
    };

    if (!isInstrumental) {
      kieBody.prompt = trimmedPrompt.slice(0, 5000);
    }

    // ── Optional fields ──
    if (negative_tags) kieBody.negativeTags = String(negative_tags).slice(0, 200);
    if (style_weight !== undefined && Number.isFinite(Number(style_weight))) {
      kieBody.styleWeight = Number(style_weight);
    }
    if (vocal_gender === "m" || vocal_gender === "f") kieBody.vocalGender = vocal_gender;

    console.log(`🌐 [${requestId}] Calling KIE upload-extend API with model=${kieModel}...`);

    // 6. Call KIE (upload-extend endpoint — accepts audio URL directly)
    const kieResponse = await fetchWithTimeout(`${KIE_API_BASE}/api/v1/generate/upload-extend`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${kieApiKey}`,
      },
      body: JSON.stringify(kieBody),
      timeout: 30000,
    });

    const kieData = await kieResponse.json();
    console.log(`📥 [${requestId}] KIE response code=${kieData?.code}`);

    if (!kieResponse.ok || kieData.code !== 200) {
      console.error(`❌ [${requestId}] KIE error:`, kieData.msg || kieData);
      await increaseCredits({
        user_uuid,
        trans_type: CreditsTransType.Refund,
        credits: EXTEND_COST,
        expired_at: getOneYearLaterTimestr(),
      });
      console.log(`💰 [${requestId}] Credits refunded`);
      return NextResponse.json({
        success: false,
        error: (
          Number(kieData.code) === 413 ||
          String(kieData.msg || "").toLowerCase().includes("existing recording") ||
          String(kieData.msg || "").toLowerCase().includes("our catalog")
        ) ? "audio_catalog_match" : kieData.msg || "extend_failed",
      }, { status: 500 });
    }

    const taskId = kieData.data?.taskId || kieData.data?.task_id;
    if (!taskId) {
      await increaseCredits({
        user_uuid,
        trans_type: CreditsTransType.Refund,
        credits: EXTEND_COST,
        expired_at: getOneYearLaterTimestr(),
      });
      return NextResponse.json({ success: false, error: "provider_missing_task" }, { status: 502 });
    }
    console.log(`✅ [${requestId}] KIE task created: ${taskId}`);

    // 7. Insert generation record
    try {
      const record: MusicGeneration = {
        uuid: generationId,
        user_uuid,
        prompt: trimmedPrompt || effectiveStyle,
        title: trimmedTitle || "Extended Track",
        tags: "ai_music_extender",
        mv: kieModel,
        make_instrumental: isInstrumental,
        generated_music_url: "",
        original_music_url: audio_url.trim(),
        status: MusicGenerationStatus.Processing,
        suno_task_id: String(taskId),
        credits_used: EXTEND_COST,
        provider: "suno",
        model: `${kieModel}-extend`,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      await insertMusicGeneration(record);
      console.log(`💾 [${requestId}] Generation record inserted: ${generationId} (type: extend)`);
    } catch (dbErr) {
      console.error(`❌ [${requestId}] Failed to insert generation record:`, dbErr);
      await increaseCredits({
        user_uuid,
        trans_type: CreditsTransType.Refund,
        credits: EXTEND_COST,
        expired_at: getOneYearLaterTimestr(),
      });
      return NextResponse.json(
        { success: false, error: "db_record_failed" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        task_id: String(taskId),
        generation_id: generationId,
      },
    });
  } catch (e: any) {
    console.error(`❌ [${requestId}] Extend failed:`, e);
    return NextResponse.json({ success: false, error: e.message || "extend_failed" }, { status: 500 });
  }
}
