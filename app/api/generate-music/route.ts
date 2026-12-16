import { handleRunwareMusicSubmission, isRunwareMusicConfigured, shouldUseRunwareMusic } from "@/services/runware-music-dispatch";
import { NextRequest, NextResponse } from "next/server";
import { getUserUuid } from "@/services/user";
import { 
  getUserCredits, 
  CreditsAmount 
} from "@/services/credit";
import {
  MusicGenerationStatus,
  transitionMusicGenerationStatus,
  updateMusicGeneration,
} from "@/models/music-generation";
import { getUuid } from "@/lib/hash";
import { findUserByUuid } from "@/models/user";
import { delay, getMusicGenerationStartDelayMsByCountry } from "@/lib/country-strategy";
import { rejectVpnProxyRequest } from "@/lib/vpn-proxy-guard";
import {
  normalizeMusicGenerationError,
  recordMusicGenerationDiagnostic,
  type MusicGenerationDiagnosticEventType,
} from "@/models/music-generation-diagnostic";
import {
  refundMusicGenerationCreditsOnce,
  reserveMusicGenerationCredits,
} from "@/services/music-generation-credits";
import { createKieCallbackToken } from "@/lib/kie-callback-token";

type CreditStatus = "refunded" | "not_charged" | "reservation_held";
const MAX_CONCURRENT_MUSIC_GENERATIONS = 2;

interface ProviderFailure {
  errorKey: string;
  status: number;
  eventType: MusicGenerationDiagnosticEventType;
}

function classifyKieFailure(params: {
  code?: number;
  httpStatus?: number;
  message?: string;
  kind?: "bad_response" | "missing_task" | "request_failed";
}): ProviderFailure {
  const code = typeof params.code === "number" ? params.code : undefined;
  const httpStatus = params.httpStatus;
  const message = (params.message || "").toLowerCase();

  if (params.kind === "bad_response") {
    return { errorKey: "provider_bad_response", status: 502, eventType: "provider_bad_response" };
  }

  if (params.kind === "missing_task") {
    return { errorKey: "provider_missing_task", status: 502, eventType: "provider_missing_task" };
  }

  if (code === 402 || httpStatus === 402
    || message.includes("insufficient")
    || message.includes("quota")
    || message.includes("credit")
    || message.includes("balance")) {
    return { errorKey: "provider_insufficient_quota", status: 503, eventType: "provider_business_error" };
  }

  if (code === 401 || code === 403 || httpStatus === 401 || httpStatus === 403) {
    return { errorKey: "provider_auth_error", status: 502, eventType: "provider_business_error" };
  }

  if (code === 429 || httpStatus === 429 || message.includes("rate limit") || message.includes("too many requests")) {
    return { errorKey: "provider_rate_limited", status: 503, eventType: "provider_business_error" };
  }

  if (code === 400 || code === 422 || httpStatus === 400 || httpStatus === 422
    || message.includes("prompt")
    || message.includes("lyrics")
    || message.includes("style")
    || message.includes("title")
    || message.includes("copyright")
    || message.includes("artist")
    || message.includes("moderation")
    || message.includes("inappropriate")
    || message.includes("policy")) {
    return { errorKey: "provider_input_rejected", status: 422, eventType: "provider_business_error" };
  }

  if (params.kind === "request_failed") {
    return { errorKey: "provider_unavailable", status: 503, eventType: "provider_request_failed" };
  }

  return {
    errorKey: "provider_unavailable",
    status: httpStatus && httpStatus >= 400 && httpStatus < 500 ? 502 : 503,
    eventType: httpStatus ? "provider_http_error" : "provider_business_error",
  };
}

async function refundGenerationCredits(params: {
  user_uuid: string;
  generationId: string;
  requestId: string;
  reason: string;
  providerCode?: string | number;
  httpStatus?: number;
  metadata?: Record<string, unknown>;
}) {
  try {
    const result = await refundMusicGenerationCreditsOnce({
      generationUuid: params.generationId,
      userUuid: params.user_uuid,
      errorMessage: params.reason,
    });
    return result.result === "refunded" || result.result === "duplicate";
  } catch (error) {
    await recordMusicGenerationDiagnostic({
      event_type: "refund_failed",
      request_id: params.requestId,
      generation_id: params.generationId,
      user_uuid: params.user_uuid,
      provider: "kie",
      provider_code: params.providerCode,
      http_status: params.httpStatus,
      error_key: params.reason,
      ...normalizeMusicGenerationError(error),
      metadata: params.metadata,
    });
    return false;
  }
}

