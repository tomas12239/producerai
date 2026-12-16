import { NextRequest, NextResponse } from "next/server";
import {
  findMusicGenerationBySunoTaskId,
  findMusicGenerationByUuid,
  updateMusicGeneration,
  transitionMusicGenerationStatus,
  MusicGenerationStatus
} from "@/models/music-generation";
import { getUuid } from "@/lib/hash";
import { MusicTrack } from "@/types/music-generation";
import { copyUrlToMediaStorage, waitUntilMediaWork } from "@/lib/r2-media-storage";
import { refundMusicGenerationCreditsOnce } from "@/services/music-generation-credits";
import { verifyKieCallbackToken } from "@/lib/kie-callback-token";


/**
 * KIE API 音乐生成 Webhook 处理
 * 
 * KIE API 回调格式：
 * {
 *   "code": 200,
 *   "msg": "All generated successfully.",
 *   "data": {
 *     "callbackType": "complete",  // "text" | "first" | "complete" | "error"
 *     "task_id": "2fac****9f72",
 *     "data": [
 *       {
 *         "id": "...",
 *         "audio_url": "https://...",
 *         "stream_audio_url": "https://...",
 *         "image_url": "https://...",
 *         "prompt": "...",
 *         "model_name": "chirp-v3-5",
 *         "title": "...",
 *         "tags": "...",
 *         "createTime": "...",
 *         "duration": 198.44
 *       }
 *     ]
 *   }
 * }
 */
