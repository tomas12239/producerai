import { NextRequest, NextResponse } from "next/server";
import {
  findMusicGenerationByUuid,
  updateMusicGeneration,
  transitionMusicGenerationStatus,
  MusicGenerationStatus
} from "@/models/music-generation";
import { fetchWithTimeout } from "@/lib/fetch-with-timeout";
import { getUuid } from "@/lib/hash";
import { copyUrlToMediaStorage, waitUntilMediaWork } from "@/lib/r2-media-storage";
import { MusicTrack } from "@/types/music-generation";
import { getUserUuid } from "@/services/user";
import { refundMusicGenerationCreditsOnce } from "@/services/music-generation-credits";

const kieFallbackPollCache = new Map<string, number>();
const KIE_FALLBACK_MIN_INTERVAL_MS = 30000;

// Webhook 兜底：轻量查询 KIE API 状态（优先 /api/v1/generate/record-info，再兜底 /api/v1/jobs/recordInfo）
async function queryKieStatus(sunoTaskId: string, recordUuid: string, userUuid: string | null) {
  const kieApiKey = process.env.KIE_API_KEY || process.env.SUNO_API_KEY;
  if (!kieApiKey || !userUuid) return;
  const apiBaseUrl = (process.env.KIE_API_BASE_URL || "https://kieai.erweima.ai").replace(/\/$/, "");

  let rawTracks: any[] = [];
  let failedReason = "";

  // 1. Try Suno/KIE music record-info endpoint first (works for generate, upload-extend, upload-cover)
  try {
    const genRes = await fetchWithTimeout(
      `${apiBaseUrl}/api/v1/generate/record-info?taskId=${encodeURIComponent(sunoTaskId)}`,
      { headers: { Authorization: `Bearer ${kieApiKey}`, Accept: "application/json" }, timeout: 10000 }
    );
    if (genRes.ok) {
      const genData = await genRes.json();
      if (genData?.code === 200 && genData?.data) {
        const status = String(genData.data.status || "").toUpperCase();
        if (status === "SUCCESS") {
          const sunoData = genData.data.response?.sunoData;
          if (Array.isArray(sunoData) && sunoData.length > 0) {
            rawTracks = sunoData;
          }
        } else if (["CREATE_TASK_FAILED", "GENERATE_AUDIO_FAILED", "CALLBACK_EXCEPTION", "SENSITIVE_WORD_ERROR"].includes(status)) {
          failedReason = String(genData.data.errorMessage || status.toLowerCase());
        }
      }
    }
  } catch {
    // Fall through to legacy jobs/recordInfo check
  }

  // 2. Fallback to /api/v1/jobs/recordInfo if not yet resolved
  if (rawTracks.length === 0 && !failedReason) {
    const response = await fetchWithTimeout(
      `${apiBaseUrl}/api/v1/jobs/recordInfo?taskId=${encodeURIComponent(sunoTaskId)}`,
      { headers: { Authorization: `Bearer ${kieApiKey}` }, timeout: 10000 }
    );
    if (response.ok) {
      const kieData = await response.json();
      if (kieData?.code === 200 && kieData?.data) {
        const { state, resultJson, failMsg } = kieData.data;
        if (state === "success" && resultJson) {
          let parsedResult: any;
          try {
            parsedResult = typeof resultJson === "string" ? JSON.parse(resultJson) : resultJson;
          } catch {
            parsedResult = null;
          }
          rawTracks = Array.isArray(parsedResult)
            ? parsedResult
            : Array.isArray(parsedResult?.data)
              ? parsedResult.data
              : Array.isArray(parsedResult?.result)
                ? parsedResult.result
                : [];
        } else if (state === "failed") {
          failedReason = failMsg || "generation_failed";
        }
      }
    }
  }

  if (failedReason) {
    await refundMusicGenerationCreditsOnce({
      generationUuid: recordUuid,
      userUuid,
      errorMessage: failedReason,
    });
    return;
  }

  if (rawTracks.length === 0) return;

  const musicTracks: MusicTrack[] = rawTracks
    .map((track: any) => ({
      id: track.id || getUuid(),
      title: track.title || track.prompt?.substring?.(0, 50),
      audio_url: track.audio_url || track.audioUrl || track.sourceAudioUrl || track.url,
      duration: track.duration,
      prompt: track.prompt,
      tags: track.tags,
      metadata: track.metadata || {},
    }))
    .filter((track: MusicTrack) => !!track.audio_url);

  if (musicTracks.length === 0) return;

  const primaryTrack = musicTracks[0];
  await updateMusicGeneration(recordUuid, {
    generated_music_url: primaryTrack.audio_url,
    original_music_url: primaryTrack.audio_url,
    duration: primaryTrack.duration,
    music_tracks: musicTracks,
  });
  await transitionMusicGenerationStatus({
    uuid: recordUuid,
    from: [MusicGenerationStatus.Processing],
    to: MusicGenerationStatus.Completed,
  });

  await waitUntilMediaWork(
    Promise.all(
      musicTracks.map(async (track) => {
        const sourceExt = new URL(track.audio_url).pathname.split(".").pop()?.toLowerCase();
        const fileExt = sourceExt && ["mp3", "wav", "m4a", "mp4", "aac", "ogg"].includes(sourceExt)
          ? sourceExt
          : "mp3";
        const key = `generated-music/${userUuid}/${track.id}.${fileExt}`;
        return copyUrlToMediaStorage({
          sourceUrl: track.audio_url,
          key,
          fallbackContentType: fileExt === "wav" ? "audio/wav" : "audio/mpeg",
          timeout: 30000,
        }).then((uploadResult) => ({
          ...track,
          audio_url: uploadResult.url,
          metadata: {
            ...track.metadata,
            original_url: track.audio_url,
            r2_key: uploadResult.key,
            file_size: uploadResult.contentLength,
            content_type: uploadResult.contentType,
            uploaded_to_r2: true,
            r2_binding: uploadResult.uploadedToR2Binding,
          },
        })).catch((error) => ({
          ...track,
          metadata: {
            ...track.metadata,
            original_url: track.audio_url,
            uploaded_to_r2: false,
            r2_error: error instanceof Error ? error.message : "unknown_error",
          },
        }));
      })
    ).then(async (processedTracks) => {
      const processedPrimary = processedTracks[0];
      await updateMusicGeneration(recordUuid, {
        generated_music_url: processedPrimary.audio_url,
        original_music_url: processedPrimary.metadata?.original_url || processedPrimary.audio_url,
        duration: processedPrimary.duration,
        music_tracks: processedTracks,
      });
    })
  );
}

