"use client";

import { useEffect, useRef, useState } from "react";
import { Download, FileAudio, Loader2, Music2, Trash2, Upload } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { useSession } from "next-auth/react";
import { useAppContext } from "@/contexts/app";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SampleWorks } from "@/components/music/sample-works";
import { consumeStudioHandoff, fetchHandoffAudioAsFile } from "@/lib/studio-handoff";
import { StudioHandoffBar } from "@/components/music/studio-handoff-bar";
import { GatedTrackDownloadButton } from "@/components/music/gated-track-download-button";
import { clearToolDraft, loadToolDraft, saveToolDraft } from "@/lib/tool-draft-storage";
import {
  prepareAudioFileForStudio,
  RUNWARE_SAFE_MAX_SECONDS,
} from "@/lib/client-audio-transcode";
import {
  fetchSampleStudioAudioFile,
  getSampleAudioCtaCopy,
} from "@/lib/studio-sample-audio";
import type { AiVoiceChangerCopy } from "./copy";

const DRAFT_KEY = "producerai_draft_voice_changer_v1";

const MAX_BYTES = 10 * 1024 * 1024;
const MAX_SECONDS = 8 * 60;
const MIN_PROMPT_LENGTH = 5;
const MAX_PROMPT_LENGTH = 500;
const MAX_STYLE_SELECTIONS = 3;
const ALLOWED_EXTENSION = /\.(mp3|wav|m4a|mp4)$/i;

type PickedAudio = { file: File; previewUrl: string; duration: number };
type ResultTrack = { id?: string; title?: string; audio_url: string; metadata?: { r2_key?: string } };
type Stage = "idle" | "uploading" | "creating" | "processing" | "finalizing" | "completed" | "failed";

function readDuration(file: File) {
  return new Promise<number>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const audio = document.createElement("audio");
    const timer = window.setTimeout(() => finish(false), 12_000);
    const finish = (ok: boolean) => {
      window.clearTimeout(timer);
      URL.revokeObjectURL(url);
      ok && Number.isFinite(audio.duration) ? resolve(audio.duration) : reject(new Error("unreadable_audio"));
    };
    audio.preload = "metadata";
    audio.onloadedmetadata = () => finish(true);
    audio.onerror = () => finish(false);
    audio.src = url;
  });
}

