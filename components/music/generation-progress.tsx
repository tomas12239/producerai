"use client";
import {recordMusicPlayback} from "@/lib/music-observability";

import { Button } from "@/components/ui/button";
import { Download, Loader2, Lock, Music2, Play, Pause, ArrowRight, Sparkles, CheckCircle2, RefreshCw, SkipBack, SkipForward, X } from "lucide-react";
import { useMusicGeneration } from "@/contexts/music-generation-context";
import { toast } from "sonner";
import { useTranslations, useLocale } from "next-intl";
import { useState, useRef, useEffect } from "react";
import { useAppContext } from "@/contexts/app";
import { downloadRemoteMedia } from "@/lib/client-media-download";
import { canDownloadGeneratedMusic } from "@/lib/music-download-gate";
import {
  attemptSameOriginAudioFallback,
  isPlayRejectionRecoverable,
  isStalePrimaryAudioError,
} from "@/lib/music-audio-fallback";
import { trackAnalyticsEvent } from "@/lib/analytics";
import { StudioHandoffBar } from "@/components/music/studio-handoff-bar";
import { buildDeterministicBars } from "@/components/music/waveform-audio-player";

export function GenerationProgress() {
  const t = useTranslations("upload");
  const failureT = useTranslations("upload");
  const commonT = useTranslations("common");
  const signT = useTranslations("sign_modal");
  const locale = useLocale();
  const {
    isGenerating,
    progressPercent,
    generationProgress,
    generatedMusicUrl,
    generatedMusicTitle,
    generatedMusicTracks,
    generationError,
    resetGeneration,
  } = useMusicGeneration();
  const { user, openPricingModal, openSignModal } = useAppContext();
  const canDownload = canDownloadGeneratedMusic(user);
  const isGuestUser =
    !user ||
    user.signin_type === "guest" ||
    Boolean(user.email?.startsWith("guest_"));

  // 多音轨播放控制
  const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlayerVisible, setIsPlayerVisible] = useState(true);
  const [hasAuditionedTrack, setHasAuditionedTrack] = useState(false);
  const audioRefs = useRef<{ [key: string]: HTMLAudioElement }>({});

  const activeTrackKey =
    generatedMusicTracks[currentTrackIndex]?.id || generatedMusicUrl || "";
  useEffect(() => {
    setHasAuditionedTrack(false);
  }, [activeTrackKey]);

  // 获取显示的音轨列表
  const displayTracks = generatedMusicTracks.length > 0
    ? generatedMusicTracks
    : (generatedMusicUrl ? [{
        id: 'default-track',
        title: generatedMusicTitle || 'Generated Music',
        audio_url: generatedMusicUrl
      }] : []);

  console.log('🎵 GenerationProgress Debug:', {
    generatedMusicTracks_count: generatedMusicTracks.length,
    generatedMusicUrl: !!generatedMusicUrl,
    displayTracks_count: displayTracks.length
  });

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  // 播放控制函数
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
        trackAnalyticsEvent("ResultPreviewed", {
          tool: "music_generator",
          result_type: "music",
        });
        setCurrentTime(0);
        targetAudio.currentTime = 0;
        targetAudio.dataset.wantPlay = "1";
        setPlayingTrackId(trackId);
        void Promise.resolve(targetAudio.play()).catch((err) => {
          if (targetAudio.dataset.fallbackRecovering === "1") return;
          const trackUrl =
            displayTracks.find((item) => item.id === trackId)?.audio_url ||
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

  const handleAudioEnded = (trackId: string) => {
    if (audioRefs.current[trackId]) {
      audioRefs.current[trackId].dataset.wantPlay = "";
    }
    if (playingTrackId === trackId) {
      setPlayingTrackId(null);
    }
    setHasAuditionedTrack(true);
  };

  const handleUpgradeClick = () => {
    trackAnalyticsEvent("PricingEntryClicked", {
      source: "after_generation",
      tool: "music_generator",
      pricing_surface: "modal",
    });
    openPricingModal("after_generation", {
      reason: "download_requires_paid",
      tool: "music_generator",
    });
  };

  const handleFailureUpgradeClick = () => {
    openPricingModal("generation_failed", {
      reason: "generation_failed",
      tool: "music_generator",
    });
  };

  useEffect(() => {
    if (!generationError?.creditStatus) return;

    if (typeof window !== "undefined" && (window as any).plausible) {
      (window as any).plausible("RefundNoticeShown", {
        props: {
          source: generationError.creditStatus === "refunded" ? "generation_failed" : "content_blocked",
          status: generationError.creditStatus,
        },
      });
    }
  }, [generationError?.creditStatus]);

  const requirePaidDownload = (source: string) => {
    trackAnalyticsEvent("PricingEntryClicked", {
      source,
      tool: "music_generator",
      pricing_surface: "modal",
    });
    openPricingModal(source, {
      reason: "download_requires_paid",
      tool: "music_generator",
    });
  };

  // 下载音乐文件的函数（免费用户免费畅听，下载完整 MP3 引导升级付费）
  const handleDownloadMusic = async (musicUrl: string, r2Key?: string) => {
    if (!canDownload) {
      requirePaidDownload("download_gate");
      return;
    }
    try {
      await downloadRemoteMedia({
        url: musicUrl,
        r2Key,
        filenameBase: "generated-music",
        fallbackExtension: "mp3",
      });
      trackAnalyticsEvent("MusicDownloaded", {
        tool: "music_generator",
        result_type: "music",
      });
      toast.success(<span>{t("generation_progress.download_success")}</span>);
    } catch (error) {
      console.error("Direct music download failed:", error);
      toast.error(<span>{t("generation_progress.download_error")}</span>);
    }
  };

  // 如果正在生成，显示进度条
  if (isGenerating) {
    return (
      <div
        translate="no"
        className="notranslate flex h-full w-full flex-col items-center justify-center p-8 text-white"
      >
        <div className="w-full max-w-md space-y-6">
          {/* 动画图标 */}
          <div className="flex justify-center">
            <div className="relative">
              <div className="absolute inset-0 animate-pulse rounded-full bg-amber-400/50 blur-xl"></div>
              <div className="relative rounded-full border border-white/10 bg-white/10 p-6 backdrop-blur">
                <Music2 className="w-12 h-12 animate-bounce text-amber-200" />
              </div>
            </div>
          </div>

          {/* 进度条 */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="font-bold text-white"><span>{t("generation_progress.title_generating")}</span></span>
              <span className="font-mono text-white/60"><span>{Math.round(progressPercent)}%</span></span>
            </div>
            
            <div className="relative h-3 w-full overflow-hidden rounded-full bg-white/20">
              {/* 背景动画 */}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-shimmer"></div>
              
              {/* 实际进度 */}
              <div
                className="relative h-full overflow-hidden rounded-full bg-gradient-to-r from-amber-300 via-amber-300 to-white transition-all duration-500 ease-out"
                style={{ width: `${progressPercent}%` }}
              >
                {/* 进度条内的光效 */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-slide"></div>
              </div>
            </div>

            {/* 进度文字 */}
            <div className="flex items-center justify-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-amber-200" />
              <p className="text-center text-sm font-medium text-white/60">
                <span>{generationProgress}</span>
              </p>
            </div>
          </div>

          {/* 实时三阶段创作管线提示（保留后端 15s 策略不变，提升等待期预期与留存） */}
          <div className="grid grid-cols-3 gap-2 text-[11px]">
            {[
              { label: "1. Melody & Lyrics", min: 0 },
              { label: "2. Arrangement", min: 35 },
              { label: "3. 48kHz Master", min: 72 },
            ].map((stage, idx) => {
              const active = progressPercent >= stage.min;
              return (
                <div
                  key={idx}
                  className={`rounded-lg border px-2 py-1.5 text-center font-semibold transition-all ${
                    active
                      ? "border-amber-300/45 bg-amber-300/15 text-amber-200"
                      : "border-white/10 bg-white/[0.03] text-white/40"
                  }`}
                >
                  <span>{stage.label}</span>
                </div>
              );
            })}
          </div>

          {/* 提示文字 */}
          <div className="text-center space-y-2">
            <p className="text-xs font-medium text-white/50">
              <span>{t("generation_progress.estimated_time", { seconds: Math.max(3, Math.round((100 - progressPercent) * 0.35)) })}</span>
            </p>
            <p className="text-xs text-white/40">
              <span>{t("generation_progress.ai_creating")}</span>
            </p>
          </div>
        </div>

        {/* CSS 动画 */}
        <style jsx>{`
          @keyframes shimmer {
            0% { transform: translateX(-100%); }
            100% { transform: translateX(100%); }
          }
          @keyframes slide {
            0% { transform: translateX(-100%); }
            100% { transform: translateX(100%); }
          }
          .animate-shimmer {
            animation: shimmer 2s infinite;
          }
          .animate-slide {
            animation: slide 1.5s infinite;
          }
        `}</style>
      </div>
    );
  }

  // 如果生成完成，显示结果
  if (displayTracks.length > 0) {
    const currentTrack = displayTracks[currentTrackIndex] || displayTracks[0];

    return (
      <div
        translate="no"
        data-clarity-mask="true"
        className="notranslate flex h-full w-full flex-col text-white"
      >
        <div className="flex-1 overflow-y-auto p-6 pb-36">
          <div className="flex flex-col items-center space-y-4 max-w-lg mx-auto">
            {/* 标题 */}
            <div className="text-center space-y-2 flex-shrink-0">
              <h3 className="text-2xl font-black text-white"><span>{t("generation_progress.success_title")}</span></h3>
              <p className="text-lg font-medium text-white/60">
                <span>{t("generation_progress.tracks_generated", { count: displayTracks.length })}</span>
              </p>
              {generatedMusicTitle && displayTracks.length === 1 && (
                <p className="text-md text-white/50"><span>{generatedMusicTitle}</span></p>
              )}
            </div>

            {/* 音轨列表 */}
            <div className="w-full space-y-2">
              {displayTracks.map((track, index) => (
                <div
                  key={track.id}
                  onClick={() => {
                    setCurrentTrackIndex(index);
                    setIsPlayerVisible(true);
                    setTimeout(() => handlePlayPause(track.id), 0);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setCurrentTrackIndex(index);
                      setIsPlayerVisible(true);
                      setTimeout(() => handlePlayPause(track.id), 0);
                    }
                  }}
                  className={`w-full rounded-2xl border p-4 text-left transition-all ${
                    currentTrackIndex === index
                      ? "border-amber-300/50 bg-amber-300/15 shadow-[0_18px_45px_rgba(251,191,36,0.12)]"
                      : "border-white/10 bg-white/10 hover:bg-white/15"
                  } cursor-pointer`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl ${
                      currentTrackIndex === index
                        ? "bg-amber-300 text-stone-950"
                        : "bg-white/15 text-white"
                    }`}>
                      {playingTrackId === track.id ? (
                        <Pause className="h-5 w-5" fill="currentColor" />
                      ) : (
                        <Play className="ml-0.5 h-5 w-5" fill="currentColor" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="truncate text-base font-bold text-white">
                        <span>{track.title || t("generation_progress.track_name", { number: index + 1 })}</span>
                      </h4>
                      <p className="text-sm text-white/55">
                        <span>{t("generation_progress.track_description", {
                          number: index + 1,
                          count: displayTracks.length,
                        })}</span>
                      </p>
                    </div>
                    <div className="flex flex-shrink-0 items-center gap-3">
                      {currentTrackIndex === index && (
                        <div className="h-2.5 w-2.5 rounded-full bg-amber-300 shadow-[0_0_18px_rgba(252,211,77,0.8)]" />
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDownloadMusic(track.audio_url, track.metadata?.r2_key);
                        }}
                        className="flex h-10 items-center justify-center gap-1.5 sm:gap-2 rounded-xl border border-amber-300/40 bg-amber-300 px-2.5 sm:px-3 text-xs sm:text-sm font-black text-stone-950 shadow-[0_10px_24px_rgba(251,191,36,0.16)] transition-colors hover:bg-amber-200"
                        aria-label={t("generation_progress.download_track", {
                          title: track.title || t("generation_progress.track_name", { number: index + 1 }),
                        })}
                      >
                        {canDownload ? <Download className="h-4 w-4 shrink-0" /> : <Lock className="h-4 w-4 shrink-0" />}
                        <span className="whitespace-nowrap">{t("generation_progress.download_music")}</span>
                      </button>
                    </div>
                  </div>
                  <StudioHandoffBar
                    audioUrl={track.audio_url}
                    r2Key={track.metadata?.r2_key}
                    title={track.title || generatedMusicTitle || "Generated Track"}
                    duration={track.duration}
                    sourceTool="music_generator"
                  />
                </div>
              ))}
            </div>

            {/* 全部下载按钮 */}
            {displayTracks.length > 1 && (
              <Button
                onClick={() => {
                  if (!canDownload) {
                    requirePaidDownload("download_all_gate");
                    return;
                  }
                  trackAnalyticsEvent("DownloadAll", {
                    tool: "music_generator",
                    result_type: "music",
                    result_count: displayTracks.length,
                  });
                  displayTracks.forEach((track, index) => {
                    setTimeout(
                      () => handleDownloadMusic(track.audio_url, track.metadata?.r2_key),
                      index * 100
                    );
                  });
                }}
                className="w-full flex-shrink-0 rounded-xl border border-amber-200/70 !bg-amber-300 font-bold !text-stone-950 shadow-[0_12px_28px_rgba(251,191,36,0.18)] hover:!bg-amber-200"
              >
                {canDownload ? <Download className="w-4 h-4 mr-2" /> : <Lock className="w-4 h-4 mr-2" />}
                <span>{t("generation_progress.download_all", { count: displayTracks.length })}</span>
              </Button>
            )}
            {/* 成功后升级引导 */}
            <div className="w-full rounded-2xl border border-amber-300/30 bg-amber-300/10 p-4 shadow-[0_18px_50px_rgba(251,191,36,0.08)]">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 flex-shrink-0 text-amber-200" />
                    <p className="text-sm font-bold text-white">
                      <span>{t("generation_progress.upgrade_title")}</span>
                    </p>
                  </div>
                  <p className="text-sm text-white/60">
                    <span>{t("generation_progress.upgrade_description")}</span>
                  </p>
                </div>
                <Button
                  onClick={handleUpgradeClick}
                  className="h-11 w-full flex-shrink-0 rounded-xl border border-amber-200/70 !bg-amber-300 px-4 text-sm font-black !text-stone-950 shadow-[0_16px_34px_rgba(251,191,36,0.22)] hover:!bg-amber-200 sm:w-auto"
                >
                  <span>{t("generation_progress.upgrade_cta")}</span>
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </div>


            {/* 继续生成按钮 */}
            <Button
              onClick={resetGeneration}
              className="w-full flex-shrink-0 rounded-xl border border-amber-200/70 !bg-amber-300 font-black !text-stone-950 shadow-[0_16px_34px_rgba(251,191,36,0.2)] hover:!bg-amber-200"
            >
              <Sparkles className="mr-2 h-4 w-4" />
              <span>{t("generation_progress.generate_another")}</span>
            </Button>
          </div>
        </div>

        {/* 底部半透明播放器 */}
        {currentTrack && isPlayerVisible && (
          <div className="fixed bottom-4 left-1/2 z-50 w-[calc(100%-1rem)] max-w-4xl -translate-x-1/2 sm:bottom-6 sm:w-[92%]">
            <audio
              key={`${currentTrack.id}:${currentTrack.audio_url}`}
              ref={(el) => {
                if (el) {
                  audioRefs.current[currentTrack.id] = el;
                }
              }}
              src={currentTrack.audio_url}
              onLoadedData={(e) => {
                e.currentTarget.dataset.fallbackRecovering = "";
                recordMusicPlayback(currentTrack.audio_url, true);
              }}
              onError={(e) => {
                const audioEl = e.currentTarget;
                if (isStalePrimaryAudioError(audioEl)) {
                  return;
                }
                const shouldResume =
                  audioEl.dataset.wantPlay === "1" || playingTrackId === currentTrack.id;
                if (
                  attemptSameOriginAudioFallback(audioEl, currentTrack.audio_url, {
                    shouldResume,
                    onResumed: () => setPlayingTrackId(currentTrack.id),
                    onFailed: () =>
                      setPlayingTrackId((current) =>
                        current === currentTrack.id ? null : current
                      ),
                  })
                ) {
                  return;
                }
                audioEl.dataset.fallbackRecovering = "";
                audioEl.dataset.wantPlay = "";
                setPlayingTrackId((current) => (current === currentTrack.id ? null : current));
                recordMusicPlayback(currentTrack.audio_url, false);
              }}
              onEnded={() => {
                handleAudioEnded(currentTrack.id);
                if (currentTrackIndex < displayTracks.length - 1) {
                  const nextIndex = currentTrackIndex + 1;
                  setCurrentTrackIndex(nextIndex);
                  setTimeout(() => {
                    const nextId = displayTracks[nextIndex]?.id;
                    if (nextId) handlePlayPause(nextId);
                  }, 250);
                }
              }}
              onTimeUpdate={(e) => {
                if (playingTrackId === currentTrack.id) {
                  const nextTime = (e.target as HTMLAudioElement).currentTime;
                  setCurrentTime(nextTime);
                  if (!hasAuditionedTrack && nextTime >= 8) {
                    setHasAuditionedTrack(true);
                  }
                }
              }}
              preload="auto"
              className="hidden"
            />

            <div className="rounded-2xl border border-white/10 bg-slate-950/92 px-4 py-3 shadow-2xl backdrop-blur-md sm:px-6 sm:py-4">
              <div className="mb-3 flex items-center justify-between gap-4">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-300 to-orange-500 shadow-lg shadow-amber-500/20">
                    <Music2 className="h-6 w-6 text-stone-950" />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-white">
                      <span>{currentTrack.title || t("generation_progress.track_name", { number: currentTrackIndex + 1 })}</span>
                    </div>
                    <p className="text-xs text-white/55">
                      <span>{currentTrackIndex + 1} / {displayTracks.length}</span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-shrink-0 items-center gap-2">
                  <button
                    onClick={() => {
                      if (currentTrackIndex > 0) {
                        const prevIndex = currentTrackIndex - 1;
                        setCurrentTrackIndex(prevIndex);
                        setIsPlayerVisible(true);
                        setTimeout(() => {
                          const prevId = displayTracks[prevIndex]?.id;
                          if (prevId) handlePlayPause(prevId);
                        }, 100);
                      }
                    }}
                    disabled={currentTrackIndex === 0}
                    className="rounded-full p-2 text-white/85 transition-colors hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
                    aria-label={commonT("previous")}
                  >
                    <SkipBack className="h-5 w-5" />
                  </button>

                  <button
                    onClick={() => handlePlayPause(currentTrack.id)}
                    className="rounded-full bg-amber-300 p-3 text-stone-950 shadow-lg shadow-amber-500/20 transition-transform hover:scale-105 hover:bg-amber-200"
                    aria-label={playingTrackId === currentTrack.id ? "Pause" : "Play"}
                  >
                    {playingTrackId === currentTrack.id ? (
                      <Pause className="h-5 w-5" fill="currentColor" />
                    ) : (
                      <Play className="ml-0.5 h-5 w-5" fill="currentColor" />
                    )}
                  </button>

                  <button
                    onClick={() => {
                      if (currentTrackIndex < displayTracks.length - 1) {
                        const nextIndex = currentTrackIndex + 1;
                        setCurrentTrackIndex(nextIndex);
                        setIsPlayerVisible(true);
                        setTimeout(() => {
                          const nextId = displayTracks[nextIndex]?.id;
                          if (nextId) handlePlayPause(nextId);
                        }, 100);
                      }
                    }}
                    disabled={currentTrackIndex === displayTracks.length - 1}
                    className="rounded-full p-2 text-white/85 transition-colors hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
                    aria-label={commonT("next")}
                  >
                    <SkipForward className="h-5 w-5" />
                  </button>

                  <button
                    onClick={() => handleDownloadMusic(currentTrack.audio_url, currentTrack.metadata?.r2_key)}
                    className="rounded-full p-2 text-white/85 transition-colors hover:bg-white/10 hover:text-white"
                    aria-label={commonT("download")}
                  >
                    {canDownload ? <Download className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
                  </button>

                  <button
                    onClick={() => {
                      const activeAudio = audioRefs.current[currentTrack.id];
                      if (activeAudio) {
                        activeAudio.dataset.wantPlay = "";
                        activeAudio.pause();
                      }
                      setPlayingTrackId(null);
                      setIsPlayerVisible(false);
                    }}
                    className="rounded-full p-2 text-white/85 transition-colors hover:bg-white/10 hover:text-white"
                    aria-label={commonT("close")}
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="min-w-[40px] text-xs font-mono text-white/65">
                  <span>{formatTime(currentTime)}</span>
                </span>
                <div
                  role="slider"
                  tabIndex={0}
                  aria-label="Seek track waveform"
                  aria-valuemin={0}
                  aria-valuemax={Math.round(audioRefs.current[currentTrack.id]?.duration || 0)}
                  aria-valuenow={Math.round(currentTime)}
                  className="group/wave flex h-8 flex-1 cursor-pointer items-end gap-[2px] py-0.5 select-none"
                  onClick={(e) => {
                    const audio = audioRefs.current[currentTrack.id];
                    if (!audio || !audio.duration) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
                    audio.currentTime = pct * audio.duration;
                    setCurrentTime(audio.currentTime);
                  }}
                >
                  {(() => {
                    const waveBars = buildDeterministicBars(`${currentTrack.id}:${currentTrack.title || ""}`);
                    const dur = audioRefs.current[currentTrack.id]?.duration || 1;
                    const activeCount = Math.round((currentTime / dur) * waveBars.length);
                    return waveBars.map((h, i) => (
                      <span
                        key={i}
                        style={{ height: `${h}%` }}
                        className={`flex-1 rounded-full transition-colors ${
                          i < activeCount
                            ? "bg-gradient-to-t from-amber-400 to-yellow-200"
                            : "bg-white/20 group-hover/wave:bg-white/30"
                        }`}
                      />
                    ));
                  })()}
                </div>
                <span className="min-w-[40px] text-right text-xs font-mono text-white/65">
                  <span>
                    {audioRefs.current[currentTrack.id]?.duration
                      ? formatTime(audioRefs.current[currentTrack.id]!.duration)
                      : "0:00"}
                  </span>
                </span>
              </div>

              {!canDownload && hasAuditionedTrack && (
                <div
                  data-post-audition-cta=""
                  className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5"
                >
                  <button
                    type="button"
                    onClick={() => requirePaidDownload("player_audition_cta")}
                    className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-300 px-3 py-1.5 text-xs font-black text-stone-950 shadow-[0_8px_20px_rgba(251,191,36,0.22)] transition-colors hover:bg-amber-200 sm:flex-initial"
                  >
                    <Lock className="h-3.5 w-3.5 shrink-0" />
                    <span>{t("generation_progress.download_music")}</span>
                  </button>
                  {isGuestUser && (
                    <button
                      type="button"
                      onClick={() => {
                        trackAnalyticsEvent("GuestSaveSignInClicked", {
                          source: "after_first_song_audition",
                          tool: "music_generator",
                        });
                        openSignModal("after_first_song_save");
                      }}
                      className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/[0.07] px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-white/[0.14] sm:flex-initial"
                    >
                      <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                      <span>{signT("sign_in_title")}</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }
  // 如果生成失败，显示错误状态
  if (generationError) {
    return (
      <div
        translate="no"
        className="notranslate flex h-full w-full flex-col items-center justify-center p-8 text-white"
      >
        <div className="w-full max-w-md space-y-6 text-center">
          <div className="flex justify-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-red-500/20">
              <svg className="h-10 w-10 text-red-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
              </svg>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-lg font-black text-white">
              <span>{failureT("generation_errors.generation_error_title")}</span>
            </h3>
            <p className="text-sm text-white/60"><span>{generationError.message}</span></p>
            {generationError.action && (
              <p className="mt-1 text-xs text-white/50"><span>{generationError.action}</span></p>
            )}
          </div>

          {generationError.creditStatus && (
            <div className="rounded-2xl border border-amber-400/20 bg-amber-400/10 p-3 text-left">
              <div className="flex gap-3">
                <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-500" />
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-bold text-white">
                    <span>{failureT(`generation_errors.${generationError.creditStatus}_title`)}</span>
                  </p>
                  <p className="text-xs leading-5 text-white/60">
                    <span>{failureT(`generation_errors.${generationError.creditStatus}_description`)}</span>
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <Button
              onClick={resetGeneration}
              className="flex-1 rounded-xl bg-white font-bold text-stone-950 hover:bg-amber-200"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              <span>{failureT("generation_errors.try_again")}</span>
            </Button>
            <Button
              onClick={resetGeneration}
              variant="outline"
              className="flex-1 rounded-xl border-white/20 bg-white/5 text-white hover:bg-white/10"
            >
              <span>{failureT("generation_errors.new_generation")}</span>
            </Button>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/10 p-4 text-left">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 space-y-1">
                <p className="text-sm font-bold text-white">
                  <span>{failureT("generation_errors.upgrade_title")}</span>
                </p>
                <p className="text-xs leading-5 text-white/60">
                  <span>{failureT("generation_errors.upgrade_description")}</span>
                </p>
              </div>
              <Button
                onClick={handleFailureUpgradeClick}
                variant="ghost"
                className="h-11 w-full flex-shrink-0 rounded-xl border border-amber-200/70 !bg-amber-300 px-4 text-sm font-black !text-stone-950 shadow-[0_16px_34px_rgba(251,191,36,0.22)] hover:!bg-amber-200 sm:w-auto"
              >
                <span>{failureT("generation_errors.upgrade_cta")}</span>
                <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