function shouldQueryKieFallback(taskId: string) {
  const now = Date.now();
  const lastPolledAt = kieFallbackPollCache.get(taskId) || 0;
  if (now - lastPolledAt < KIE_FALLBACK_MIN_INTERVAL_MS) {
    return false;
  }
  kieFallbackPollCache.set(taskId, now);
  return true;
}

export async function GET(req: NextRequest) {
  const requestId = `status-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  console.log(`🔍 [${requestId}] ===== Task Status Query Started =====`);
  req.signal.addEventListener('abort', () => {
    console.log(`[${requestId}] Client disconnected`);
  });
  
  try {
    const userUuid = await getUserUuid();
    if (!userUuid) {
      return NextResponse.json(
        { success: false, error: "sign_in_required" },
        { status: 401 },
      );
    }

    // ✅ 1. 解析参数
    const { searchParams } = new URL(req.url);
    const generationId = searchParams.get("generation_id");

    console.log(`📝 [${requestId}] Query params: generation_id=${generationId}`);

    if (!generationId) {
      console.log(`❌ [${requestId}] Missing generation_id parameter`);
      return NextResponse.json(
        { success: false, error: "missing_generation_id" },
        { status: 400 }
      );
    }

    // ✅ 2. 查询数据库
    console.log(`💾 [${requestId}] Querying database for generation_id: ${generationId}`);
    const record = await findMusicGenerationByUuid(generationId);
    
    if (!record) {
      console.log(`❌ [${requestId}] Record not found in database`);
      return NextResponse.json(
        { success: false, error: "record_not_found" },
        { status: 404 }
      );
    }

    if (record.user_uuid !== userUuid) {
      return NextResponse.json(
        { success: false, error: "record_not_found" },
        { status: 404 },
      );
    }

    if (record.actual_provider === "runware") {
      const target = new URL("/api/music-task-status-runware", req.url);
      target.searchParams.set("generation_id", generationId);
      return NextResponse.redirect(target, 307);
    }

    console.log(`✅ [${requestId}] Record found - Status: ${record.status}, Task ID: ${record.suno_task_id}`);

    // ✅ 3. 如果还在处理中，轻量查询 KIE API 状态（作为 webhook 兜底，不下载文件）
    if (
      record.status === MusicGenerationStatus.Processing &&
      record.suno_task_id &&
      shouldQueryKieFallback(record.suno_task_id)
    ) {
      await waitUntilMediaWork(
        queryKieStatus(record.suno_task_id, record.uuid, record.user_uuid).catch(err =>
          console.log(`⚠️ [${requestId}] KIE status query failed (non-critical):`, err)
        )
      );
    }

    // ✅ 4. 返回最新状态
    console.log(`🎉 [${requestId}] ===== Returning status: ${record.status} =====`);
    console.log(`🎵 [${requestId}] Music tracks count: ${record.music_tracks?.length || 0}`);

    return NextResponse.json({
      success: true,
      data: {
        generation_id: record.uuid,
        task_id: record.suno_task_id,
        status: record.status,
        generated_music_url: record.generated_music_url,
        original_music_url: record.original_music_url,
        error_message: record.error_message,
        duration: record.duration,
        created_at: record.created_at,
        updated_at: record.updated_at,
        provider: record.actual_provider || "kie",
        model: record.actual_model || record.model,
        fallback_status: record.fallback_status,
        music_tracks: record.music_tracks || [], // 添加音乐轨道数据
      },
    });

  } catch (error) {
    console.error(`❌ [${requestId}] ===== Task Status Query Failed =====`);
    console.error(`❌ [${requestId}] Error:`, error);
    console.error(`❌ [${requestId}] Stack:`, error instanceof Error ? error.stack : 'No stack trace');
    
    return NextResponse.json(
      {
        success: false,
        error: "query_failed",
        details: error instanceof Error ? error.message : "unknown_error",
      },
      { status: 500 }
    );
  }
}
