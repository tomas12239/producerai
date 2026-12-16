"use client";
import {recordTaskPlayback} from "@/lib/music-observability";

import { MusicGeneration, MusicTrack } from "@/types/music-generation";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Download, Lock, Play, Pause, Music } from "lucide-react";
import { useState, useRef } from "react";
import { downloadRemoteMedia } from "@/lib/client-media-download";
import { canDownloadGeneratedMusic } from "@/lib/music-download-gate";
import {
  attemptSameOriginAudioFallback,
  isPlayRejectionRecoverable,
  isStalePrimaryAudioError,
} from "@/lib/music-audio-fallback";
import { useAppContext } from "@/contexts/app";
import { trackAnalyticsEvent } from "@/lib/analytics";
import { StudioHandoffBar } from "@/components/music/studio-handoff-bar";

interface MultiMusicCardProps {
  generation: MusicGeneration;
}

export default function MultiMusicCard({ generation }: MultiMusicCardProps) {
  const t = useTranslations("creations");
  const locale = useLocale();
  const { user, openPricingModal } = useAppContext();
  const canDownload = canDownloadGeneratedMusic(user);
  const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);
  const audioRefs = useRef<{ [key: string]: HTMLAudioElement }>({});

  // 调试日志：检查接收到的数据
  console.log('🎵 MultiMusicCard Debug:', {
    uuid: generation.uuid,
    music_tracks_count: generation.music_tracks?.length || 0,
    music_tracks: generation.music_tracks,
    fallback_url: generation.generated_music_url
  });

  // 获取所有音乐轨道，如果有的话；否则使用单个音乐作为默认轨道
  const tracks: MusicTrack[] = generation.music_tracks && generation.music_tracks.length > 0
    ? generation.music_tracks
    : [{
        id: generation.uuid,
        title: generation.title || generation.prompt || t("untitled"),
        audio_url: generation.generated_music_url,
        duration: generation.duration,
        prompt: generation.prompt,
        tags: generation.tags
      }];

  console.log('🎵 Final tracks count:', tracks.length);

  const handlePlayPause = (trackId: string) => {
    // 如果点击的是当前播放的轨道，则暂停
    if (playingTrackId === trackId) {
      if (audioRefs.current[trackId]) {
        audioRefs.current[trackId].dataset.wantPlay = "";
        audioRefs.current[trackId].pause();
      }
      setPlayingTrackId(null);
    } else {
      // 停止当前播放的轨道
      if (playingTrackId && audioRefs.current[playingTrackId]) {
        audioRefs.current[playingTrackId].dataset.wantPlay = "";
        audioRefs.current[playingTrackId].pause();
      }

      // 播放新轨道
      const targetAudio = audioRefs.current[trackId];
      if (targetAudio) {
        targetAudio.dataset.wantPlay = "1";
        setPlayingTrackId(trackId);
        void Promise.resolve(targetAudio.play()).catch((err) => {
          if (targetAudio.dataset.fallbackRecovering === "1") return;
          const trackUrl =
            tracks.find((item) => item.id === trackId)?.audio_url ||
            targetAudio.currentSrc ||
            targetAudio.src;
          if (
            targetAudio.dataset.wantPlay === "1" &&
            isPlayRejectionRecoverable(err) &&
            attemptSameOriginAudioFallback(targetAudio, trackUrl, {
              shouldResume: true,
              onResumed: () => setPlayingTrackId(trackId),
              onFailed: () =>
                setPlayingTrackId((current) => (current === trackId ? null : current)),
            })
          ) {
            return;
          }
          targetAudio.dataset.wantPlay = "";
          setPlayingTrackId((current) => (current === trackId ? null : current));
        });
      }
    }
  };

  const requirePaidDownload = (source: string) => {
    trackAnalyticsEvent("PricingEntryClicked", {
      source,
      tool: "creations",
      pricing_surface: "modal",
    });
    openPricingModal(source, {
      reason: "download_requires_paid",
      tool: "creations",
    });
  };

  const handleDownload = async (track: MusicTrack) => {
    if (!track.audio_url) return;
    if (!canDownload) {
      requirePaidDownload("creations_download_gate");
      return;
    }

    try {
      await downloadRemoteMedia({
        url: track.audio_url,
        r2Key: track.metadata?.r2_key,
        filenameBase:
          track.title || track.prompt?.substring(0, 30) || "generated-music",
        fallbackExtension: "mp3",
      });
      toast.success(
        <span>
          {t("download_success", {
            title: track.title || t("track"),
          })}
        </span>
      );
    } catch (error) {
      console.error("Direct music download failed:", error);
      toast.error(<span>{t("download_failed")}</span>);
    }
  };

  const formatDuration = (seconds?: number) => {
    if (!seconds) return t("not_available");
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleAudioEnded = (trackId: string) => {
    if (audioRefs.current[trackId]) {
      audioRefs.current[trackId].dataset.wantPlay = "";
    }
    if (playingTrackId === trackId) {
      setPlayingTrackId(null);
    }
  };

  const formatCreatedAt = (value: string | Date) =>
    new Intl.DateTimeFormat(locale, {
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(value));

  const statusKey = `status.${generation.status}`;
  const statusLabel = t.has(statusKey) ? t(statusKey) : generation.status;

  return (
    <div className="bg-card rounded-lg shadow-lg overflow-hidden border" data-clarity-mask="true">
      {/* 主要信息区域 */}
      <div className="p-4 border-b bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950/20 dark:to-pink-950/20">
        {/* 标题和状态 */}
        <div className="flex justify-between items-start mb-2 gap-2">
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-base line-clamp-2 mb-1">
              {generation.title || generation.prompt || t("untitled")}
            </h3>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Music className="w-4 h-4" />
              <span>{t("track_count", { count: tracks.length })}</span>
            </div>
          </div>
          <span className={`px-2 py-1 rounded text-xs whitespace-nowrap shrink-0 ${
            generation.status === 'completed' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
            generation.status === 'processing' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' :
            'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
          }`}>
            {statusLabel}
          </span>
        </div>

        {/* Prompt/描述 */}
        {generation.prompt && generation.title && (
          <p className="text-sm text-muted-foreground line-clamp-2">
            {generation.prompt}
          </p>
        )}

        {/* Tags */}
        {generation.tags && (
          <p className="text-sm text-muted-foreground mt-1">
            <strong>{t("style")}:</strong> {generation.tags}
          </p>
        )}

        {/* 信息行 */}
        <div className="flex justify-between items-center text-sm text-muted-foreground mt-2">
          <span>{formatCreatedAt(generation.created_at)}</span>
          <div className="flex items-center gap-2">
            <span className="text-xs">💰 {generation.credits_used || 10}</span>
          </div>
        </div>
      </div>

      {/* 音乐轨道列表 */}
      <div className="p-4 space-y-3">
        {tracks.map((track, index) => (
          <div key={track.id} className="bg-muted/30 rounded-lg p-3 border">
            {/* 轨道标题 */}
            <div className="flex justify-between items-center mb-2">
              <h4 className="font-medium text-sm flex-1 min-w-0">
                {track.title || t("track_number", { number: index + 1 })}
              </h4>
              {track.duration && (
                <span className="text-xs text-muted-foreground">
                  ⏱️ {formatDuration(track.duration)}
                </span>
              )}
            </div>

            {/* 音频播放器 */}
            <div className="relative h-16 bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-md flex items-center justify-center mb-2">
              {track.audio_url ? (
                <>
                  <button
                    onClick={() => handlePlayPause(track.id)}
                    className="absolute inset-0 flex items-center justify-center bg-black/10 hover:bg-black/20 transition-colors rounded-md"
                  >
                    {playingTrackId === track.id ? (
                      <Pause className="w-6 h-6 text-purple-700 dark:text-purple-300" />
                    ) : (
                      <Play className="w-6 h-6 text-purple-700 dark:text-purple-300 ml-1" />
                    )}
                  </button>
                  <audio
                    onLoadedData={(e) => {
                      e.currentTarget.dataset.fallbackRecovering = "";
                      recordTaskPlayback(generation.uuid, true);
                    }}
                    onError={(e) => {
                      const audioEl = e.currentTarget;
                      if (isStalePrimaryAudioError(audioEl)) {
                        return;
                      }
                      const shouldResume =
                        audioEl.dataset.wantPlay === "1" || playingTrackId === track.id;
                      if (
                        attemptSameOriginAudioFallback(audioEl, track.audio_url, {
                          shouldResume,
                          onResumed: () => setPlayingTrackId(track.id),
                          onFailed: () =>
                            setPlayingTrackId((current) =>
                              current === track.id ? null : current
                            ),
                        })
                      ) {
                        return;
                      }
                      audioEl.dataset.fallbackRecovering = "";
                      audioEl.dataset.wantPlay = "";
                      setPlayingTrackId((current) => (current === track.id ? null : current));
                      recordTaskPlayback(generation.uuid, false);
                    }}
                    ref={(el) => {
                      if (el) {
                        audioRefs.current[track.id] = el;
                      }
                    }}
                    src={track.audio_url}
                    onEnded={() => handleAudioEnded(track.id)}
                    className="hidden"
                  />
                </>
              ) : (
                <div className="text-muted-foreground text-center">
                  <p className="text-xs">{t("no_audio")}</p>
                </div>
              )}
            </div>

            {/* 轨道特定的信息 */}
            {track.prompt && track.prompt !== generation.prompt && (
              <p className="text-xs text-muted-foreground mb-2 line-clamp-1">
                {track.prompt}
              </p>
            )}

            {/* 下载按钮 */}
            <Button
              onClick={() => handleDownload(track)}
              disabled={!track.audio_url || generation.status !== 'completed'}
              variant="outline"
              className="w-full"
              size="sm"
            >
              {canDownload ? <Download className="w-3 h-3 mr-1.5" /> : <Lock className="w-3 h-3 mr-1.5" />}
          <span className="text-xs">
            {t("download_named", {
              title: track.title
                ? track.title.substring(0, 15)
                : t("track_number", { number: index + 1 }),
            })}
          </span>
            </Button>
            {generation.status === "completed" && track.audio_url && (
              <StudioHandoffBar
                audioUrl={track.audio_url}
                r2Key={track.metadata?.r2_key}
                title={track.title || generation.title}
                duration={track.duration || generation.duration}
                sourceTool={generation.tags || "creations"}
                variant={
                  /vocal/i.test(track.title || "") && !/no vocal|instrumental/i.test(track.title || "")
                    ? "vocals"
                    : /instrumental|accompaniment/i.test(track.title || "")
                      ? "instrumental"
                      : "song"
                }
                compact
              />
            )}
          </div>
        ))}

        {/* 全部下载按钮 */}
        {tracks.length > 1 && (
          <Button
            onClick={() => {
              if (!canDownload) {
                requirePaidDownload("creations_download_all_gate");
                return;
              }
              tracks.forEach((track) => {
                setTimeout(() => handleDownload(track), 100);
              });
            }}
            disabled={!tracks.every(track => track.audio_url) || generation.status !== 'completed'}
            className="w-full"
            size="sm"
          >
            {canDownload ? <Download className="w-4 h-4 mr-2" /> : <Lock className="w-4 h-4 mr-2" />}
            <span>{t("download_all", { count: tracks.length })}</span>
          </Button>
        )}
      </div>
    </div>
  );
}