function providerFailureResponse(failure: ProviderFailure, creditStatus: CreditStatus = "refunded") {
  return NextResponse.json(
    {
      success: false,
      error: failure.errorKey,
      creditStatus,
    },
    { status: failure.status }
  );
}

function submissionUnknownResponse(failure: ProviderFailure) {
  return NextResponse.json(
    {
      success: false,
      error: "submission_unknown",
      creditStatus: "reservation_held",
    },
    { status: failure.status },
  );
}

async function markSubmissionUnknown(generationId: string) {
  await transitionMusicGenerationStatus({
    uuid: generationId,
    from: [MusicGenerationStatus.PendingSubmission],
    to: MusicGenerationStatus.SubmissionUnknown,
  });
}

export async function POST(req: NextRequest) {
  const startTime = Date.now();
  const requestId = `music-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  
  console.log(`🎵 [${requestId}] ===== Music Generation Request Started =====`);
  
  try {
    // ✅ 1. 用户认证
    const user_uuid = await getUserUuid();
    console.log(`👤 [${requestId}] User UUID: ${user_uuid || 'anonymous'}`);

    if (!user_uuid) {
      return NextResponse.json(
        { success: false, error: "sign_in_required", creditStatus: "not_charged" },
        { status: 401 },
      );
    }

    const userCredits = await getUserCredits(user_uuid);
    const vpnProxyRejection = await rejectVpnProxyRequest(req, {
      isPaidUser: Boolean(userCredits?.is_recharged),
    });
    if (vpnProxyRejection) return vpnProxyRejection;

    // ✅ 3. 解析请求参数
    const rawRequestBody = await req.json();
    if (shouldUseRunwareMusic(Boolean(userCredits?.is_recharged)) && isRunwareMusicConfigured()) {
      return handleRunwareMusicSubmission(req, {
        preloadedUserUuid: user_uuid,
        preloadedCredits: userCredits,
        preloadedBody: rawRequestBody,
        allowGeneratedClientRequestId: true,
      });
    }
    const { 
      prompt, 
      tags, 
      title, 
      mv, 
      make_instrumental,
      is_lyrics_mode, // 是否为歌词模式（Lyrics to Music）
      // 高级选项参数
      vocal_gender,
      exclude_tags,
      style_weight,
      creativity,
      music_style,    // 前端 Music Style 芯片选择
      audio_consistency,
      client_request_id,
    } = rawRequestBody;

    console.log(`📝 [${requestId}] Request params:`, {
      prompt: prompt?.substring(0, 100) + (prompt?.length > 100 ? '...' : ''),
      tags,
      title,
      mv,
      make_instrumental,
      is_lyrics_mode,
      vocal_gender,
      exclude_tags,
      style_weight,
      creativity,
      audio_consistency,
    });

    const normalizedPrompt = typeof prompt === "string" ? prompt.trim() : "";
    const normalizedTags = typeof tags === "string" ? tags.trim() : "";
    const normalizedTitle = typeof title === "string" ? title.trim() : "";
    const normalizedMusicStyle = typeof music_style === "string" ? music_style.trim() : "";
    const normalizedExcludeTags = typeof exclude_tags === "string" ? exclude_tags.trim() : "";
    const requestedInstrumental = make_instrumental === true;
    const isLyricsMode = is_lyrics_mode === true;
    const clientRequestId = typeof client_request_id === "string" ? client_request_id.trim() : "";

    if (!/^[A-Za-z0-9_-]{16,128}$/.test(clientRequestId)) {
      return NextResponse.json(
        { success: false, error: "invalid_client_request_id", creditStatus: "not_charged" },
        { status: 400 },
      );
    }

    // ✅ 4. 检查环境变量
    const kieApiKey = process.env.KIE_API_KEY || process.env.SUNO_API_KEY; // 兼容旧的变量名
    const sunoWebhookUrl = process.env.SUNO_WEBHOOK_URL || process.env.KIE_WEBHOOK_URL || process.env.WEBHOOK_URL;
    const callbackSigningSecret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
    
    if (!kieApiKey) {
      console.error(`❌ [${requestId}] Missing KIE_API_KEY`);
      throw new Error('api_key_missing');
    }
    if (!sunoWebhookUrl) {
      console.error(`❌ [${requestId}] Missing webhook URL (check SUNO_WEBHOOK_URL, KIE_WEBHOOK_URL, or WEBHOOK_URL)`);
      throw new Error('webhook_url_missing');
    }
    if (!callbackSigningSecret) {
      throw new Error("callback_signing_secret_missing");
    }
    let callbackBaseUrl: URL;
    try {
      callbackBaseUrl = new URL(sunoWebhookUrl);
    } catch {
      throw new Error("webhook_url_invalid");
    }
    
    console.log(`🔗 [${requestId}] Webhook URL configured: ${sunoWebhookUrl}`);

    // 模型版本映射：chirp-v3-5 -> V3_5, chirp-v4 -> V4, chirp-auk -> V4_5,
    // chirp-bluejay -> V4_5PLUS, chirp-crow -> V5
    const validationModelMapping: Record<string, string> = {
      "chirp-v3-5": "V3_5",
      "chirp-v4": "V4",
      "chirp-auk": "V4_5",
      "chirp-bluejay": "V4_5PLUS",
      "chirp-crow": "V5",
    };
    const validationKieModel = validationModelMapping[mv || "chirp-v4"] || "V4";
    const validationUseCustomMode = isLyricsMode ? true : !!(normalizedTags || normalizedTitle);
    const validationStyle = normalizedMusicStyle || normalizedTags || (validationUseCustomMode ? "pop" : "");
    const validationTitle = normalizedTitle || (validationUseCustomMode ? "My Song" : "");
    const customPromptMaxChars = (validationKieModel === "V3_5" || validationKieModel === "V4") ? 3000 : 5000;
    const customStyleMaxChars = (validationKieModel === "V3_5" || validationKieModel === "V4") ? 200 : 1000;
    const titleMaxChars = 80;

    if (validationUseCustomMode) {
      if (!requestedInstrumental && !normalizedPrompt) {
        console.log(`❌ [${requestId}] Validation failed: prompt required in custom mode when not instrumental`);
        return NextResponse.json(
          { success: false, error: "prompt_required_in_custom_mode" },
          { status: 400 }
        );
      }

      if (normalizedPrompt && normalizedPrompt.length > customPromptMaxChars) {
        console.log(`❌ [${requestId}] Prompt too long before charging: ${normalizedPrompt.length} > ${customPromptMaxChars}`);
        return NextResponse.json(
          { success: false, error: "prompt_too_long", maxLength: customPromptMaxChars },
          { status: 400 }
        );
      }

      if (validationStyle && validationStyle.length > customStyleMaxChars) {
        console.log(`❌ [${requestId}] Style too long before charging: ${validationStyle.length} > ${customStyleMaxChars}`);
        return NextResponse.json(
          { success: false, error: "style_too_long", maxLength: customStyleMaxChars },
          { status: 400 }
        );
      }

      if (validationTitle && validationTitle.length > titleMaxChars) {
        console.log(`❌ [${requestId}] Title too long before charging: ${validationTitle.length} > ${titleMaxChars}`);
        return NextResponse.json(
          { success: false, error: "title_too_long", maxLength: titleMaxChars },
          { status: 400 }
        );
      }
    } else {
      if (!normalizedPrompt) {
        console.log(`❌ [${requestId}] Validation failed: prompt_required`);
        return NextResponse.json(
          { success: false, error: "prompt_required" },
          { status: 400 }
        );
      }

      if (normalizedPrompt.length > 500) {
        console.log(`❌ [${requestId}] Prompt too long before charging in non-custom mode: ${normalizedPrompt.length} > 500`);
        return NextResponse.json(
          { success: false, error: "prompt_too_long", maxLength: 500 },
          { status: 400 }
        );
      }
    }

    // 部分国家先保持前端 loading，再开始扣积分和调用 KIE
    const user = await findUserByUuid(user_uuid);
    const startDelayMs = getMusicGenerationStartDelayMsByCountry(user?.country_code);
    if (startDelayMs > 0) {
      console.log(`Applying pre-KIE delay: ${startDelayMs}ms for country ${user?.country_code}`);
      await delay(startDelayMs);
    }

    // ✅ 5. 数据库原子预留积分、限制并发并创建幂等请求记录
    const generationId = getUuid();
    const reservation = await reserveMusicGenerationCredits({
      userUuid: user_uuid,
      clientRequestId,
      generationUuid: generationId,
      requiredCredits: CreditsAmount.MusicGenerateCost,
      maxConcurrent: MAX_CONCURRENT_MUSIC_GENERATIONS,
      prompt: normalizedPrompt,
      tags: normalizedTags,
      title: normalizedTitle,
      model: mv || "chirp-v4",
      instrumental: requestedInstrumental,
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
      if (reservation.status === MusicGenerationStatus.SubmissionUnknown) {
        return NextResponse.json(
          {
            success: false,
            error: "submission_unknown",
            creditStatus: "reservation_held",
            generation_id: reservation.generation_id,
          },
          { status: 503 },
        );
      }
      if (reservation.status === MusicGenerationStatus.Failed) {
        return NextResponse.json(
          {
            success: false,
            error: "generation_failed",
            creditStatus: "refunded",
            generation_id: reservation.generation_id,
          },
          { status: 409 },
        );
      }
      return NextResponse.json({
        success: true,
        generation_id: reservation.generation_id,
        status: reservation.status,
        duplicate: true,
        status_endpoint: "/api/music-task-status",
      });
    }

    await updateMusicGeneration(generationId, {
      requested_provider: "kie",
      requested_model: mv || "chirp-v4",
      requested_api_family: "kie-suno",
      actual_provider: "kie",
      actual_model: mv || "chirp-v4",
      actual_api_family: "kie-suno",
      route_stage: 0,
      stage_attempt: 1,
      fallback_status: "not_used",
    });

    // ✅ 6. 调用 KIE API
    // 模型版本映射：chirp-v3-5 -> V3_5, chirp-v4 -> V4, chirp-auk -> V4_5, 
    // chirp-bluejay -> V4_5PLUS, chirp-crow -> V5
    const modelMapping: Record<string, string> = {
      "chirp-v3-5": "V3_5",
      "chirp-v4": "V4",
      "chirp-auk": "V4_5",
      "chirp-bluejay": "V4_5PLUS",
      "chirp-crow": "V5",
    };
    const kieModel = modelMapping[mv || "chirp-v4"] || "V4";
    
    // KIE API 要求：Custom Mode 需要 style 和 title
    // 根据模式决定是否使用 customMode:
    // 1. Lyrics to Music (is_lyrics_mode=true): 必须使用 customMode=true，让 prompt 作为歌词严格演唱
    // 2. Text to Music (is_lyrics_mode=false): 如果有 tags/title 则使用 customMode=true，否则使用 customMode=false
    const useCustomMode = isLyricsMode ? true : !!(normalizedTags || normalizedTitle);
    
    const callbackUrl = new URL(callbackBaseUrl.toString());
    callbackUrl.searchParams.set("generation_id", generationId);
    callbackUrl.searchParams.set("token", await createKieCallbackToken({
      generationId,
      secret: callbackSigningSecret,
    }));
    const kieRequestBody: any = {
      customMode: useCustomMode,
      instrumental: requestedInstrumental,
      model: kieModel,
      callBackUrl: callbackUrl.toString(),
    };

    // 优先使用前端 Music Style 芯片选择的值（两个 tab 共用）
    if (normalizedMusicStyle) {
      kieRequestBody.style = normalizedMusicStyle;
    }

    // prompt 只在有值时才添加（纯音乐且非 customMode 时可能为空）
    if (normalizedPrompt) {
      kieRequestBody.prompt = normalizedPrompt;
    }
    
    // Custom Mode 需要 style 和 title（根据 KIE API 文档要求）
    if (useCustomMode) {
      // style：如果前端的 music_style 已设置则跳过，否则用 tags 或默认值
      if (!kieRequestBody.style) {
        if (normalizedTags) {
          kieRequestBody.style = normalizedTags;
        } else {
          // Custom Mode 下 style 是必需的，使用默认值
          kieRequestBody.style = "pop";
          console.log(`⚠️ [${requestId}] No style provided, using default: pop`);
        }
      }
      
      // title 是必需的，如果没有提供则使用默认值
      if (normalizedTitle) {
        kieRequestBody.title = normalizedTitle;
      } else {
        // Custom Mode 下 title 是必需的，使用默认值
        kieRequestBody.title = "My Song";
        console.log(`⚠️ [${requestId}] No title provided, using default: My Song`);
      }
    }

    // ✅ 高级选项参数（如果提供了就传给KIE API）
    // 注意：KIE API 要求使用驼峰命名，参考文档：https://docs.kie.ai/suno-api/generate-music
    if (vocal_gender && vocal_gender !== "random") {
      kieRequestBody.vocalGender = vocal_gender; // KIE API字段名: vocalGender
    }
    if (normalizedExcludeTags) {
      kieRequestBody.negativeTags = normalizedExcludeTags; // KIE API字段名: negativeTags
    }
    if (style_weight !== undefined && style_weight !== null) {
      kieRequestBody.styleWeight = style_weight; // KIE API字段名: styleWeight
    }
    if (creativity !== undefined && creativity !== null) {
      kieRequestBody.weirdnessConstraint = creativity; // KIE API字段名: weirdnessConstraint (控制创意偏差)
    }
    if (audio_consistency !== undefined && audio_consistency !== null) {
      kieRequestBody.audioWeight = audio_consistency; // KIE API字段名: audioWeight (音频特征权重)
    }

    console.log(`🚀 [${requestId}] Calling KIE API with body:`, JSON.stringify(kieRequestBody, null, 2));

    // KIE API 端点：https://kieai.erweima.ai/api/v1/generate
    const apiBaseUrl = process.env.KIE_API_BASE_URL || "https://kieai.erweima.ai";
    const apiPath = "/api/v1/generate";
    const apiUrl = `${apiBaseUrl}${apiPath}`;
    console.log(`🌐 [${requestId}] KIE API URL: ${apiUrl}`);

    // 创建类 POST 绝不自动重试。网络异常或 5xx 的提交结果不明确，保留预留积分等待对账。
    let response: Response;
    try {
      response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
          "Authorization": `Bearer ${kieApiKey}`,
        },
        body: JSON.stringify(kieRequestBody),
      });
    } catch (error) {
      await markSubmissionUnknown(generationId);
      const failure = classifyKieFailure({ kind: "request_failed" });
      await recordMusicGenerationDiagnostic({
        event_type: failure.eventType,
        request_id: requestId,
        user_uuid,
        provider: "kie",
        error_key: failure.errorKey,
        generation_id: generationId,
        error_message: error instanceof Error ? error.message : "KIE submission outcome unknown",
        metadata: { apiUrl, model: kieModel },
      });
      return submissionUnknownResponse(failure);
    }

    if (response.status >= 500) {
      await markSubmissionUnknown(generationId);
      const failure = classifyKieFailure({ httpStatus: response.status });
      return submissionUnknownResponse(failure);
    }

    console.log(`📥 [${requestId}] KIE API response status: ${response.status}`);
    const contentType = response.headers.get("content-type") || "";
    console.log(`📋 [${requestId}] Response content-type: ${contentType}`);

    // ✅ 7. 读取响应内容（先读文本，判断是否为 JSON）
    const responseText = await response.text();
    console.log(`📄 [${requestId}] Response body (first 500 chars):`, responseText.substring(0, 500));

    // 明确的非 2xx 拒绝可以安全退款；2xx 但响应异常则保留预留等待回调对账。
    if (!response.ok) {
      console.error(`❌ [${requestId}] KIE API error: ${response.status} - ${responseText.substring(0, 200)}`);
      const failure = classifyKieFailure({
        httpStatus: response.status,
        message: responseText,
      });
      const refunded = await refundGenerationCredits({
        user_uuid,
        generationId,
        requestId,
        reason: failure.errorKey,
        httpStatus: response.status,
        metadata: { apiUrl, model: kieModel, responsePreview: responseText.substring(0, 500) },
      });
      await recordMusicGenerationDiagnostic({
        event_type: failure.eventType,
        request_id: requestId,
        user_uuid,
        provider: "kie",
        http_status: response.status,
        error_key: failure.errorKey,
        error_message: responseText.substring(0, 500),
        metadata: { apiUrl, model: kieModel },
      });
      return providerFailureResponse(failure, refunded ? "refunded" : "reservation_held");
    }

    // ✅ 检查响应是否为 JSON 格式
    let kieResponse;
    try {
      // 检查响应是否为 HTML（常见情况：API 返回文档页面而不是实际响应）
      const trimmedResponse = responseText.trim();
      if (trimmedResponse.startsWith('<!DOCTYPE') || trimmedResponse.startsWith('<html') || trimmedResponse.includes('<html')) {
        console.error(`❌ [${requestId}] API returned HTML instead of JSON. This usually means:`);
        console.error(`   1. API endpoint might be incorrect: ${apiUrl}`);
        console.error(`   2. API Key might be invalid or not activated`);
        console.error(`   Please check: https://docs.kie.ai/suno-api/generate-music`);
        console.error(`   Response preview:`, trimmedResponse.substring(0, 200));
        const failure = classifyKieFailure({ kind: "bad_response", message: trimmedResponse });
        await markSubmissionUnknown(generationId);
        await recordMusicGenerationDiagnostic({
          event_type: failure.eventType,
          request_id: requestId,
          user_uuid,
          provider: "kie",
          http_status: response.status,
          error_key: failure.errorKey,
          error_message: "KIE API returned HTML instead of JSON",
          metadata: { apiUrl, model: kieModel, responsePreview: trimmedResponse.substring(0, 500) },
        });
        return submissionUnknownResponse(failure);
      }
      
      // 尝试解析 JSON
      if (!trimmedResponse.startsWith('{') && !trimmedResponse.startsWith('[')) {
        throw new Error("Response is not JSON format");
      }
      kieResponse = JSON.parse(responseText);
    } catch (parseError) {
      console.error(`❌ [${requestId}] Failed to parse JSON response. Response might be invalid JSON.`);
      console.error(`❌ [${requestId}] Parse error:`, parseError instanceof Error ? parseError.message : String(parseError));
      console.error(`❌ [${requestId}] Response content:`, responseText.substring(0, 500));
      const failure = classifyKieFailure({ kind: "bad_response", message: responseText });
      await markSubmissionUnknown(generationId);
      await recordMusicGenerationDiagnostic({
        event_type: failure.eventType,
        request_id: requestId,
        user_uuid,
        provider: "kie",
        http_status: response.status,
        error_key: failure.errorKey,
        ...normalizeMusicGenerationError(parseError),
        metadata: { apiUrl, model: kieModel, responsePreview: responseText.substring(0, 500) },
      });
      return submissionUnknownResponse(failure);
    }
    
    console.log(`📦 [${requestId}] KIE API response data:`, JSON.stringify(kieResponse, null, 2));

    // ✅ 8. 验证响应格式（KIE API: { "code": 200, "msg": "success", "data": { "taskId": "..." } }）
    // 检查必需的 code 字段
    if (!kieResponse.hasOwnProperty('code')) {
      console.error(`❌ [${requestId}] Missing 'code' field in API response:`, kieResponse);
      const failure = classifyKieFailure({ kind: "bad_response" });
      await markSubmissionUnknown(generationId);
      await recordMusicGenerationDiagnostic({
        event_type: failure.eventType,
        request_id: requestId,
        user_uuid,
        provider: "kie",
        http_status: response.status,
        error_key: failure.errorKey,
        error_message: "KIE response missing code field",
        metadata: { apiUrl, model: kieModel, response: kieResponse },
      });
      return submissionUnknownResponse(failure);
    }

    // 检查 code 是否为 200
    if (kieResponse.code !== 200) {
      const errorMsg = kieResponse.msg || 'unknown error';
      console.error(`❌ [${requestId}] API returned error code: ${kieResponse.code}, message: ${errorMsg}`);
      const numericCode = Number(kieResponse.code);
      const failure = classifyKieFailure({
        code: Number.isFinite(numericCode) ? numericCode : undefined,
        httpStatus: response.status,
        message: errorMsg,
      });
      const refunded = await refundGenerationCredits({
        user_uuid,
        generationId,
        requestId,
        reason: failure.errorKey,
        providerCode: kieResponse.code,
        httpStatus: response.status,
        metadata: { apiUrl, model: kieModel, providerMessage: errorMsg },
      });
      await recordMusicGenerationDiagnostic({
        event_type: failure.eventType,
        request_id: requestId,
        user_uuid,
        provider: "kie",
        provider_code: kieResponse.code,
        http_status: response.status,
        error_key: failure.errorKey,
        error_message: errorMsg,
        metadata: { apiUrl, model: kieModel, response: kieResponse },
      });
      return providerFailureResponse(failure, refunded ? "refunded" : "reservation_held");
    }

    // ✅ 9. 提取 task_id（KIE API: data.taskId）
    if (!kieResponse.hasOwnProperty('data') || !kieResponse.data || !kieResponse.data.taskId) {
      console.error(`❌ [${requestId}] Missing 'data.taskId' field in API response:`, kieResponse);
      const failure = classifyKieFailure({ kind: "missing_task" });
      await markSubmissionUnknown(generationId);
      await recordMusicGenerationDiagnostic({
        event_type: failure.eventType,
        request_id: requestId,
        user_uuid,
        provider: "kie",
        provider_code: kieResponse.code,
        http_status: response.status,
        error_key: failure.errorKey,
        error_message: "KIE response missing data.taskId",
        metadata: { apiUrl, model: kieModel, response: kieResponse },
      });
      return submissionUnknownResponse(failure);
    }

    const sunoTaskId = kieResponse.data.taskId; // KIE API 返回 { data: { taskId: "..." } }
    if (!sunoTaskId || typeof sunoTaskId !== 'string') {
      console.error(`❌ [${requestId}] Invalid taskId format. Expected string, got:`, typeof sunoTaskId, kieResponse.data);
      const failure = classifyKieFailure({ kind: "missing_task" });
      await markSubmissionUnknown(generationId);
      await recordMusicGenerationDiagnostic({
        event_type: failure.eventType,
        request_id: requestId,
        user_uuid,
        provider: "kie",
        provider_code: kieResponse.code,
        http_status: response.status,
        error_key: failure.errorKey,
        error_message: "KIE response returned invalid taskId",
        metadata: { apiUrl, model: kieModel, taskIdType: typeof sunoTaskId },
      });
      return submissionUnknownResponse(failure);
    }
    
    console.log(`✅ [${requestId}] Got taskId: ${sunoTaskId}`);

    // ✅ 10. 只允许 pending_submission -> processing 一次迁移
    const submitted = await transitionMusicGenerationStatus({
      uuid: generationId,
      from: [MusicGenerationStatus.PendingSubmission],
      to: MusicGenerationStatus.Processing,
      updates: {
        suno_task_id: sunoTaskId,
        active_external_task_id: sunoTaskId,
        actual_provider: "kie",
        actual_model: kieModel,
        actual_api_family: "kie-suno",
      },
    });
    if (!submitted) {
      throw new Error("generation_submission_state_conflict");
    }

    const duration = Date.now() - startTime;
    console.log(`🎉 [${requestId}] ===== Music Generation Request Completed in ${duration}ms =====`);

    // ✅ 11. 返回 generation_id（前端轮询用）
    return NextResponse.json({
      success: true,
      generation_id: generationId,
      status_endpoint: "/api/music-task-status",
    });

  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`❌ [${requestId}] ===== Music Generation Failed in ${duration}ms =====`);
    console.error(`❌ [${requestId}] Error:`, error);
    console.error(`❌ [${requestId}] Stack:`, error instanceof Error ? error.stack : 'No stack trace');
    
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error && error.message.includes('_') ? error.message : "generation_failed",
        details: error instanceof Error ? error.message : "unknown_error",
      },
      { status: 500 }
    );
  }
}
