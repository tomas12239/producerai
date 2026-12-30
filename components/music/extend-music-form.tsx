"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Shuffle, Upload, Music2, Loader2, Maximize2, Minimize2, Trash2, Check } from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { useAppContext } from "@/contexts/app";
import { useMusicGeneration } from "@/contexts/music-generation-context";
import { getInsufficientCreditsDelayMsForUser, hasInsufficientCredits, runInsufficientCreditsFakeLoading } from "@/lib/insufficient-credits-flow";
import { shouldShowLyricsFallbackForUser } from "@/lib/low-credit-lyrics-fallback";
import { trackAnalyticsEvent } from "@/lib/analytics";
import {
  KIE_MAX_SECONDS,
  prepareAudioFileForStudio,
} from "@/lib/client-audio-transcode";
import { EXTEND_AUDIO_MIN_SECONDS } from "@/lib/runware-audio-helpers";

const MOODS = ["auto", "energetic", "calm", "sad", "happy"];

const RANDOM_LYRICS = [
  "Extend this track with a powerful instrumental bridge featuring soaring synths and driving drums.",
  "Add a melodic chorus with layered harmonies and a catchy hook.",
  "Create an atmospheric interlude with ambient pads and gentle piano.",
  "Extend with a energetic drop featuring heavy bass and electronic elements.",
];

