"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, FileText, Pause, Play, Volume2 } from "lucide-react";
import {
  attemptSameOriginAudioFallback,
  isPlayRejectionRecoverable,
  isStalePrimaryAudioError,
} from "@/lib/music-audio-fallback";

export interface WaveformAudioPlayerProps {
  trackId: string;
  audioUrl: string;
  title?: string;
  durationHint?: number;
  lyrics?: string;
  styleTags?: string;
  accent?: "amber" | "purple" | "orange";
  isPlaying: boolean;
  onPlayStateChange: (playing: boolean) => void;
  onPlaybackResult?: (ok: boolean) => void;
  onPreviewStarted?: () => void;
  audioRefCallback?: (el: HTMLAudioElement | null) => void;
  compact?: boolean;
}

const BAR_COUNT = 44;

export function buildDeterministicBars(seed: string): number[] {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const bars: number[] = [];
  for (let i = 0; i < BAR_COUNT; i += 1) {
    hash ^= (i + 1) * 2654435761;
    hash = Math.imul(hash, 1597334677);
    const n = ((hash >>> 0) % 1000) / 1000;
    // Envelope mimics intro -> verse -> chorus swell -> bridge -> outro
    const pos = i / (BAR_COUNT - 1);
    const envelope =
      0.38 +
      0.42 * Math.sin(pos * Math.PI) +
      0.2 * Math.sin(pos * Math.PI * 3.2);
    const height = Math.max(18, Math.min(96, Math.round((0.45 + n * 0.55) * envelope * 100)));
    bars.push(height);
  }
  return bars;
}

