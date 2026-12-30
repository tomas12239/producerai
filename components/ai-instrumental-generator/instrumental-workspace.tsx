"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  FileAudio,
  LoaderCircle,
  Music2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Upload,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useAppContext } from "@/contexts/app";
import { consumeStudioHandoff, fetchHandoffAudioAsFile } from "@/lib/studio-handoff";
import { StudioHandoffBar } from "@/components/music/studio-handoff-bar";
import { GatedTrackDownloadButton } from "@/components/music/gated-track-download-button";
import type { MusicTrack } from "@/types/music-generation";
import type { InstrumentalCopy } from "./copy";

type Mode = "text" | "add";
type TaskState = "idle" | "uploading" | "processing" | "completed" | "failed";

const MAX_AUDIO_BYTES = 10 * 1024 * 1024;
const MAX_AUDIO_SECONDS = 8 * 60;
const MAX_PROMPT_LENGTH = 500;
const MIN_PROMPT_LENGTH = 10;
const MAX_TITLE_LENGTH = 80;
const ALLOWED_EXTENSIONS = new Set(["mp3", "wav", "m4a", "mp4"]);

const optionGroups = {
  type: ["Cinematic", "Ambient", "Lo-fi", "Dance"],
  mood: ["Uplifting", "Calm", "Dark", "Dreamy"],
  instrument: ["Piano", "Guitar", "Strings", "Synth"],
  environment: ["Film", "Podcast", "Game", "Study"],
};

const styleChips = ["Cinematic", "Pop", "Rock", "Electronic", "Jazz", "Classical", "Lo-fi", "Acoustic"];

const sampleWorks = [
  { id: "sample-1", title: "Golden Horizon", duration: "3:28", image: "/imgs/showworks/1.jpeg", audio: "/audio/showworks/1.mp3" },
  { id: "sample-2", title: "Midnight Drive", duration: "3:42", image: "/imgs/showworks/2.webp", audio: "/audio/showworks/2.mp3" },
  { id: "sample-3", title: "Quiet Focus", duration: "4:05", image: "/imgs/showworks/3.webp", audio: "/audio/showworks/3.mp3" },
  { id: "sample-4", title: "Neon Motion", duration: "4:12", image: "/imgs/showworks/4.webp", audio: "/audio/showworks/4.mp3" },
];

function createClientRequestId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID().replace(/-/g, "");
  }
  return `${Date.now()}_${Math.random().toString(36).slice(2)}_${Math.random().toString(36).slice(2)}`;
}

function getFileExtension(name: string) {
  return name.split(".").pop()?.toLowerCase() || "";
}

function readAudioDuration(file: File) {
  return new Promise<number>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const audio = document.createElement("audio");
    const cleanup = () => URL.revokeObjectURL(url);
    audio.preload = "metadata";
    audio.onloadedmetadata = () => {
      const duration = audio.duration;
      cleanup();
      if (!Number.isFinite(duration) || duration <= 0) reject(new Error("audio_unreadable"));
      else resolve(duration);
    };
    audio.onerror = () => {
      cleanup();
      reject(new Error("audio_unreadable"));
    };
    audio.src = url;
  });
}

function errorMessage(copy: InstrumentalCopy, key?: string) {
  return copy.errors[key || ""] || copy.errors.default;
}