function AudioPicker({ value, copy, disabled, maxSeconds, onChange }: {
  value: PickedAudio | null;
  copy: AiVoiceChangerCopy;
  disabled: boolean;
  maxSeconds: number;
  onChange: (value: PickedAudio | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const locale = useLocale();
  const sampleCopy = getSampleAudioCtaCopy(locale);
  const [loadingSample, setLoadingSample] = useState(false);
  const loadingSampleRef = useRef(false);
  const selectFile = async (file?: File) => {
    if (!file) return;
    if (!ALLOWED_EXTENSION.test(file.name)) return toast.error(<span>{copy.invalidFormat}</span>);
    try {
      const prepared = await prepareAudioFileForStudio(file, {
        maxBytes: MAX_BYTES,
        minSeconds: 1,
        maxSeconds,
        transcodeM4aMp4: true,
      });
      if (!prepared.ok) {
        if (prepared.reason === "too_large") return toast.error(<span>{copy.tooLarge}</span>);
        if (prepared.reason === "too_long") {
          return toast.error(
            <span>
              {maxSeconds <= RUNWARE_SAFE_MAX_SECONDS
                ? `${copy.tooLong} (max 5:00 for free preview)`
                : copy.tooLong}
            </span>,
          );
        }
        if (prepared.reason === "unsupported_format") return toast.error(<span>{copy.invalidFormat}</span>);
        return toast.error(<span>{copy.unreadable}</span>);
      }
      const next = { file: prepared.file, duration: prepared.duration, previewUrl: URL.createObjectURL(prepared.file) };
      if (value) URL.revokeObjectURL(value.previewUrl);
      onChange(next);
    } catch {
      toast.error(<span>{copy.unreadable}</span>);
    } finally {
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <section className="rounded-[10px] border border-[#334128] bg-[#0f0e0d] p-4 sm:p-5">
      <div className="mb-4 flex items-start gap-3">
        <div className="rounded-xl bg-[#ff9f0a]/15 p-2.5 text-[#ff9f0a]"><FileAudio className="size-5" /></div>
        <div className="min-w-0">
          <h3 className="font-bold text-white"><span>{copy.sourceAudio}</span></h3>
          <p className="text-sm text-white/55"><span>{copy.sourceAudioHint}</span></p>
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept=".mp3,.wav,.m4a,.mp4,audio/mpeg,audio/wav,audio/mp4"
        className="sr-only"
        onChange={(event) => void selectFile(event.target.files?.[0])}
      />
      {value ? (
        <div className="space-y-3">
          <audio controls preload="metadata" src={value.previewUrl} className="h-10 w-full max-w-full" />
          <div className="flex min-w-0 items-center justify-between gap-3">
            <span className="truncate text-sm text-white/75">{value.file.name}</span>
            <span className="shrink-0 text-xs text-white/45">
              {Math.floor(value.duration / 60)}:{String(Math.floor(value.duration % 60)).padStart(2, "0")}
            </span>
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" className="min-h-11 flex-1" disabled={disabled} onClick={() => inputRef.current?.click()}>
              <span>{copy.replaceFile}</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-11 shrink-0"
              disabled={disabled}
              aria-label={copy.removeFile}
              onClick={() => {
                URL.revokeObjectURL(value.previewUrl);
                onChange(null);
              }}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <Button
            type="button"
            variant="outline"
            className="h-28 w-full rounded-[10px] border-dashed border-white/20 bg-black/15 hover:border-[#ff9f0a]/70 hover:bg-white/5"
            disabled={disabled || loadingSample}
            onClick={() => inputRef.current?.click()}
          >
            <span className="flex flex-col items-center gap-2"><Upload className="size-5" />{copy.chooseFile}</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            data-try-sample-audio=""
            className="min-h-10 w-full rounded-[10px] border border-[#ff9f0a]/30 bg-[#ff9f0a]/10 text-xs font-bold text-[#ffd27d] hover:bg-[#ff9f0a]/20 hover:text-white"
            disabled={disabled || loadingSample}
            onClick={async () => {
              if (loadingSampleRef.current) return;
              loadingSampleRef.current = true;
              setLoadingSample(true);
              try {
                const sampleFile = await fetchSampleStudioAudioFile();
                await selectFile(sampleFile);
              } catch {
                toast.error(<span>{copy.unreadable}</span>);
              } finally {
                loadingSampleRef.current = false;
                setLoadingSample(false);
              }
            }}
          >
            {loadingSample ? <Loader2 className="mr-1.5 size-4 animate-spin" /> : <Music2 className="mr-1.5 size-4" />}
            <span>{loadingSample ? sampleCopy.loading : sampleCopy.idle}</span>
          </Button>
        </div>
      )}
    </section>
  );
}

export function AiVoiceChangerForm({ copy }: { copy: AiVoiceChangerCopy }) {
  const t = useTranslations("upload");
  const { status: sessionStatus } = useSession();
  const { openSignModal, openPricingModal, user } = useAppContext();
  const isPaidUser = Boolean(user?.credits?.is_recharged);
  const maxAudioSeconds = isPaidUser ? MAX_SECONDS : RUNWARE_SAFE_MAX_SECONDS;
  const [audio, setAudio] = useState<PickedAudio | null>(null);
  const [prompt, setPrompt] = useState("");
  const [musicStyles, setMusicStyles] = useState<string[]>([]);
  const [vocalGender, setVocalGender] = useState<"random" | "m" | "f">("random");
  const [stage, setStage] = useState<Stage>("idle");
  const [generationId, setGenerationId] = useState("");
  const [tracks, setTracks] = useState<ResultTrack[]>([]);
  const audioRef = useRef<PickedAudio | null>(null);
  const submittingRef = useRef(false);
  const busy = ["uploading", "creating", "processing", "finalizing"].includes(stage);
  const musicStyleOptions = [
    { value: "Country", label: t("genres.country") },
    { value: "Folk", label: t("genres.folk") },
    { value: "Rock", label: t("genres.rock") },
    { value: "Blues", label: t("genres.blues") },
    { value: "Classical", label: t("genres.classical") },
    { value: "Disco", label: t("genres.disco") },
    { value: "Funk", label: t("genres.funk") },
    { value: "Pop", label: t("genres.pop") },
    { value: "Jazz", label: t("genres.jazz") },
    { value: "Electronic", label: t("genres.electronic") },
    { value: "Hip Hop", label: t("genres.hip_hop") },
    { value: "R&B", label: t("genres.r_and_b") },
  ];
  const stylePrefix = musicStyles.length ? `Style direction: ${musicStyles.join(", ")}.` : "";
  const combinedPromptLength = [stylePrefix, prompt.trim()].filter(Boolean).join(" ").length;

  const draftLoadedRef = useRef(false);
  useEffect(() => { audioRef.current = audio; }, [audio]);
  useEffect(() => {
    const saved = loadToolDraft<{ prompt?: string; musicStyles?: string[]; vocalGender?: "random" | "m" | "f" }>(DRAFT_KEY);
    if (saved) {
      if (typeof saved.prompt === "string" && saved.prompt) setPrompt(saved.prompt.slice(0, MAX_PROMPT_LENGTH));
      if (Array.isArray(saved.musicStyles) && saved.musicStyles.length) setMusicStyles(saved.musicStyles.slice(0, MAX_STYLE_SELECTIONS));
      if (saved.vocalGender === "f" || saved.vocalGender === "m") setVocalGender(saved.vocalGender);
    }
    draftLoadedRef.current = true;
  }, []);
  useEffect(() => {
    if (!draftLoadedRef.current) return;
    if (prompt.trim() || musicStyles.length > 0 || vocalGender !== "random") {
      saveToolDraft(DRAFT_KEY, { prompt, musicStyles, vocalGender });
    }
  }, [prompt, musicStyles, vocalGender]);
  useEffect(() => () => {
    if (audioRef.current) URL.revokeObjectURL(audioRef.current.previewUrl);
  }, []);
  useEffect(() => {
    const handoff = consumeStudioHandoff("audio");
    if (!handoff?.audioUrl) return;
    let cancelled = false;
    void fetchHandoffAudioAsFile(handoff.audioUrl, handoff.title, handoff.r2Key)
      .then(async (loaded) => {
        if (cancelled) return;
        const duration = await readDuration(loaded).catch(() => handoff.duration || 120);
        if (cancelled) return;
        setAudio({ file: loaded, duration: Math.min(MAX_SECONDS - 1, Math.max(1, duration)), previewUrl: URL.createObjectURL(loaded) });
        toast.success(<span>Loaded track from Studio: {handoff.title || loaded.name}</span>);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!generationId || !["processing", "finalizing"].includes(stage)) return;
    let stopped = false;
    let tries = 0;
    const poll = async () => {
      if (stopped || ++tries > 300) {
        if (!stopped) {
          setStage("failed");
          toast.error(<span>{copy.timeout}</span>);
        }
        return;
      }
      try {
        const response = await fetch(`/api/ai-voice-changer/status?generation_id=${encodeURIComponent(generationId)}`);
        const payload = await response.json();
        const state = payload?.data?.status;
        if (state === "completed") {
          const nextTracks = Array.isArray(payload.data.music_tracks) && payload.data.music_tracks.length
            ? payload.data.music_tracks
            : payload.data.generated_music_url
              ? [{ audio_url: payload.data.generated_music_url }]
              : [];
          setTracks(nextTracks);
          setStage("completed");
          toast.success(<span>{copy.complete}</span>);
          return;
        }
        if (state === "failed") {
          const errorMessage = payload?.data?.error_message;
          const message = errorMessage === "generated_audio_too_large"
            ? copy.tooLarge
            : errorMessage === "generated_audio_too_long"
              ? copy.tooLong
              : copy.provider;
          setStage("failed");
          toast.error(<span>{message}</span>);
          return;
        }
        setStage(state === "finalizing" ? "finalizing" : "processing");
      } catch {
        // A later poll can recover from a temporary network error.
      }
      window.setTimeout(poll, 2000);
    };
    void poll();
    return () => { stopped = true; };
  }, [copy, generationId, stage]);

  const upload = async (picked: PickedAudio) => {
    const body = new FormData();
    body.append("audio", picked.file);
    const response = await fetch("/api/ai-voice-changer/upload", { method: "POST", body });
    const payload = await response.json();
    if (!response.ok || !payload?.success || !payload?.data?.url) {
      throw new Error(payload?.error || "upload_failed");
    }
    return payload.data.url as string;
  };

  const generate = async () => {
    if (submittingRef.current) return;
    if (!audio) return toast.error(<span>{copy.audioRequired}</span>);
    const normalizedPrompt = prompt.trim();
    if (!normalizedPrompt && musicStyles.length === 0) return toast.error(<span>{copy.directionRequired}</span>);
    if (normalizedPrompt.length > 0 && normalizedPrompt.length < MIN_PROMPT_LENGTH) return toast.error(<span>{copy.promptTooShort}</span>);
    if (combinedPromptLength > MAX_PROMPT_LENGTH) return toast.error(<span>{copy.promptTooLong}</span>);
    if (sessionStatus !== "authenticated") {
      toast.error(<span>{copy.signIn}</span>);
      openSignModal("ai_voice_changer");
      return;
    }
    submittingRef.current = true;
    setTracks([]);
    setGenerationId("");
    setStage("uploading");
    try {
      const sourceUrl = await upload(audio);
      setStage("creating");
      const response = await fetch("/api/ai-voice-changer/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source_audio_url: sourceUrl,
          source_audio_duration: audio.duration,
          music_styles: musicStyles,
          vocal_gender: vocalGender,
          prompt,
          client_request_id: crypto.randomUUID().replaceAll("-", ""),
        }),
      });
      const payload = await response.json();
      if (!response.ok || !payload?.success) {
        const isPaywallError =
          [402, 403].includes(response.status) ||
          payload?.error === "insufficient_credits" ||
          payload?.error === "free_users_use_runware" ||
          payload?.error === "paid_account_required";
        if (isPaywallError) {
          openPricingModal("ai_voice_changer", {
            reason: payload?.error || "credits",
            tool: "ai_voice_changer",
          });
        }
        const message =
          payload?.error === "insufficient_credits" ||
          payload?.error === "free_users_use_runware" ||
          payload?.error === "paid_account_required"
            ? copy.credits
          : payload?.error === "too_many_active_generations" ? copy.tooMany
          : payload?.error === "prompt_too_short" ? copy.promptTooShort
          : payload?.error === "prompt_too_long" ? copy.promptTooLong
          : payload?.error === "voice_direction_required" ? copy.directionRequired
          : payload?.error === "too_many_music_styles" ? copy.styleTooMany
          : payload?.error === "invalid_audio_format" ? copy.invalidFormat
          : payload?.error === "invalid_audio_duration" ? copy.tooLong
          : payload?.error === "submission_unknown" && payload?.generation_id ? copy.generating
          : copy.provider;
        if (payload?.generation_id) {
          setGenerationId(payload.generation_id);
          setStage("processing");
          return;
        }
        if (isPaywallError) {
          setStage("failed");
          toast.error(<span>{message}</span>, {
            action: {
              label: "Upgrade",
              onClick: () =>
                openPricingModal("ai_voice_changer_toast", {
                  reason: payload?.error || "credits",
                  tool: "ai_voice_changer",
                }),
            },
          });
          return;
        }
        throw new Error(message);
      }
      clearToolDraft(DRAFT_KEY);
      setGenerationId(payload.generation_id);
      setStage("processing");
    } catch (error) {
      setStage("failed");
      const code = error instanceof Error ? error.message : "upload_failed";
      const message = code === "invalid_audio_format" ? copy.invalidFormat
        : code === "audio_too_large" ? copy.tooLarge
        : code === "audio_unreadable" ? copy.unreadable
        : code === "sign_in_required" ? copy.signIn
        : code === "upload_failed" ? copy.uploadFailed
        : Object.values(copy).includes(code) ? code
        : copy.generic;
      toast.error(<span>{message}</span>);
    } finally {
      submittingRef.current = false;
    }
  };

  const stageText = stage === "uploading" ? copy.statusUpload
    : stage === "creating" ? copy.statusCreate
      : stage === "processing" ? copy.statusProcess
        : stage === "finalizing" ? copy.statusFinal
          : "";

  return (
    <div className="grid min-w-0 w-full grid-cols-1 gap-4 md:gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-8">
      <div className="flex min-w-0 flex-col overflow-hidden rounded-lg border bg-card shadow-sm lg:h-[760px]" style={{ padding: "clamp(1rem, 2vw, 1.75rem)" }}>
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto pr-1">
            <div className="space-y-5 pr-1 sm:space-y-6">
              <AudioPicker value={audio} copy={copy} disabled={busy} maxSeconds={maxAudioSeconds} onChange={setAudio} />
              <p className="text-center text-xs text-white/45"><span>{copy.uploadLimits}</span></p>

              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Label htmlFor="voice-direction" className="text-lg font-black text-[#f4efe7]"><span>{copy.directionLabel}</span></Label>
                    <p className="mt-1 text-xs text-white/50"><span>{copy.directionHint}</span></p>
                  </div>
                  <span className={`shrink-0 text-xs ${combinedPromptLength > MAX_PROMPT_LENGTH ? "text-red-400" : "text-[#aebb9e]"}`}>
                    <span>{combinedPromptLength}</span><span>/</span><span>{MAX_PROMPT_LENGTH}</span>
                  </span>
                </div>
                <Textarea
                  id="voice-direction"
                  value={prompt}
                  disabled={busy}
                  rows={5}
                  placeholder={copy.directionPlaceholder}
                  onChange={(event) => setPrompt(event.target.value)}
                  className="min-h-32 resize-none rounded-[10px] border-[#334128] bg-[#0f0e0d] text-[#f4efe7] placeholder:text-[#575d51] focus-visible:ring-[#ff9f0a]"
                />
              </div>

              <div className="space-y-3">
                <div>
                  <Label className="text-lg font-black text-[#f4efe7]"><span>{copy.vocalLabel}</span></Label>
                  <p className="mt-1 text-xs text-white/50"><span>{copy.vocalHint}</span></p>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {([
                    { value: "random", label: copy.vocalRandom },
                    { value: "m", label: copy.vocalMale },
                    { value: "f", label: copy.vocalFemale },
                  ] as const).map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={vocalGender === option.value}
                      disabled={busy}
                      onClick={() => setVocalGender(option.value)}
                      className={`min-h-11 rounded-[10px] border px-3 py-2 text-sm font-semibold transition-colors disabled:opacity-50 ${vocalGender === option.value
                        ? "border-[#ff9f0a] bg-[#ff9f0a] text-black"
                        : "border-[#334128] bg-[#0f0e0d] text-[#c8c1b5] hover:border-[#ff9f0a]/70 hover:text-white"
                      }`}
                    >
                      <span>{option.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <Label className="text-lg font-black text-[#f4efe7]"><span>{copy.stylesLabel}</span></Label>
                  <p className="mt-1 text-xs text-white/50"><span>{copy.stylesHint}</span></p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {musicStyleOptions.map((style) => {
                    const selected = musicStyles.includes(style.value);
                    return (
                      <button
                        key={style.value}
                        type="button"
                        aria-pressed={selected}
                        disabled={busy}
                        onClick={() => setMusicStyles((current) => {
                          if (selected) return current.filter((value) => value !== style.value);
                          if (current.length >= MAX_STYLE_SELECTIONS) {
                            toast.error(<span>{copy.styleTooMany}</span>);
                            return current;
                          }
                          const next = [...current, style.value];
                          const nextPrefix = `Style direction: ${next.join(", ")}.`;
                          const nextLength = [nextPrefix, prompt.trim()].filter(Boolean).join(" ").length;
                          if (nextLength > MAX_PROMPT_LENGTH) {
                            toast.error(<span>{copy.promptTooLong}</span>);
                            return current;
                          }
                          return next;
                        })}
                        className={`min-h-11 rounded-[10px] border px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-50 sm:text-base ${selected
                          ? "border-[#ff9f0a] bg-[#ff9f0a] text-black"
                          : "border-[#334128] bg-[#0f0e0d] text-[#c8c1b5] hover:border-[#ff9f0a]/70 hover:text-white"
                        }`}
                      >
                        <span>{style.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <p className="text-xs leading-5 text-white/45"><span>{copy.voiceNotice}</span></p>
              <p className="text-xs text-white/45"><span>{copy.rights}</span></p>
            </div>
          </div>

          <div className="mt-4 flex-shrink-0 border-t border-[#25301f] pt-4">
            <Button
              type="button"
              className="h-14 w-full rounded-[12px] bg-[#ff9f0a] text-base font-bold text-black hover:bg-[#ffad29]"
              disabled={busy}
              onClick={() => void generate()}
            >
              {busy ? <Loader2 className="mr-2 size-5 animate-spin" /> : <Music2 className="mr-2 size-5" />}
              <span>{busy ? copy.generating : stage === "failed" ? copy.retry : copy.generate}</span>
            </Button>
          </div>
        </div>
      </div>

      <aside className="flex min-w-0 overflow-hidden rounded-lg border bg-card shadow-sm lg:h-[760px]" style={{ padding: "clamp(1rem, 2vw, 1.75rem)" }}>
        {!busy && tracks.length === 0 ? <SampleWorks /> : (
          <div className="flex h-full min-h-0 w-full flex-col">
            <h2 className="mb-5 flex-shrink-0 text-2xl font-black text-[#f4efe7]"><span>{copy.result}</span></h2>
            <div className="min-h-0 flex-1 overflow-y-auto pr-1">
              {busy ? (
                <div className="flex min-h-56 flex-col items-center justify-center gap-4 text-center">
                  <Loader2 className="size-9 animate-spin text-[#ff9f0a]" />
                  <p className="text-white/70"><span>{stageText}</span></p>
                </div>
              ) : (
                <div className="space-y-4">
                  {tracks.map((track, index) => {
                    const key = track.metadata?.r2_key;
                    const downloadUrl = key ? `/api/download-music?key=${encodeURIComponent(key)}` : track.audio_url;
                    return (
                      <div key={track.id || `${track.audio_url}-${index}`} className="rounded-[14px] border border-[#334128] bg-[#0f0e0d] p-4">
                        <p className="mb-3 truncate font-semibold text-white"><span>{track.title || `${copy.result} ${index + 1}`}</span></p>
                        <audio controls preload="none" src={track.audio_url} className="mb-3 w-full max-w-full" />
                        <GatedTrackDownloadButton href={downloadUrl} label={copy.download} tool="ai_voice_changer" />
                        <StudioHandoffBar audioUrl={track.audio_url} r2Key={key} title={track.title || `${copy.result} ${index + 1}`} sourceTool="/ai-voice-changer" excludeHref="/ai-voice-changer" />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}



