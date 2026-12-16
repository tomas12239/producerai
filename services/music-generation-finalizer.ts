import { getUuid } from "@/lib/hash";
import { copyUrlToMediaStorage } from "@/lib/r2-media-storage";
import { claimMusicProviderAttempt, MusicGenerationStatus, transitionMusicGenerationStatus, updateMusicGeneration } from "@/models/music-generation";
import type { MusicGeneration, MusicTrack } from "@/types/music-generation";

export async function finalizeRunwareMusic(input: {
  record: MusicGeneration;
  taskUUID: string;
  audioURL: string;
  audioUUID?: string;
  duration?: number;
  cost?: number;
}) {
  const claimed = await claimMusicProviderAttempt({
    uuid: input.record.uuid,
    externalTaskId: input.taskUUID,
    fromStatuses: [MusicGenerationStatus.PendingSubmission, MusicGenerationStatus.Processing, MusicGenerationStatus.SubmissionUnknown],
    updates: { status: MusicGenerationStatus.Finalizing, provider_cost_usd: input.cost },
  });
  if (!claimed) return { duplicate: true };
  try {
    const source: MusicTrack = {
      id: input.audioUUID || getUuid(), title: input.record.title,
      audio_url: input.audioURL, duration: input.duration,
      prompt: input.record.prompt, tags: input.record.tags,
      metadata: { provider: "runware", task_uuid: input.taskUUID },
    };
    let track = source;
    try {
      const result = await copyUrlToMediaStorage({
        sourceUrl: source.audio_url,
        key: `generated-music/${input.record.user_uuid}/${source.id}.mp3`,
        fallbackContentType: "audio/mpeg", timeout: 45000,
      });
      track = { ...source, audio_url: result.url, metadata: {
        ...source.metadata, original_url: source.audio_url, r2_key: result.key,
        file_size: result.contentLength, content_type: result.contentType,
        uploaded_to_r2: true, r2_binding: result.uploadedToR2Binding,
      } };
    } catch (error) {
      track = { ...source, metadata: { ...source.metadata, original_url: source.audio_url,
        uploaded_to_r2: false, r2_error: error instanceof Error ? error.message : "unknown_error" } };
    }
    await updateMusicGeneration(input.record.uuid, {
      generated_music_url: track.audio_url,
      original_music_url: source.audio_url,
      duration: track.duration,
      music_tracks: [track],
      provider_cost_usd: input.cost,
      ...(input.record.route_stage === 1 ? { fallback_status: "completed" } : {}),
    });
    await transitionMusicGenerationStatus({
      uuid: input.record.uuid, from: [MusicGenerationStatus.Finalizing], to: MusicGenerationStatus.Completed,
    });
    return { duplicate: false };
  } catch (error) {
    await transitionMusicGenerationStatus({
      uuid: input.record.uuid,
      from: [MusicGenerationStatus.Finalizing],
      to: MusicGenerationStatus.Processing,
      updates: { error_message: "media_finalization_failed" },
    }).catch((recoveryError) => {
      console.error(`Failed to recover Runware finalizing state for ${input.record.uuid}`, recoveryError);
    });
    throw error;
  }
}