export async function POST(req: NextRequest) {
  const requestId = `webhook-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  console.log(`🔔 [${requestId}] ===== KIE Music Webhook Received =====`);
  
  try {
    const callbackUrl = new URL(req.url);
    const callbackGenerationId = callbackUrl.searchParams.get("generation_id");
    const callbackToken = callbackUrl.searchParams.get("token");
    const verification = await verifyKieCallbackToken({
      generationId: callbackGenerationId,
      token: callbackToken,
      secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET,
    });
    if (!verification.valid) {
      console.warn(`KIE webhook rejected: ${verification.reason}`);
      return NextResponse.json(
        { success: false, error: verification.reason },
        { status: verification.reason === "missing_secret" ? 503 : 401 },
      );
    }

    const body = await req.json();

    // ✅ 1. 解析 KIE 回调数据
    const callbackCode = body.code; // 200=成功, 501=失败, 其他错误码
    const callbackMsg = body.msg || "";
    const callbackData = body.data || {};
    const task_id = callbackData.task_id;
    const callbackType = callbackData.callbackType; // "text" | "first" | "complete" | "error"
    const task_data = callbackData.data || []; // 音乐数据数组（成功时）

    console.log(`📝 [${requestId}] Parsed data: task_id=${task_id}, code=${callbackCode}, callbackType=${callbackType}`);

    if (!task_id) {
      console.log(`❌ [${requestId}] Missing task_id in webhook payload`);
      return NextResponse.json(
        { success: false, error: "missing_task_id" },
        { status: 400 }
      );
    }

    // ✅ 2. 查找数据库记录
    console.log(`💾 [${requestId}] Looking up database record for task_id: ${task_id}`);
    let record = await findMusicGenerationBySunoTaskId(task_id);
    if (!record) {
      const pendingRecord = callbackGenerationId
        ? await findMusicGenerationByUuid(callbackGenerationId)
        : undefined;
      if (pendingRecord && !pendingRecord.suno_task_id) {
        const bound = await transitionMusicGenerationStatus({
          uuid: pendingRecord.uuid,
          from: [
            MusicGenerationStatus.PendingSubmission,
            MusicGenerationStatus.SubmissionUnknown,
          ],
          to: MusicGenerationStatus.Processing,
          updates: { suno_task_id: task_id },
        });
        if (bound) record = { ...pendingRecord, suno_task_id: task_id, status: MusicGenerationStatus.Processing };
      }
    }
    if (!record) {
      console.error(`❌ [${requestId}] Record not found for task_id: ${task_id}`);
      return NextResponse.json(
        { success: false, error: "record_not_found" },
        { status: 404 }
      );
    }
    if (record.uuid !== callbackGenerationId) {
      return NextResponse.json(
        { success: false, error: "callback_task_mismatch" },
        { status: 401 },
      );
    }

    console.log(`✅ [${requestId}] Record found: ${record.uuid}`);

    // ✅ 3. 处理不同回调类型
    // - "text": 文本生成完成（不处理，等待 complete）
    // - "first": 第一首音乐完成（不处理，等待 complete）
    // - "complete": 所有音乐生成完成（最终结果）
    // - "error": 生成失败
    
    // 只处理 "complete" 类型的回调（最终结果）
    if (callbackType === 'complete' && callbackCode === 200 && task_data && task_data.length > 0) {
      if (record.status !== MusicGenerationStatus.Processing) {
        return NextResponse.json({ success: true, duplicate: true });
      }
      const claimed = await transitionMusicGenerationStatus({
        uuid: record.uuid,
        from: [MusicGenerationStatus.Processing],
        to: MusicGenerationStatus.Finalizing,
      });
      if (!claimed) return NextResponse.json({ success: true, duplicate: true });

      await waitUntilMediaWork((async () => {
      console.log(`✅ [${requestId}] Processing COMPLETE webhook (${task_data.length} tracks generated)`);
      try {
        // 转换所有音乐结果为标准格式
        const musicTracks: MusicTrack[] = task_data.map((track: any) => ({
          id: track.id || getUuid(),
          title: track.title || record.title || track.prompt?.substring(0, 50),
          audio_url: track.audio_url,
          duration: track.duration,
          prompt: track.prompt || record.prompt,
          tags: track.tags || record.tags,
          metadata: track.metadata || {}
        }));

        // 取第一个作为主要结果（保持向后兼容）
        const firstMusic = musicTracks[0];
        const musicUrl = firstMusic.audio_url;

        if (!musicUrl) {
          console.log(`⚠️ [${requestId}] No audio_url in data, marking as completed anyway`);
          await updateMusicGeneration(record.uuid, {
            music_tracks: musicTracks,
          });
          await transitionMusicGenerationStatus({
            uuid: record.uuid,
            from: [MusicGenerationStatus.Finalizing],
            to: MusicGenerationStatus.Completed,
          });
          return;
        }

        console.log(`🎵 [${requestId}] Primary Music URL: ${musicUrl}`);
        console.log(`🎵 [${requestId}] Primary Duration: ${firstMusic.duration}s`);
        console.log(`🎵 [${requestId}] Total tracks: ${musicTracks.length}`);

        // 下载并上传所有音乐文件
        console.log(`📥 [${requestId}] ===== Processing All Music Tracks =====`);
        const processedTracks: MusicTrack[] = [];

        for (let i = 0; i < musicTracks.length; i++) {
          const track = musicTracks[i];
          console.log(`📥 [${requestId}] Processing track ${i + 1}/${musicTracks.length}: ${track.title || 'Untitled'}`);

          try {
            const sourceExt = new URL(track.audio_url).pathname.split(".").pop()?.toLowerCase();
            const fileExt = sourceExt && ["mp3", "wav", "m4a", "mp4", "aac", "ogg"].includes(sourceExt)
              ? sourceExt
              : "mp3";
            const r2Key = `generated-music/${record.user_uuid}/${track.id}.${fileExt}`;
            const uploadResult = await copyUrlToMediaStorage({
              sourceUrl: track.audio_url,
              key: r2Key,
              fallbackContentType: fileExt === "wav" ? "audio/wav" : "audio/mpeg",
              timeout: 30000,
            });

            // 更新track的URL
            const processedTrack: MusicTrack = {
              ...track,
              audio_url: uploadResult.url,
              metadata: {
                ...track.metadata,
                original_url: track.audio_url,
                r2_key: r2Key,
                file_size: uploadResult.contentLength,
                content_type: uploadResult.contentType,
                uploaded_to_r2: true,
                r2_binding: uploadResult.uploadedToR2Binding,
              }
            };

            processedTracks.push(processedTrack);
            console.log(`✅ [${requestId}] Track ${i + 1} processed successfully`);

          } catch (error) {
            console.error(`❌ [${requestId}] Failed to copy track ${i + 1} to R2, using source URL:`, error);
            processedTracks.push({
              ...track,
              metadata: {
                ...track.metadata,
                original_url: track.audio_url,
                uploaded_to_r2: false,
                r2_error: error instanceof Error ? error.message : "unknown_error",
              },
            });
          }
        }

        // 确保至少有一个成功的track
        if (processedTracks.length === 0) {
          console.error(`❌ [${requestId}] No tracks were successfully processed`);
          throw new Error("no_tracks_processed");
        }

        // 使用第一个成功处理的track作为主要结果
        const primaryTrack = processedTracks[0];

        // 更新数据库
        console.log(`💾 [${requestId}] ===== Database Update Started =====`);
        console.log(`💾 [${requestId}] Record UUID: ${record.uuid}`);
        console.log(`💾 [${requestId}] Status: Processing -> Completed`);
        console.log(`💾 [${requestId}] Primary URL: ${primaryTrack.audio_url}`);
        console.log(`💾 [${requestId}] Primary Duration: ${primaryTrack.duration}s`);
        console.log(`💾 [${requestId}] Total tracks saved: ${processedTracks.length}`);

        await updateMusicGeneration(record.uuid, {
          generated_music_url: primaryTrack.audio_url,
          original_music_url: primaryTrack.metadata?.original_url,
          duration: primaryTrack.duration,
          music_tracks: processedTracks,
          ...(record.fallback_status === "active" ? { fallback_status: "completed" } : {}),
        });
        await transitionMusicGenerationStatus({
          uuid: record.uuid,
          from: [MusicGenerationStatus.Finalizing],
          to: MusicGenerationStatus.Completed,
        });

        console.log(`✅ [${requestId}] ===== Database Updated Successfully =====`);

        console.log(`🎉 [${requestId}] Successfully processed ${processedTracks.length} tracks for task_id: ${task_id}`);
        return;

      } catch (error) {
        console.error(`⚠️ [${requestId}] Error processing complete webhook:`, error);
        // 降级方案：使用原始URL
        console.log(`⚠️ [${requestId}] Using fallback: original URL`);
        const fallbackUrl = task_data[0]?.audio_url || "";
        await updateMusicGeneration(record.uuid, {
          generated_music_url: fallbackUrl,
          original_music_url: fallbackUrl,
        });
        await transitionMusicGenerationStatus({
          uuid: record.uuid,
          from: [MusicGenerationStatus.Finalizing],
          to: MusicGenerationStatus.Completed,
        });
        return;
      }
      })().catch(async (error) => {
        console.error(`Background webhook finalization failed for ${record.uuid}:`, error);
        await transitionMusicGenerationStatus({
          uuid: record.uuid,
          from: [MusicGenerationStatus.Finalizing],
          to: MusicGenerationStatus.Processing,
          updates: { error_message: "media_finalization_failed" },
        });
      }));
      return NextResponse.json({ success: true, accepted: true });
    }

    // ✅ 4. 处理中间状态（text/first）- 只记录日志，不更新数据库
    if (callbackType === 'text' || callbackType === 'first') {
      console.log(`⏳ [${requestId}] Processing ${callbackType.toUpperCase()} callback - waiting for complete`);
      // 不更新数据库状态，等待 complete 回调
      return NextResponse.json({ success: true });
    }

    // ✅ 5. 处理失败状态（error 或 code != 200）
    if (callbackType === 'error' || callbackCode !== 200) {
      console.log(`❌ [${requestId}] Processing FAILED webhook - Code: ${callbackCode}, Type: ${callbackType}`);
      
      const errorMsg = callbackMsg || "generation_failed";
      const refund = await refundMusicGenerationCreditsOnce({
        generationUuid: record.uuid,
        userUuid: record.user_uuid,
        errorMessage: errorMsg,
      });
      if (record.fallback_status === "active") {
        await updateMusicGeneration(record.uuid, {
          fallback_status: "failed",
          fallback_reason: errorMsg,
        });
      }
      return NextResponse.json({ success: true, refund: refund.result });
    }

    // 其他状态（未知的 callbackType）
    console.log(`⚠️ [${requestId}] Unknown callback type: ${callbackType}, code: ${callbackCode}`);
    // 返回成功，避免重复回调
    return NextResponse.json({ success: true });

  } catch (error) {
    console.error(`❌ [${requestId}] ===== Webhook Processing Failed =====`);
    console.error(`❌ [${requestId}] Error:`, error);
    console.error(`❌ [${requestId}] Stack:`, error instanceof Error ? error.stack : 'No stack trace');
    
    return NextResponse.json(
      {
        success: false,
        error: "webhook_processing_failed",
        details: error instanceof Error ? error.message : "unknown_error",
      },
      { status: 500 }
    );
  }
}