function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0:00";
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function WaveformAudioPlayer({
  trackId,
  audioUrl,
  title,
  durationHint,
  lyrics,
  styleTags,
  accent = "amber",
  isPlaying,
  onPlayStateChange,
  onPlaybackResult,
  onPreviewStarted,
  audioRefCallback,
  compact = false,
}: WaveformAudioPlayerProps) {
  const localAudioRef = useRef<HTMLAudioElement | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(
    typeof durationHint === "number" && durationHint > 0 ? durationHint : 0,
  );
  const [showLyrics, setShowLyrics] = useState(false);
  const [copiedLyrics, setCopiedLyrics] = useState(false);

  const bars = useMemo(() => buildDeterministicBars(`${trackId}:${title || ""}`), [trackId, title]);
  const cleanLyrics = (lyrics || "").trim();
  const effectiveDuration = duration > 0 ? duration : durationHint || 0;
  const progressRatio =
    effectiveDuration > 0 ? Math.max(0, Math.min(1, currentTime / effectiveDuration)) : 0;
  const activeBars = Math.round(progressRatio * BAR_COUNT);

  const palette =
    accent === "purple"
      ? {
          btn: "bg-purple-500 text-white hover:bg-purple-400 shadow-[0_8px_20px_rgba(168,85,247,0.32)]",
          barActive: "bg-gradient-to-t from-purple-500 to-fuchsia-300",
          barIdle: "bg-white/20 group-hover/wave:bg-white/30",
          pill: "border-purple-400/30 bg-purple-500/10 text-purple-200 hover:bg-purple-500/20",
        }
      : accent === "orange"
        ? {
            btn: "bg-orange-500 text-white hover:bg-orange-400 shadow-[0_8px_20px_rgba(249,115,22,0.32)]",
            barActive: "bg-gradient-to-t from-orange-500 to-amber-300",
            barIdle: "bg-white/20 group-hover/wave:bg-white/30",
            pill: "border-orange-400/30 bg-orange-500/10 text-orange-200 hover:bg-orange-500/20",
          }
        : {
            btn: "bg-amber-300 text-stone-950 hover:bg-amber-200 shadow-[0_8px_20px_rgba(251,191,36,0.28)]",
            barActive: "bg-gradient-to-t from-amber-400 to-yellow-200",
            barIdle: "bg-white/20 group-hover/wave:bg-white/30",
            pill: "border-amber-300/30 bg-amber-300/10 text-amber-200 hover:bg-amber-300/20",
          };

  useEffect(() => {
    setCurrentTime(0);
    setDuration(typeof durationHint === "number" && durationHint > 0 ? durationHint : 0);
  }, [audioUrl, durationHint]);

  const togglePlay = async (e?: React.MouseEvent) => {
    e?.stopPropagation();
    const audioEl = localAudioRef.current;
    if (!audioEl) return;

    if (isPlaying) {
      audioEl.dataset.wantPlay = "";
      audioEl.pause();
      onPlayStateChange(false);
      return;
    }

    audioEl.dataset.wantPlay = "1";
    onPreviewStarted?.();
    onPlayStateChange(true);
    try {
      await audioEl.play();
    } catch (err) {
      if (audioEl.dataset.fallbackRecovering === "1") return;
      if (
        audioEl.dataset.wantPlay === "1" &&
        isPlayRejectionRecoverable(err) &&
        attemptSameOriginAudioFallback(audioEl, audioUrl, {
          shouldResume: true,
          onResumed: () => onPlayStateChange(true),
          onFailed: () => onPlayStateChange(false),
        })
      ) {
        return;
      }
      audioEl.dataset.wantPlay = "";
      onPlayStateChange(false);
    }
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const audioEl = localAudioRef.current;
    if (!audioEl) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const targetDuration =
      Number.isFinite(audioEl.duration) && audioEl.duration > 0
        ? audioEl.duration
        : effectiveDuration;
    if (targetDuration > 0) {
      const nextTime = ratio * targetDuration;
      try {
        audioEl.currentTime = nextTime;
      } catch {
        // Ignore seek before metadata loaded; will start playing below
      }
      setCurrentTime(nextTime);
    }
    if (!isPlaying) {
      void togglePlay();
    }
  };

  const handleCopyLyrics = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!cleanLyrics || typeof navigator === "undefined" || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(cleanLyrics);
      setCopiedLyrics(true);
      setTimeout(() => setCopiedLyrics(false), 1800);
    } catch {
      // Clipboard blocked in insecure contexts
    }
  };

  return (
    <div
      translate="no"
      className="notranslate space-y-2.5"
      onClick={(e) => e.stopPropagation()}
    >
      <div
        className={`flex items-center gap-3 rounded-xl border border-white/10 bg-[#0d0c0a]/90 ${
          compact ? "px-2.5 py-2" : "px-3 py-2.5"
        }`}
      >
        <button
          type="button"
          onClick={togglePlay}
          aria-label={isPlaying ? `Pause ${title || "track"}` : `Play ${title || "track"}`}
          className={`flex shrink-0 items-center justify-center rounded-full transition-transform active:scale-95 ${
            compact ? "h-9 w-9" : "h-10 w-10"
          } ${palette.btn}`}
        >
          {isPlaying ? (
            <Pause className="h-4 w-4" fill="currentColor" />
          ) : (
            <Play className="ml-0.5 h-4 w-4" fill="currentColor" />
          )}
        </button>

        <div className="min-w-0 flex-1 space-y-1">
          <div
            role="slider"
            tabIndex={0}
            aria-label="Seek audio position"
            aria-valuemin={0}
            aria-valuemax={Math.round(effectiveDuration)}
            aria-valuenow={Math.round(currentTime)}
            onClick={handleSeek}
            onKeyDown={(e) => {
              const audioEl = localAudioRef.current;
              if (!audioEl || effectiveDuration <= 0) return;
              if (e.key === "ArrowRight") {
                e.preventDefault();
                audioEl.currentTime = Math.min(effectiveDuration, audioEl.currentTime + 10);
              } else if (e.key === "ArrowLeft") {
                e.preventDefault();
                audioEl.currentTime = Math.max(0, audioEl.currentTime - 10);
              }
            }}
            className="group/wave flex h-9 cursor-pointer items-end gap-[2px] py-0.5 select-none"
          >
            {bars.map((height, idx) => {
              const active = idx < activeBars;
              return (
                <span
                  key={idx}
                  style={{ height: `${height}%` }}
                  className={`flex-1 rounded-full transition-colors duration-150 ${
                    active ? palette.barActive : palette.barIdle
                  } ${isPlaying && active ? "animate-pulse" : ""}`}
                />
              );
            })}
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono text-white/60">
            <span className="inline-flex items-center gap-1">
              <Volume2 className="h-3 w-3 opacity-75" />
              <span>{formatClock(currentTime)}</span>
            </span>
            <div className="flex items-center gap-2">
              {cleanLyrics && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowLyrics((prev) => !prev);
                  }}
                  className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 font-sans text-[10px] font-semibold transition-colors ${palette.pill}`}
                >
                  <FileText className="h-2.5 w-2.5" />
                  <span>{showLyrics ? "Hide Lyrics" : "Lyrics"}</span>
                </button>
              )}
              <span>{effectiveDuration > 0 ? formatClock(effectiveDuration) : "--:--"}</span>
            </div>
          </div>
        </div>
      </div>

      {showLyrics && cleanLyrics && (
        <div className="rounded-xl border border-white/10 bg-[#14120f] p-3 text-left">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wide text-amber-200/90">
                Lyrics &amp; Prompt
              </span>
              {styleTags && (
                <span className="truncate rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-white/70">
                  {styleTags}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={handleCopyLyrics}
              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-white/80 hover:bg-white/15"
            >
              {copiedLyrics ? (
                <>
                  <Check className="h-3 w-3 text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
          <p className="max-h-40 overflow-y-auto whitespace-pre-wrap text-xs leading-relaxed text-white/80">
            {cleanLyrics}
          </p>
        </div>
      )}

      <audio
        ref={(el) => {
          localAudioRef.current = el;
          audioRefCallback?.(el);
        }}
        src={audioUrl}
        preload="none"
        className="hidden"
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setDuration(d);
        }}
        onLoadedData={(e) => {
          e.currentTarget.dataset.fallbackRecovering = "";
          onPlaybackResult?.(true);
        }}
        onTimeUpdate={(e) => {
          setCurrentTime(e.currentTarget.currentTime);
        }}
        onEnded={(e) => {
          e.currentTarget.dataset.wantPlay = "";
          onPlayStateChange(false);
        }}
        onError={(e) => {
          const audioEl = e.currentTarget;
          if (isStalePrimaryAudioError(audioEl)) return;
          const shouldResume = audioEl.dataset.wantPlay === "1" || isPlaying;
          if (
            attemptSameOriginAudioFallback(audioEl, audioUrl, {
              shouldResume,
              onResumed: () => onPlayStateChange(true),
              onFailed: () => onPlayStateChange(false),
            })
          ) {
            return;
          }
          audioEl.dataset.fallbackRecovering = "";
          audioEl.dataset.wantPlay = "";
          onPlayStateChange(false);
          onPlaybackResult?.(false);
        }}
      />
    </div>
  );
}