export function InstrumentalWorkspace({ copy }: { copy: InstrumentalCopy }) {
  const { openSignModal, openPricingModal } = useAppContext();
  const [mode, setMode] = useState<Mode>("text");
  const [prompt, setPrompt] = useState("");
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [file, setFile] = useState<File | null>(null);
  const [fileDuration, setFileDuration] = useState(0);
  const [uploadedUrl, setUploadedUrl] = useState("");
  const [title, setTitle] = useState("");
  const [style, setStyle] = useState("");
  const [negativeTags, setNegativeTags] = useState("");
  const [selectedStyles, setSelectedStyles] = useState<string[]>([]);
  const [taskState, setTaskState] = useState<TaskState>("idle");
  const [generationId, setGenerationId] = useState("");
  const [tracks, setTracks] = useState<MusicTrack[]>([]);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const audioRefs = useRef<Record<string, HTMLAudioElement | null>>({});
  const pollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const submitInFlightRef = useRef(false);
  const promptTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const isBusy = taskState === "uploading" || taskState === "processing";
  const combinedPrompt = useMemo(
    () => [prompt.trim(), ...Object.values(selectedOptions)].filter(Boolean).join(". "),
    [prompt, selectedOptions],
  );
  const combinedStyle = useMemo(
    () => [selectedStyles.join(", "), style.trim()].filter(Boolean).join(". "),
    [selectedStyles, style],
  );

  const showError = useCallback(
    (key?: string) => {
      const msg = errorMessage(copy, key);
      setInlineError(msg);
      toast.error(<span>{msg}</span>);
    },
    [copy],
  );

  useEffect(() => {
    if (taskState !== "processing") return;
    const timer = window.setInterval(() => {
      setProgress((value) => (value >= 92 ? value : value + Math.max(1, Math.round((92 - value) / 10))));
    }, 900);
    return () => window.clearInterval(timer);
  }, [taskState]);

  useEffect(() => () => {
    if (pollTimer.current) clearTimeout(pollTimer.current);
    Object.values(audioRefs.current).forEach((audio) => audio?.pause());
  }, []);
  useEffect(() => {
    const handoff = consumeStudioHandoff("audio");
    if (!handoff?.audioUrl) return;
    let cancelled = false;
    setMode("add");
    void fetchHandoffAudioAsFile(handoff.audioUrl, handoff.title, handoff.r2Key)
      .then(async (loaded) => {
        if (cancelled) return;
        const duration = await readAudioDuration(loaded).catch(() => handoff.duration || 120);
        if (cancelled) return;
        setFile(loaded);
        setFileDuration(Math.min(MAX_AUDIO_SECONDS - 1, Math.max(1, duration)));
        setUploadedUrl("");
        if (handoff.title) setTitle(handoff.title.slice(0, MAX_TITLE_LENGTH));
        toast.success(<span>Loaded vocal track from Studio: {handoff.title || loaded.name}</span>);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const pollStatus = useCallback(async (id: string, statusEndpoint = "/api/music-task-status") => {
    try {
      const response = await fetch(`${statusEndpoint}?generation_id=${encodeURIComponent(id)}`, {
        cache: "no-store",
      });
      const payload = await response.json();
      if (!response.ok || !payload?.success) throw new Error(payload?.error || "status_query_failed");
      const status = String(payload.data?.status || "");
      if (status === "completed") {
        const receivedTracks = Array.isArray(payload.data?.music_tracks)
          ? payload.data.music_tracks.filter((track: MusicTrack) => Boolean(track?.audio_url))
          : [];
        const fallbackTrack = payload.data?.generated_music_url
          ? [{ id: id, title: title || copy.resultTitle, audio_url: payload.data.generated_music_url, duration: payload.data.duration }]
          : [];
        setTracks(receivedTracks.length ? receivedTracks : fallbackTrack);
        setProgress(100);
        setTaskState("completed");
        return;
      }
      if (status === "failed") {
        setTaskState("failed");
        showError(payload.data?.error_message || "generation_failed");
        return;
      }
      pollTimer.current = setTimeout(() => pollStatus(id, statusEndpoint), 3500);
    } catch (error) {
      console.error("AI instrumental status check failed:", error);
      pollTimer.current = setTimeout(() => pollStatus(id, statusEndpoint), 5000);
    }
  }, [copy.resultTitle, showError, title]);

  async function handleFile(nextFile: File | null) {
    if (!nextFile) return;
    const extension = getFileExtension(nextFile.name);
    if (!ALLOWED_EXTENSIONS.has(extension)) return showError("invalid_audio_format");
    if (nextFile.size >= MAX_AUDIO_BYTES) return showError("audio_too_large");
    try {
      const duration = await readAudioDuration(nextFile);
      if (duration >= MAX_AUDIO_SECONDS) return showError("invalid_audio_duration");
      setFile(nextFile);
      setFileDuration(duration);
      setUploadedUrl("");
    } catch {
      showError("audio_unreadable");
    }
  }

  async function uploadAudio() {
    if (!file) throw new Error("audio_file_required");
    if (uploadedUrl) return uploadedUrl;
    setTaskState("uploading");
    const formData = new FormData();
    formData.set("audio", file);
    const response = await fetch("/api/ai-instrumental-generator/upload", {
      method: "POST",
      body: formData,
    });
    const payload = await response.json();
    if (!response.ok || !payload?.success || !payload?.data?.url) {
      throw new Error(payload?.error || "upload_failed");
    }
    setUploadedUrl(payload.data.url);
    return String(payload.data.url);
  }

  async function submitTextMode(): Promise<{ id: string; statusEndpoint: string }> {
    if (combinedPrompt.length < MIN_PROMPT_LENGTH) throw new Error("prompt_too_short");
    if (combinedPrompt.length > MAX_PROMPT_LENGTH) throw new Error("prompt_too_long");
    const genBody = {
      prompt: combinedPrompt,
      tags: "",
      title: "",
      mv: "chirp-v4",
      make_instrumental: true,
      is_lyrics_mode: false,
      client_request_id: createClientRequestId(),
    };
    let response = await fetch("/api/generate-music", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(genBody),
    });
    let payload = await response.json();
    let statusEndpoint = "/api/music-task-status";
    if (!response.ok && payload?.error === "free_users_use_runware") {
      response = await fetch("/api/generate-music-runware", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...genBody, client_request_id: createClientRequestId() }),
      });
      payload = await response.json();
      statusEndpoint = "/api/music-task-status-runware";
    }
    if (!response.ok || !payload?.success) throw new Error(payload?.error || "generation_failed");
    return { id: String(payload.generation_id), statusEndpoint: payload.status_endpoint || statusEndpoint };
  }

  async function submitAddMode(): Promise<{ id: string; statusEndpoint: string }> {
    if (!file) throw new Error("audio_file_required");
    if (!title.trim()) throw new Error("title_required");
    if (title.trim().length > MAX_TITLE_LENGTH) throw new Error("title_too_long");
    if (combinedStyle.length < 3) throw new Error("style_too_short");
    if (combinedStyle.length > 1000) throw new Error("style_too_long");
    if (negativeTags.trim().length > 1000) throw new Error("negative_tags_too_long");
    const sourceAudioUrl = await uploadAudio();
    const response = await fetch("/api/ai-instrumental-generator/add-instrumental", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source_audio_url: sourceAudioUrl,
        source_audio_duration: fileDuration,
        title: title.trim(),
        tags: combinedStyle,
        negative_tags: negativeTags.trim(),
        client_request_id: createClientRequestId(),
      }),
    });
    const payload = await response.json();
    if (!response.ok || !payload?.success) throw new Error(payload?.error || "generation_failed");
    return { id: String(payload.generation_id), statusEndpoint: payload.status_endpoint || "/api/music-task-status" };
  }

  async function handleSubmit() {
    if (isBusy || submitInFlightRef.current) return;
    setInlineError(null);

    // Synchronous validation before flipping busy state so error banner & field focus are instant.
    if (mode === "text") {
      if (combinedPrompt.length < MIN_PROMPT_LENGTH) {
        showError("prompt_too_short");
        promptTextareaRef.current?.focus();
        promptTextareaRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
      if (combinedPrompt.length > MAX_PROMPT_LENGTH) {
        showError("prompt_too_long");
        promptTextareaRef.current?.focus();
        promptTextareaRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
    } else {
      if (!file) { showError("audio_file_required"); return; }
      if (!title.trim()) { showError("title_required"); return; }
      if (title.trim().length > MAX_TITLE_LENGTH) { showError("title_too_long"); return; }
      if (combinedStyle.length < 3) { showError("style_too_short"); return; }
      if (combinedStyle.length > 1000) { showError("style_too_long"); return; }
      if (negativeTags.trim().length > 1000) { showError("negative_tags_too_long"); return; }
    }

    // Immediately enter busy/processing state BEFORE network dispatch so the preserved 15s
    // pre-generation hold never looks frozen or triggers Clarity dead clicks / double submits.
    submitInFlightRef.current = true;
    setTracks([]);
    setProgress(8);
    setTaskState(mode === "add" ? "uploading" : "processing");
    try {
      const { id, statusEndpoint } = mode === "text" ? await submitTextMode() : await submitAddMode();
      setGenerationId(id);
      setTaskState("processing");
      void pollStatus(id, statusEndpoint);
    } catch (error) {
      const key = error instanceof Error ? error.message : "generation_failed";
      setTaskState("failed");
      showError(key);
      if (key === "sign_in_required") openSignModal("ai_instrumental_generator");
      if (key === "insufficient_credits" || key === "free_users_use_runware" || key === "paid_account_required") {
        openPricingModal("ai_instrumental_generator", { reason: key, tool: "ai_instrumental_generator" });
      }
    } finally {
      submitInFlightRef.current = false;
    }
  }

  function reset() {
    if (pollTimer.current) clearTimeout(pollTimer.current);
    submitInFlightRef.current = false;
    setInlineError(null);
    setTaskState("idle");
    setProgress(0);
    setGenerationId("");
    setTracks([]);
    setPlayingId(null);
  }

  function togglePlay(id: string) {
    Object.entries(audioRefs.current).forEach(([key, audio]) => {
      if (key !== id) audio?.pause();
    });
    const audio = audioRefs.current[id];
    if (!audio) return;
    if (playingId === id) {
      audio.pause();
      setPlayingId(null);
    } else {
      setPlayingId(id);
      void Promise.resolve(audio.play()).catch(() => {
        setPlayingId((current) => (current === id ? null : current));
      });
    }
  }

  return (
    <section id="ai-instrumental-workspace" className="bg-[#0f0e0d] pb-12 pt-4 sm:pb-16">
      <div className="mx-auto w-full max-w-[1500px] px-3 sm:px-5 lg:px-8">
        <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-6">
          <div className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-stone-700 bg-[#171513] p-3 shadow-[0_22px_70px_rgba(0,0,0,0.22)] sm:p-5 lg:h-[720px]">
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#112012] p-1.5">
              <button type="button" onClick={() => { setMode("text"); reset(); }} className={`min-h-12 rounded-lg px-2 text-sm font-black transition sm:text-base ${mode === "text" ? "bg-[#ff9f0a] text-stone-950 shadow-lg" : "text-stone-300 hover:bg-white/5"}`}>
                <span>{copy.textTab}</span>
              </button>
              <button type="button" onClick={() => { setMode("add"); reset(); }} className={`min-h-12 rounded-lg px-2 text-sm font-black transition sm:text-base ${mode === "add" ? "bg-[#ff9f0a] text-stone-950 shadow-lg" : "text-stone-300 hover:bg-white/5"}`}>
                <span>{copy.addTab}</span>
              </button>
            </div>

            <div className="mt-4 min-h-0 flex-1 overflow-y-auto pr-1 sm:mt-5 sm:pr-2">
              {mode === "text" ? (
                <div className="space-y-5">
                  <label className="block">
                    <span className="mb-2 flex items-center justify-between gap-3 text-base font-black text-stone-100"><span>{copy.promptLabel}</span><span className={prompt.length > MAX_PROMPT_LENGTH ? "text-red-400" : "text-stone-400"}>{prompt.length}/{MAX_PROMPT_LENGTH}</span></span>
                    <textarea ref={promptTextareaRef} value={prompt} onChange={(event) => { setPrompt(event.target.value); if (inlineError) setInlineError(null); }} placeholder={copy.promptPlaceholder} aria-invalid={prompt.length > MAX_PROMPT_LENGTH} className="min-h-40 w-full resize-y rounded-xl border border-[#334128] bg-[#0f0e0d] p-4 text-base leading-relaxed text-stone-100 outline-none transition placeholder:text-stone-600 focus:border-[#ff9f0a] focus:ring-2 focus:ring-[#ff9f0a]/20 aria-[invalid=true]:border-red-500" />
                  </label>
                  {Object.entries(optionGroups).map(([key, values]) => (
                    <fieldset key={key} className="space-y-2">
                      <legend className="text-sm font-black text-stone-200">{key === "type" ? copy.typeLabel : key === "mood" ? copy.moodLabel : key === "instrument" ? copy.instrumentLabel : copy.environmentLabel}</legend>
                      <div className="flex flex-wrap gap-2">{values.map((value) => <button type="button" key={value} onClick={() => setSelectedOptions((current) => ({ ...current, [key]: current[key] === value ? "" : value }))} className={`min-h-10 rounded-full border px-4 text-sm font-bold transition ${selectedOptions[key] === value ? "border-[#ff9f0a] bg-[#ff9f0a]/15 text-[#ffc45e] shadow-[0_0_20px_rgba(255,159,10,0.12)]" : "border-[#334128] text-stone-300 hover:border-[#ff9f0a]/70 hover:text-white"}`}><span>{value}</span></button>)}</div>
                    </fieldset>
                  ))}
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="rounded-xl border border-[#334128] bg-[#11100e] p-4">
                    <div className="flex items-center gap-3"><div className="flex size-11 items-center justify-center rounded-xl bg-[#ff9f0a]/15 text-[#ffb640]"><FileAudio className="size-5" /></div><div><h2 className="font-black text-stone-100">{copy.sourceLabel}</h2><p className="text-sm text-stone-400">{copy.sourceDescription}</p></div></div>
                    <label className="mt-4 flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-stone-600 bg-[#0f0e0d] p-4 text-center transition hover:border-[#ff9f0a] hover:bg-[#ff9f0a]/5">
                      <Upload className="mb-2 size-6 text-stone-300" />
                      <span className="font-black text-stone-100">{file ? file.name : copy.chooseAudio}</span>
                      {file && <span className="mt-1 text-xs text-stone-400">{(file.size / 1024 / 1024).toFixed(2)} MB · {Math.floor(fileDuration / 60)}:{Math.floor(fileDuration % 60).toString().padStart(2, "0")}</span>}
                      <input type="file" accept=".mp3,.wav,.m4a,.mp4,audio/*" className="sr-only" onChange={(event) => void handleFile(event.target.files?.[0] || null)} />
                    </label>
                    <p className="mt-3 text-center text-xs text-stone-500"><span>{copy.audioRules}</span></p>
                  </div>

                  <label className="block"><span className="mb-2 flex items-center justify-between text-sm font-black text-stone-200"><span>{copy.titleLabel}</span><span>{title.length}/{MAX_TITLE_LENGTH}</span></span><input value={title} maxLength={MAX_TITLE_LENGTH} onChange={(event) => setTitle(event.target.value)} placeholder={copy.titlePlaceholder} className="min-h-12 w-full rounded-xl border border-[#334128] bg-[#0f0e0d] px-4 text-stone-100 outline-none focus:border-[#ff9f0a]" /></label>
                  <label className="block"><span className="mb-2 flex items-center justify-between text-sm font-black text-stone-200"><span>{copy.styleLabel}</span><span>{style.length}/1000</span></span><textarea value={style} maxLength={1000} onChange={(event) => setStyle(event.target.value)} placeholder={copy.stylePlaceholder} className="min-h-32 w-full resize-y rounded-xl border border-[#334128] bg-[#0f0e0d] p-4 text-stone-100 outline-none placeholder:text-stone-600 focus:border-[#ff9f0a]" /></label>
                  <div className="flex flex-wrap gap-2">{styleChips.map((chip) => <button type="button" key={chip} onClick={() => setSelectedStyles((current) => current.includes(chip) ? current.filter((item) => item !== chip) : [...current, chip].slice(-4))} className={`min-h-10 rounded-full border px-4 text-sm font-bold transition ${selectedStyles.includes(chip) ? "border-[#ff9f0a] bg-[#ff9f0a]/15 text-[#ffc45e]" : "border-[#334128] text-stone-300 hover:border-[#ff9f0a]/70"}`}><span>{chip}</span></button>)}</div>
                  <label className="block"><span className="mb-2 block text-sm font-black text-stone-200">{copy.avoidLabel}</span><input value={negativeTags} maxLength={1000} onChange={(event) => setNegativeTags(event.target.value)} placeholder={copy.avoidPlaceholder} className="min-h-12 w-full rounded-xl border border-[#334128] bg-[#0f0e0d] px-4 text-stone-100 outline-none placeholder:text-stone-600 focus:border-[#ff9f0a]" /></label>
                  <p className="text-xs leading-relaxed text-stone-500"><span>{copy.rightsNotice}</span></p>
                </div>
              )}
            </div>

            {inlineError && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-red-400/40 bg-red-500/15 px-3.5 py-2.5 text-sm font-medium text-red-200"
              >
                <span>{inlineError}</span>
              </div>
            )}

            <Button type="button" onClick={handleSubmit} disabled={isBusy} className="mt-4 min-h-14 w-full rounded-xl !bg-[#ff9f0a] text-base font-black !text-stone-950 shadow-[0_16px_36px_rgba(255,159,10,0.22)] hover:!bg-[#ffb239] disabled:opacity-60">
              {isBusy ? <LoaderCircle className="mr-2 size-5 animate-spin" /> : <Sparkles className="mr-2 size-5" />}
              <span>{isBusy ? copy.generating : mode === "text" ? copy.generateText : copy.generateAdd}</span>
            </Button>
          </div>

          <div translate="no" className="notranslate flex min-w-0 flex-col overflow-hidden rounded-2xl border border-stone-700 bg-[#171513] p-4 sm:p-6 lg:h-[720px]">
            {taskState === "processing" || taskState === "uploading" ? (
              <div className="flex h-full flex-1 flex-col"><h2 className="text-2xl font-black text-stone-100"><span>{copy.generating}</span></h2><div className="mt-6 flex flex-1 flex-col items-center justify-center rounded-2xl border border-[#334128] bg-[#0f0e0d] p-6"><div className="flex size-24 items-center justify-center rounded-full bg-[#ff9f0a]/15 text-[#ffc45e] shadow-[0_0_70px_rgba(255,159,10,0.20)]"><Music2 className="size-12 animate-pulse" /></div><p className="mt-8 font-black text-stone-100"><span>{copy.generating}</span></p><div className="mt-5 h-2 w-full max-w-md overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-[#ff9f0a] to-[#ffe0a3] transition-all duration-700" style={{ width: `${Math.max(8, progress)}%` }} /></div><p className="mt-2 text-sm text-stone-400"><span>{progress}%</span></p></div></div>
            ) : tracks.length > 0 ? (
              <div className="flex h-full flex-1 flex-col"><div className="flex items-center justify-between gap-3"><h2 className="text-2xl font-black text-stone-100"><span>{copy.resultTitle}</span></h2><button type="button" onClick={reset} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-stone-600 px-3 text-sm font-bold text-stone-200 hover:border-[#ff9f0a]"><RotateCcw className="size-4" /><span>{copy.createAnother}</span></button></div><div className="mt-5 space-y-3 overflow-y-auto">{tracks.map((track, index) => <article key={track.id || index} className="rounded-xl border border-[#334128] bg-[#0f0e0d] p-4"><div className="flex items-center gap-3"><button type="button" onClick={() => togglePlay(track.id)} className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[#ff9f0a] text-stone-950" aria-label={playingId === track.id ? "Pause" : "Play"}>{playingId === track.id ? <Pause className="size-5" fill="currentColor" /> : <Play className="ml-0.5 size-5" fill="currentColor" />}</button><button type="button" onClick={() => togglePlay(track.id)} className="min-w-0 flex-1 text-left"><h3 className="truncate font-black text-stone-100 hover:text-amber-300"><span>{track.title || `${copy.resultTitle} ${index + 1}`}</span></h3><p className="text-sm text-stone-500"><span>{track.duration ? `${Math.floor(track.duration / 60)}:${Math.floor(track.duration % 60).toString().padStart(2, "0")}` : generationId.slice(0, 8)}</span></p></button><GatedTrackDownloadButton href={track.audio_url} label={copy.download} tool="ai_instrumental_generator" className="min-h-11 shrink-0 rounded-xl border border-[#ff9f0a]/60 bg-transparent px-3 font-black text-[#ffc45e] hover:bg-[#ff9f0a]/10" /></div><audio ref={(element) => { audioRefs.current[track.id] = element; }} controls src={track.audio_url} preload="metadata" onPlay={() => setPlayingId(track.id)} onPause={() => setPlayingId((curr) => (curr === track.id ? null : curr))} onEnded={() => setPlayingId(null)} className="mt-3 w-full" /><StudioHandoffBar audioUrl={track.audio_url} r2Key={track.metadata?.r2_key} title={track.title || `${copy.resultTitle} ${index + 1}`} duration={track.duration} sourceTool="/ai-instrumental-generator" variant={mode === "text" ? "instrumental" : "song"} excludeHref="/ai-instrumental-generator" /></article>)}</div></div>
            ) : (
              <div className="flex h-full flex-1 flex-col"><h2 className="text-2xl font-black text-stone-100"><span>{copy.samplesTitle}</span></h2><div className="mt-5 grid min-h-0 grid-cols-2 content-start gap-3 overflow-y-auto sm:gap-4">{sampleWorks.map((work) => <article key={work.id} className="group relative aspect-square overflow-hidden rounded-xl border border-[#334128] bg-[#0f0e0d] transition hover:-translate-y-0.5 hover:border-[#ff9f0a]/70"><Image src={work.image} alt={`${work.title} instrumental sample`} fill sizes="(max-width: 640px) 45vw, 25vw" className="object-cover transition duration-300 group-hover:scale-105" /><audio ref={(element) => { audioRefs.current[work.id] = element; }} src={work.audio} preload="none" onEnded={() => setPlayingId(null)} /><div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-transparent" /><button type="button" onClick={() => togglePlay(work.id)} className="absolute inset-0 flex items-center justify-center bg-black/25 opacity-90 transition sm:opacity-0 sm:group-hover:opacity-100" aria-label={playingId === work.id ? "Pause" : "Play"}>{playingId === work.id ? <Pause className="size-10 text-white drop-shadow" /> : <Play className="size-10 text-white drop-shadow" />}</button><div className="pointer-events-none absolute bottom-0 left-0 right-0 p-3"><div className="truncate font-black text-white"><span>{work.title}</span></div><p className="text-sm font-bold text-white/70"><span>{work.duration}</span></p></div><div className="pointer-events-none absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-[#00c85a] px-2 py-1 text-xs font-black text-white"><CheckCircle2 className="size-3.5" /><span>Complete</span></div></article>)}</div></div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
