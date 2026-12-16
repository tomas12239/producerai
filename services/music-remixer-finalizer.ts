import { getUuid } from "@/lib/hash";
import { copyUrlToMediaStorage } from "@/lib/r2-media-storage";
import {
  completeMusicRemixer,
  transitionMusicRemixer,
  type MusicRemixerRecord,
  type MusicRemixerTrack,
} from "@/models/music-remixer";
import { refundMusicGenerationCreditsOnce } from "@/services/music-generation-credits";

const MAX_GENERATED_AUDIO_BYTES = 10 * 1024 * 1024;
const MAX_GENERATED_AUDIO_SECONDS = 8 * 60;

function normalizeTrack(track: any, record: MusicRemixerRecord): MusicRemixerTrack | null {
  const audioUrl = track?.audio_url || track?.audioUrl || track?.url;
  if (!audioUrl || typeof audioUrl !== "string") return null;
  return {
    id: String(track.id || getUuid()),
    title: track.title || "AI Music Remix",
    audio_url: audioUrl,
    duration: Number.isFinite(Number(track.duration)) ? Number(track.duration) : undefined,
    prompt: track.prompt || record.prompt,
    tags: track.tags,
    metadata: track.metadata || {},
  };
}

export async function failMusicRemixer(record: MusicRemixerRecord, errorMessage: string) {
  return refundMusicGenerationCreditsOnce({
    generationUuid: record.uuid,
    userUuid: record.user_uuid,
    errorMessage: errorMessage || "generation_failed",
  });
}

export async function finalizeMusicRemixer(record: MusicRemixerRecord, rawTracks: any[]) {
  if (["completed", "finalizing"].includes(record.status)) return { duplicate: true };
  const tracks = (Array.isArray(rawTracks) ? rawTracks : [])
    .map((track) => normalizeTrack(track, record))
    .filter((track): track is MusicRemixerTrack => Boolean(track));
  if (tracks.length === 0) {
    await failMusicRemixer(record, "provider_missing_audio");
    return { failed: true };
  }
  const durationSafeTracks = tracks.filter((track) => track.duration === undefined || (track.duration > 0 && track.duration < MAX_GENERATED_AUDIO_SECONDS));
  if (durationSafeTracks.length === 0) {
    await failMusicRemixer(record, "generated_audio_too_long");
    return { failed: true };
  }
  const claimed = await transitionMusicRemixer({
    uuid: record.uuid,
    from: ["processing", "submission_unknown"],
    to: "finalizing",
  });
  if (!claimed) return { duplicate: true };

  try {
    let boundaryError = "";
    const processedCandidates = await Promise.all(durationSafeTracks.map(async (track): Promise<MusicRemixerTrack | null> => {
      try {
        const sourceExt = new URL(track.audio_url).pathname.split(".").pop()?.toLowerCase();
        const fileExt = sourceExt && ["mp3", "wav", "m4a", "mp4", "aac", "ogg"].includes(sourceExt)
          ? sourceExt : "mp3";
        const key = `generated-music/remixer/${record.user_uuid}/${track.id}.${fileExt}`;
        const upload = await copyUrlToMediaStorage({
          sourceUrl: track.audio_url,
          key,
          fallbackContentType: fileExt === "wav" ? "audio/wav" : "audio/mpeg",
          timeout: 45_000,
        });
        if (upload.contentLength !== undefined && upload.contentLength >= MAX_GENERATED_AUDIO_BYTES) {
          boundaryError = "generated_audio_too_large";
          return null;
        }
        return {
          ...track,
          audio_url: upload.url,
          metadata: {
            ...track.metadata,
            original_url: track.audio_url,
            r2_key: upload.key,
            file_size: upload.contentLength,
            content_type: upload.contentType,
            uploaded_to_r2: true,
          },
        };
      } catch (error) {
        if (error instanceof Error && error.message === "media_too_large") {
          boundaryError = "generated_audio_too_large";
          return null;
        }
        return {
          ...track,
          metadata: {
            ...track.metadata,
            original_url: track.audio_url,
            uploaded_to_r2: false,
            r2_error: error instanceof Error ? error.message : "unknown_error",
          },
        };
      }
    }));
    const processedTracks = processedCandidates.filter((track): track is MusicRemixerTrack => track !== null);
    if (processedTracks.length === 0 && boundaryError) {
      await transitionMusicRemixer({
        uuid: record.uuid,
        from: ["finalizing"],
        to: "processing",
        errorMessage: boundaryError,
      });
      await failMusicRemixer(record, boundaryError);
      return { failed: true };
    }
    await completeMusicRemixer({
      uuid: record.uuid,
      primaryUrl: processedTracks[0].audio_url,
      duration: processedTracks[0].duration,
      tracks: processedTracks,
    });
    return { completed: true };
  } catch (error) {
    await transitionMusicRemixer({
      uuid: record.uuid,
      from: ["finalizing"],
      to: "processing",
      errorMessage: error instanceof Error ? error.message : "media_finalization_failed",
    });
    throw error;
  }
}