export function ExtendMusicForm() {
  const t = useTranslations("upload");
  const { openPricingModal, setShowLyricsFallbackModal, user } =
    useAppContext();
  const {
    setIsGenerating,
    setProgressPercent,
    setGenerationProgress,
    setGeneratedMusicUrl,
    setGeneratedMusicTitle,
    setGeneratedMusicTracks,
    setGeneratedMusicDuration,
  } = useMusicGeneration();
  const REQUIRED_EXTEND_CREDITS = 10;

  const MUSIC_STYLES = [
    "Country", "Folk", "Rock", "Blues", "Classical", "Disco",
    "Funk", "Pop", "Jazz", "Electronic", "Hip Hop", "R&B"
  ];

  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [isExtending, setIsExtending] = useState(false);
  const [generationId, setGenerationId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);

  const [musicName, setMusicName] = useState("");
  const [musicStyles, setMusicStyles] = useState<string[]>([]);
  const [mood, setMood] = useState("auto");
  const [lyrics, setLyrics] = useState("");
  const [instrumental, setInstrumental] = useState(false);
  const [vocalGender, setVocalGender] = useState("random");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const generationIdRef = useRef<string | null>(null);
  const extendingRef = useRef(false);

  const tr = (key: string, fallback: string) => {
    try {
      const value = t(key);
      return value === key || value === `upload.${key}` ? fallback : value;
    } catch {
      return fallback;
    }
  };

  const startInsufficientCreditsFlow = () => {
    setIsExtending(true);
    setIsGenerating(true);
    runInsufficientCreditsFakeLoading({
      setProgressPercent,
      setGenerationProgress,
      messages: [
        tr("generation_progress.progress_preparing", "Preparing your request..."),
        tr("generation_progress.progress_starting", "Starting..."),
        tr("generation_progress.progress_initializing", "Initializing music generation..."),
        tr("generation_progress.progress_composing", "Composing melody..."),
      ],
      durationMs: getInsufficientCreditsDelayMsForUser(user),
      onComplete: () => {
        const openUpgradeFromToast = () =>
          openPricingModal("music_extend_insufficient_credits_toast", {
            reason: "insufficient_credits",
            tool: "music_extender",
          });
        toast.error(
          <button
            type="button"
            onClick={openUpgradeFromToast}
            className="text-left underline-offset-2 hover:underline"
          >
            <span>{tr("api_errors.insufficient_credits", "Insufficient credits")}</span>
          </button>,
          {
            action: {
              label: "Upgrade",
              onClick: openUpgradeFromToast,
            },
          },
        );
        if (shouldShowLyricsFallbackForUser(user)) {
          setShowLyricsFallbackModal(true);
        } else {
          openPricingModal("music_extend_insufficient_credits", {
            reason: "insufficient_credits",
            tool: "music_extender",
          });
        }
        setIsGenerating(false);
        setIsExtending(false);
      },
    });
  };

  const handleFileSelect = async (file: File) => {
    // Validate
    const validExts = /\.(mp3|wav|m4a|mp4)$/i;
    if (!validExts.test(file.name)) {
      toast.error(<span>{t("file_type_error")}</span>);
      return;
    }

    setUploading(true);
    try {
      const prepared = await prepareAudioFileForStudio(file, {
        maxBytes: 10 * 1024 * 1024,
        minSeconds: EXTEND_AUDIO_MIN_SECONDS,
        maxSeconds: KIE_MAX_SECONDS,
        transcodeM4aMp4: true,
      });
      if (!prepared.ok) {
        if (prepared.reason === "too_large") {
          toast.error(<span>{t("file_too_large")}</span>);
        } else if (prepared.reason === "too_short") {
          toast.error(
            <span>
              {tr(
                "audio_too_short",
                `Audio must be at least ${EXTEND_AUDIO_MIN_SECONDS} seconds long to extend.`,
              )}
            </span>,
          );
        } else if (prepared.reason === "too_long") {
          toast.error(<span>{tr("audio_too_long", "Audio must be under 8 minutes.")}</span>);
        } else {
          toast.error(<span>{t("file_type_error")}</span>);
        }
        return;
      }

      setAudioFile(prepared.file);
      const formData = new FormData();
      formData.append("audio", prepared.file);

      const res = await fetch("/api/upload/audio", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (data.success) {
        setAudioUrl(data.data.url);
        toast.success(<span>{t("upload_success")}</span>);
      } else {
        toast.error(<span>{tr(`api_errors.${data.error}`, data.error || t("upload_failed"))}</span>);
      }
    } catch (e) {
      console.error("Upload error:", e);
      toast.error(<span>{t("upload_failed")}</span>);
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFileSelect(file);
  };

  const handleExtend = async () => {
    if (extendingRef.current) return;
    if (!audioUrl) {
      toast.error(<span>{tr("error_upload_first", "Please upload an audio file first.")}</span>);
      return;
    }
    if (!lyrics.trim() && !instrumental) {
      toast.error(<span>{tr("error_prompt_required", "Please describe the extension first.")}</span>);
      return;
    }
    if (hasInsufficientCredits(user, REQUIRED_EXTEND_CREDITS)) {
      startInsufficientCreditsFlow();
      return;
    }

    extendingRef.current = true;
    setIsExtending(true);
    setIsGenerating(true);

    try {
      const styleStr = musicStyles.length > 0 ? musicStyles.join(", ") : undefined;
      console.log("🎵 Extend request:", { audio_url: audioUrl?.slice(0, 60), prompt: lyrics?.slice(0, 40), model: "V5", style: styleStr, title: musicName });

      const res = await fetch("/api/generate/extend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audio_url: audioUrl,
          prompt: lyrics,
          model: "V5",
          style: styleStr,
          title: musicName || undefined,
          mood: mood === "auto" ? undefined : mood,
          instrumental,
          vocal_gender: vocalGender === "random" ? undefined : vocalGender,
        }),
      });

      const data = await res.json();
      console.log("🎵 Extend response:", data);

      if (data.success) {
        trackAnalyticsEvent("GenerationStarted", {
          tool: "music_extender",
          model: "V5",
          mode: instrumental ? "instrumental" : "prompt",
        });
        toast.success(<span>{tr("extension_started", "Extension started. Processing...")}</span>);
        generationIdRef.current = data.data?.generation_id;
        setGenerationId(data.data?.generation_id || null);
      } else {
        if (data.error === "insufficient_credits") {
          startInsufficientCreditsFlow();
          return;
        }
        trackAnalyticsEvent("GenerationFailed", {
          tool: "music_extender",
          model: "V5",
          failure_type: data.error || "unknown",
        });
        toast.error(<span>{tr(`api_errors.${data.error}`, data.error || tr("extend_failed", "Extend failed"))}</span>);
        setIsGenerating(false);
      }
    } catch (e: any) {
      trackAnalyticsEvent("GenerationFailed", {
        tool: "music_extender",
        model: "V5",
        failure_type: "network_error",
      });
      console.error("Extend error:", e);
      toast.error(<span>{`${tr("extend_failed", "Extend failed")}: ${e.message}`}</span>);
      setIsGenerating(false);
    } finally {
      extendingRef.current = false;
      setIsExtending(false);
    }
  };

  // Poll extend task status
  const pollExtendStatus = useCallback(async () => {
    const gid = generationIdRef.current;
    if (!gid) return;

    try {
      const res = await fetch(`/api/music-task-status?generation_id=${gid}`);
      const data = await res.json();
      console.log("🎵 Extend poll:", data);

      if (data.success && data.data) {
        const { status, generated_music_url, music_tracks, title, duration } = data.data;

        if (status === "completed") {
          trackAnalyticsEvent("GenerationCompleted", {
            tool: "music_extender",
            model: "V5",
            result_count: music_tracks?.length || (generated_music_url ? 1 : 0),
          });
          setProgressPercent(100);
          setGenerationProgress(tr("progress_success", "Extended successfully!"));

          setTimeout(() => {
            if (music_tracks && music_tracks.length > 0) {
              setGeneratedMusicTracks(music_tracks);
              if (music_tracks[0]?.audio_url) {
                setGeneratedMusicUrl(music_tracks[0].audio_url);
              }
            } else if (generated_music_url) {
              setGeneratedMusicUrl(generated_music_url);
            }
            if (title) setGeneratedMusicTitle(title);
            if (duration) setGeneratedMusicDuration(duration);
            toast.success(<span>{tr("extension_success", "Music extended successfully.")}</span>);
            setIsGenerating(false);
          }, 500);
          return true;
        } else if (status === "failed") {
          trackAnalyticsEvent("GenerationFailed", {
            tool: "music_extender",
            model: "V5",
            failure_type: "provider_failed",
          });
          setIsGenerating(false);
          toast.error(<span>{data.data.error_message || tr("extension_failed", "Extension failed")}</span>);
          return true;
        }
      }
    } catch (e) {
      console.error("Poll error:", e);
    }
    return false;
  }, [setIsGenerating, setProgressPercent, setGenerationProgress, setGeneratedMusicUrl, setGeneratedMusicTitle, setGeneratedMusicTracks, setGeneratedMusicDuration]);

  // Start polling when generationId changes
  useEffect(() => {
    if (!generationId) return;
    const startTime = Date.now();
    const maxDuration = 600000; // 10 min
    let timer: NodeJS.Timeout;

    const poll = async () => {
      if (Date.now() - startTime > maxDuration) {
        trackAnalyticsEvent("GenerationFailed", {
          tool: "music_extender",
          model: "V5",
          failure_type: "timeout",
        });
        setIsGenerating(false);
        toast.error(<span>{tr("extension_timeout", "Extension timed out. Please try again.")}</span>);
        return;
      }
      const done = await pollExtendStatus();
      if (!done) {
        timer = setTimeout(poll, 2000);
      }
    };

    timer = setTimeout(poll, 2000);
    return () => clearTimeout(timer);
  }, [generationId, pollExtendStatus, setIsGenerating]);

  return (
    <div translate="no" className="notranslate w-full max-w-2xl mx-auto space-y-4 sm:space-y-6">
      {/* Audio Upload */}
      <div className="space-y-2">
        <Label className="text-base font-bold text-foreground"><span>{t("tab_upload")}</span></Label>
        <div
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-muted-foreground/30 rounded-lg p-3 sm:p-4 text-center cursor-pointer hover:border-amber-500/50 hover:shadow-md hover:shadow-amber-500/5 transition-all bg-background"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".mp3,.wav,.m4a,.mp4"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
          />
          {audioFile ? (
            <div className="flex items-center justify-center gap-3">
              <Music2 className="w-8 h-8 text-amber-500" />
              <div className="text-left">
                <p className="font-medium text-foreground"><span>{audioFile.name}</span></p>
                <p className="text-sm text-muted-foreground"><span>{(audioFile.size / 1024 / 1024).toFixed(1)} MB</span></p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-3">
              <Upload className="w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0 text-muted-foreground" />
              <div className="text-center sm:text-left">
                <p className="text-sm font-medium text-foreground"><span>{t("dropzone_title")}</span></p>
                <p className="text-xs text-muted-foreground"><span>{t("dropzone_desc")}</span></p>
              </div>
              <Button variant="outline" size="sm" type="button" onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }} className="flex-shrink-0">
                <span>{t("dropzone_button")}</span>
              </Button>
            </div>
          )}
        </div>
        {uploading && <p className="text-sm text-muted-foreground flex items-center gap-2"><Loader2 className="w-3 h-3 animate-spin" /> <span>{tr("uploading", "Uploading...")}</span></p>}
      </div>

      {/* Lyrics */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
        <Label className="text-base font-bold text-foreground"><span>{t("lyrics_label")}</span></Label>
          <div className="text-xs text-muted-foreground">
            <span>{lyrics.length}/5000</span>
          </div>
        </div>
        <div className="relative">
          <Textarea
            value={lyrics}
            onChange={(e) => setLyrics(e.target.value)}
            placeholder={t("lyrics_placeholder")}
            maxLength={5000}
            className={`resize-none text-sm md:text-base pb-8 placeholder:text-muted-foreground/35 shadow-sm focus-visible:shadow-md focus-visible:shadow-amber-500/10 transition-shadow ${
              expanded
                ? "min-h-[250px] md:min-h-[300px]"
                : "min-h-[100px] md:min-h-[120px] lg:min-h-[140px]"
            }`}
          />
          <div className="absolute bottom-1.5 left-1.5 right-1.5 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setLyrics(RANDOM_LYRICS[Math.floor(Math.random() * RANDOM_LYRICS.length)])}
                className="flex items-center gap-1.5 h-8 px-3 rounded-lg text-sm text-foreground/75 bg-muted/30 hover:text-foreground hover:bg-accent/60 transition-colors"
                title={t("lyrics_random")}
              >
                <Shuffle className="size-3.5" />
                <span>{t("lyrics_random")}</span>
              </button>
              <div className="w-px h-4 bg-border/60" />
              <button
                type="button"
                onClick={() => setInstrumental(!instrumental)}
                className={`flex items-center gap-1.5 h-8 px-3 rounded-lg text-sm transition-colors ${
                  instrumental
                    ? "bg-amber-500/15 text-amber-500 font-medium"
                    : "text-foreground/75 bg-muted/30 hover:text-foreground hover:bg-accent/60"
                }`}
              >
                <span className={`flex items-center justify-center w-4 h-4 rounded border transition-colors ${
                  instrumental
                    ? "bg-amber-500 border-amber-500 text-white"
                    : "border-muted-foreground/50"
                }`}>
                  {instrumental && <Check className="size-3 stroke-[3]" />}
                </span>
                <span>{t("instrumental_label")}</span>
              </button>
              {lyrics && (
                <>
                  <div className="w-px h-4 bg-border/60" />
                  <button
                    type="button"
                    onClick={() => setLyrics("")}
                    className="flex items-center gap-1.5 h-8 px-3 rounded-lg text-sm text-foreground/75 bg-muted/30 hover:text-foreground hover:bg-accent/60 transition-colors"
                  >
                    <Trash2 className="size-3.5" />
                    <span>{tr("clear", "Clear")}</span>
                  </button>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => setExpanded(!expanded)}
              className="h-7 w-7 flex items-center justify-center rounded-lg text-muted-foreground/70 bg-muted/40 hover:text-foreground hover:bg-accent/60 border border-border/50 transition-colors"
            >
              {expanded ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Music Name */}
      <div className="space-y-2">
        <Label className="text-base font-bold text-foreground"><span>{t("music_name_label")}</span></Label>
        <Input
          value={musicName}
          onChange={(e) => setMusicName(e.target.value)}
          placeholder={t("music_name_placeholder")}
          maxLength={100}
          className="shadow-sm focus-visible:shadow-md focus-visible:shadow-amber-500/10 transition-shadow"
        />
      </div>

      {/* Music Style */}
      <div className="space-y-2">
        <Label className="text-base font-bold text-foreground"><span>{t("music_style_label")}</span></Label>
        <div className="flex flex-wrap gap-2">
          {MUSIC_STYLES.map((style) => (
            <button
              key={style}
              type="button"
              onClick={() => setMusicStyles(prev => prev.includes(style) ? prev.filter(s => s !== style) : [...prev, style])}
              className={`px-3 py-1.5 rounded-full text-sm transition-colors ${
                musicStyles.includes(style)
                  ? "bg-amber-500/15 text-amber-500 border border-amber-500/30 font-medium"
                  : "bg-muted/30 text-muted-foreground border border-border hover:bg-accent/50 hover:text-foreground"
              }`}
            >
              <span>{style}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Mood */}
      <div className="space-y-2">
        <Label className="text-base font-bold text-foreground"><span>{t("mood_label")}</span></Label>
        <div className="flex flex-wrap gap-2">
          {MOODS.map((m) => (
            <button
              key={m}
              onClick={() => setMood(m)}
              className={`px-3 py-1.5 rounded-full text-sm transition-colors ${
                mood === m
                  ? "bg-amber-500/15 text-amber-500 border border-amber-500/30 font-medium"
                  : "bg-muted/30 text-muted-foreground border border-border hover:bg-accent/50 hover:text-foreground"
              }`}
            >
              <span>{t(`mood_${m}`)}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Vocal Gender */}
      {!instrumental && (
        <div className="space-y-1.5">
          <Label className="text-sm font-semibold text-foreground"><span>{t("vocal_label")}</span></Label>
          <div className="flex items-center gap-2">
            {[
              { label: t("vocal_random"), value: "random" },
              { label: t("vocal_male"), value: "m" },
              { label: t("vocal_female"), value: "f" },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setVocalGender(opt.value)}
                className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                  vocalGender === opt.value
                    ? "bg-amber-500/15 text-amber-500 border border-amber-500/30 font-medium"
                    : "bg-muted/30 text-muted-foreground border border-border hover:bg-accent/50 hover:text-foreground"
                }`}
              >
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Submit */}
      <Button
        onClick={handleExtend}
        disabled={!audioUrl || isExtending || uploading}
        className="w-full h-12 text-base font-semibold bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-white shadow-md hover:shadow-lg transition-shadow"
      >
        {isExtending ? (
          <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> <span>{t("extend_button_loading")}</span></>
        ) : (
          <><Music2 className="w-4 h-4 mr-2" /> <span>{t("extend_button")} ({t("credits_per_gen")})</span></>
        )}
      </Button>
    </div>
  );
}
