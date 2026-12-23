"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, FileAudio2, Layers3, LoaderCircle, MicOff, Pause, Play, RotateCcw, SkipBack, SkipForward, Upload, Volume2, VolumeX, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useAppContext } from "@/contexts/app";
import { consumeStudioHandoff, fetchHandoffAudioAsFile } from "@/lib/studio-handoff";
import { StudioHandoffBar } from "@/components/music/studio-handoff-bar";
import { GatedTrackDownloadButton } from "@/components/music/gated-track-download-button";
import type { VocalRemoverCopy } from "./copy";

type Mode = "separate_vocal" | "split_stem";
type ResultTrack = { id: string; title: string; url: string };

const MAX_AUDIO_BYTES = 10 * 1024 * 1024;
const MAX_AUDIO_SECONDS = 6 * 60;
const ALLOWED_EXTENSIONS = new Set(["mp3", "wav", "m4a", "mp4"]);
const ALLOWED_TYPES = new Set(["audio/mpeg", "audio/mp3", "audio/wav", "audio/x-wav", "audio/mp4", "video/mp4", "audio/x-m4a"]);
const sampleWorks = [
  { id: "sample-1", title: "Golden Horizon", duration: "3:28", image: "/imgs/showworks/1.jpeg", audio: "/audio/showworks/1.mp3" },
  { id: "sample-2", title: "Midnight Drive", duration: "3:42", image: "/imgs/showworks/2.webp", audio: "/audio/showworks/2.mp3" },
  { id: "sample-3", title: "Quiet Focus", duration: "4:05", image: "/imgs/showworks/3.webp", audio: "/audio/showworks/3.mp3" },
  { id: "sample-4", title: "Neon Motion", duration: "4:12", image: "/imgs/showworks/4.webp", audio: "/audio/showworks/4.mp3" },
];

const POLL_INTERVAL_MS = 3000;
const MAX_POLL_ATTEMPTS = 200;

function wait(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function audioDuration(file: File) {
  return new Promise<number>((resolve, reject) => {
    const element = document.createElement("audio");
    const objectUrl = URL.createObjectURL(file);
    element.preload = "metadata";
    element.onloadedmetadata = () => {
      const duration = element.duration;
      URL.revokeObjectURL(objectUrl);
      Number.isFinite(duration) && duration > 0 ? resolve(duration) : reject(new Error("audio_unreadable"));
    };
    element.onerror = () => { URL.revokeObjectURL(objectUrl); reject(new Error("audio_unreadable")); };
    element.src = objectUrl;
  });
}

export function VocalRemoverWorkspace({
  copy,
  defaultMode = "separate_vocal",
  currentHref = "/ai-vocal-remover",
  workspaceId = "ai-vocal-remover-workspace",
}: {
  copy: VocalRemoverCopy;
  defaultMode?: Mode;
  currentHref?: string;
  workspaceId?: string;
}) {
  const { openSignModal, openPricingModal } = useAppContext();
  const [mode, setMode] = useState<Mode>(defaultMode);
  const [file, setFile] = useState<File | null>(null);
  const [duration, setDuration] = useState(0);
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState<"uploading" | "processing">("uploading");
  const [tracks, setTracks] = useState<ResultTrack[]>([]);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [showVolumeSlider, setShowVolumeSlider] = useState(false);
  const audioRefs = useRef<Record<string, HTMLAudioElement | null>>({});

  useEffect(() => () => Object.values(audioRefs.current).forEach((audio) => audio?.pause()), []);
  useEffect(() => {
    const handoff = consumeStudioHandoff("audio");
    if (!handoff?.audioUrl) return;
    let cancelled = false;
    void fetchHandoffAudioAsFile(handoff.audioUrl, handoff.title, handoff.r2Key)
      .then(async (loaded) => {
        if (cancelled) return;
        const nextDuration = await audioDuration(loaded).catch(() => handoff.duration || 120);
        if (cancelled) return;
        setFile(loaded);
        setDuration(Math.min(MAX_AUDIO_SECONDS, Math.max(1, nextDuration)));
        toast.success(<span>Loaded track from Studio: {handoff.title || loaded.name}</span>);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);
  useEffect(() => {
    Object.values(audioRefs.current).forEach((audio) => {
      if (audio) audio.volume = isMuted ? 0 : volume;
    });
  }, [isMuted, volume]);

  function showError(key: string) {
    toast.error(<span>{copy.errors[key] || copy.errors.default}</span>);
  }

  async function chooseFile(nextFile?: File) {
    if (!nextFile) return;
    const extension = nextFile.name.split(".").pop()?.toLowerCase() || "";
    if (!ALLOWED_EXTENSIONS.has(extension) || (nextFile.type && !ALLOWED_TYPES.has(nextFile.type))) return showError("invalid_audio_format");
    if (nextFile.size >= MAX_AUDIO_BYTES) return showError("audio_too_large");
    try {
      const nextDuration = await audioDuration(nextFile);
      if (nextDuration > MAX_AUDIO_SECONDS) return showError("audio_too_long");
      setFile(nextFile);
      setDuration(nextDuration);
      setTracks([]);
    } catch {
      showError("audio_unreadable");
    }
  }

  async function processAudio() {
    if (busy) return;
    if (!file) return showError("audio_required");
    setBusy(true);
    setPhase("uploading");
    try {
      const formData = new FormData();
      formData.set("audio", file);
      const uploadResponse = await fetch("/api/ai-vocal-remover/upload", { method: "POST", body: formData });
      const upload = await uploadResponse.json();
      if (!uploadResponse.ok || !upload?.success || !upload.data?.url) throw new Error(upload?.error || "upload_failed");

      setPhase("processing");
      const response = await fetch("/api/ai-vocal-remover/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceUrl: upload.data.url,
          duration,
          mode,
          clientRequestId: typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `${Date.now()}`,
        }),
      });
      const payload = await response.json();
      if (!response.ok || !payload?.success) throw new Error(payload?.error || "provider_failed");
      const generationId = String(payload.data?.generation_id || "");
      if (!generationId) throw new Error("provider_failed");

      let received: ResultTrack[] = [];
      for (let attempt = 0; attempt < MAX_POLL_ATTEMPTS; attempt += 1) {
        await wait(POLL_INTERVAL_MS);
        const statusResponse = await fetch(`/api/ai-vocal-remover/status?generation_id=${encodeURIComponent(generationId)}`, { cache: "no-store" });
        const statusPayload = await statusResponse.json();
        if (!statusResponse.ok || !statusPayload?.success) {
          if (statusResponse.status >= 500) continue;
          throw new Error(statusPayload?.error || "provider_failed");
        }
        if (statusPayload.data?.status !== "completed") continue;
        received = Array.isArray(statusPayload.data?.tracks)
          ? statusPayload.data.tracks.filter((item: ResultTrack) => Boolean(item?.url))
          : [];
        break;
      }
      if (!received.length) throw new Error("processing_timed_out");
      setTracks(received);
    } catch (error) {
      const key = error instanceof Error ? error.message : "default";
      showError(key);
      if (key === "sign_in_required") openSignModal("ai_vocal_remover");
      if (key === "paid_account_required" || key === "insufficient_credits") {
        openPricingModal("ai_vocal_remover", { reason: key, tool: "ai_vocal_remover" });
      }
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    Object.values(audioRefs.current).forEach((audio) => audio?.pause());
    setFile(null); setDuration(0); setTracks([]); setPlayingId(null); setCurrentTime(0);
  }

  function togglePlay(id: string) {
    Object.entries(audioRefs.current).forEach(([key, audio]) => {
      if (key !== id && audio) { audio.pause(); audio.currentTime = 0; }
    });
    const audio = audioRefs.current[id];
    if (!audio) return;
    if (playingId === id) { audio.pause(); setPlayingId(null); }
    else {
      setCurrentTime(audio.currentTime || 0);
      audio.volume = isMuted ? 0 : volume;
      setPlayingId(id);
      void Promise.resolve(audio.play()).catch(() => {
        setPlayingId((current) => (current === id ? null : current));
      });
    }
  }

  const playableItems = tracks.length
    ? tracks.map((track) => ({ ...track, image: "", duration: "" }))
    : sampleWorks.map((work) => ({ id: work.id, title: work.title, url: work.audio, image: work.image, duration: work.duration }));
  const currentItem = playingId ? playableItems.find((item) => item.id === playingId) : undefined;

  function playAdjacent(direction: -1 | 1) {
    if (!playingId || playableItems.length === 0) return;
    const currentIndex = playableItems.findIndex((item) => item.id === playingId);
    const nextIndex = (currentIndex + direction + playableItems.length) % playableItems.length;
    togglePlay(playableItems[nextIndex].id);
  }

  function closePlayer() {
    if (playingId) {
      const audio = audioRefs.current[playingId];
      if (audio) { audio.pause(); audio.currentTime = 0; }
    }
    setPlayingId(null);
    setCurrentTime(0);
    setShowVolumeSlider(false);
  }

  function formatTime(seconds: number) {
    if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
    const minutes = Math.floor(seconds / 60);
    return `${minutes}:${Math.floor(seconds % 60).toString().padStart(2, "0")}`;
  }

  return <><section id={workspaceId} className="pb-8 pt-2 sm:pb-10">
    <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-6">
      <div className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-stone-700 bg-[#171513] p-3 shadow-[0_22px_70px_rgba(0,0,0,.22)] sm:p-5 lg:h-[720px]">
        <div className="mb-4 grid grid-cols-2 rounded-xl bg-[#102011] p-1.5">
          <button type="button" aria-pressed={mode === "separate_vocal"} onClick={() => setMode("separate_vocal")} className={`min-h-12 rounded-lg px-3 font-black transition ${mode === "separate_vocal" ? "bg-[#ff9f0a] text-stone-950" : "text-stone-300 hover:text-white"}`}><span>{copy.removeTab}</span></button>
          <button type="button" aria-pressed={mode === "split_stem"} onClick={() => setMode("split_stem")} className={`min-h-12 rounded-lg px-3 font-black transition ${mode === "split_stem" ? "bg-[#ff9f0a] text-stone-950" : "text-stone-300 hover:text-white"}`}><span>{copy.stemsTab}</span></button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto pr-1 sm:pr-2">
          <div className="rounded-xl border border-[#334128] bg-[#11100e] p-4">
            <div className="flex items-center gap-3"><span className="flex size-11 items-center justify-center rounded-xl bg-[#ff9f0a]/15 text-[#ffb640]"><FileAudio2 className="size-5" /></span><div><h2 className="font-black text-stone-100"><span>{copy.uploadTitle}</span></h2><p className="text-xs text-stone-500"><span>{copy.uploadHint}</span></p></div></div>
            <label className="mt-4 flex min-h-44 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-stone-600 bg-[#0f0e0d] p-4 text-center transition hover:border-[#ff9f0a] hover:bg-[#ff9f0a]/5">
              <Upload className="mb-3 size-7 text-stone-300" />
              <span className="max-w-full truncate font-black text-stone-100">{file ? file.name : copy.chooseAudio}</span>
              {file && <span className="mt-2 text-xs text-stone-400">{(file.size / 1024 / 1024).toFixed(2)} MB · {Math.floor(duration / 60)}:{String(Math.round(duration % 60)).padStart(2, "0")}</span>}
              <input type="file" accept=".mp3,.wav,.m4a,.mp4,audio/mpeg,audio/wav,audio/mp4,video/mp4" className="sr-only" onChange={(event) => void chooseFile(event.target.files?.[0])} />
            </label>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-stone-500"><span>{copy.uploadRules}</span></p>
              {file && <button type="button" onClick={reset} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-stone-600 px-3 text-xs font-bold text-stone-200 hover:border-[#ff9f0a]"><RotateCcw className="size-4" /><span>{copy.removeAudio}</span></button>}
            </div>
          </div>

          <div className="mt-5">
            <h2 className="font-black text-stone-100"><span>{copy.modeTitle}</span></h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <button type="button" aria-pressed={mode === "separate_vocal"} onClick={() => setMode("separate_vocal")} className={`min-h-28 rounded-xl border p-4 text-left transition ${mode === "separate_vocal" ? "border-[#ff9f0a] bg-[#ff9f0a]/10" : "border-stone-700 bg-[#11100e] hover:border-stone-500"}`}><MicOff className="mb-3 size-5 text-[#ffb640]" /><span className="block font-black text-stone-100">{copy.vocalMode}</span><span className="mt-1 block text-xs leading-relaxed text-stone-500">{copy.vocalHint}</span></button>
              <button type="button" aria-pressed={mode === "split_stem"} onClick={() => setMode("split_stem")} className={`min-h-28 rounded-xl border p-4 text-left transition ${mode === "split_stem" ? "border-[#ff9f0a] bg-[#ff9f0a]/10" : "border-stone-700 bg-[#11100e] hover:border-stone-500"}`}><Layers3 className="mb-3 size-5 text-[#ffb640]" /><span className="block font-black text-stone-100">{copy.stemsMode}</span><span className="mt-1 block text-xs leading-relaxed text-stone-500">{copy.stemsHint}</span></button>
            </div>
          </div>
          <p className="mt-5 text-xs leading-relaxed text-stone-500"><span>{copy.rights}</span></p>
        </div>

        <Button type="button" onClick={processAudio} disabled={busy} className="mt-5 min-h-14 w-full rounded-xl !bg-[#ff9f0a] text-base font-black !text-stone-950 hover:!bg-[#ffb239] disabled:opacity-60">{busy ? <LoaderCircle className="mr-2 size-5 animate-spin" /> : <MicOff className="mr-2 size-5" />}<span>{busy ? (phase === "uploading" ? copy.uploading : copy.processing) : mode === "separate_vocal" ? copy.process : copy.stemsTab}</span></Button>
      </div>

      <div translate="no" className="notranslate flex min-w-0 flex-col overflow-hidden rounded-2xl border border-stone-700 bg-[#171513] p-4 sm:p-6 lg:h-[720px]">
        {busy ? <div className="flex h-full flex-col"><h2 className="text-2xl font-black text-stone-100"><span>{phase === "uploading" ? copy.uploading : copy.processing}</span></h2><div className="mt-5 flex flex-1 flex-col items-center justify-center rounded-2xl border border-[#334128] bg-[#0f0e0d] p-6"><span className="flex size-24 items-center justify-center rounded-full bg-[#ff9f0a]/15 text-[#ffc45e] shadow-[0_0_70px_rgba(255,159,10,.2)]"><Layers3 className="size-12 animate-pulse" /></span><LoaderCircle className="mt-8 size-7 animate-spin text-[#ffb640]" /></div></div>
        : tracks.length ? <div className="flex h-full flex-col"><div className="flex items-center justify-between gap-3"><h2 className="text-2xl font-black text-stone-100"><span>{copy.resultTitle}</span></h2><button type="button" onClick={reset} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-stone-600 px-3 text-sm font-bold text-stone-200 hover:border-[#ff9f0a]"><RotateCcw className="size-4" /><span>{copy.another}</span></button></div><div className="mt-5 space-y-3 overflow-y-auto">{tracks.map((track) => { const isVocal = /vocal/i.test(track.id) || (/vocal/i.test(track.title) && !/no vocal|instrumental/i.test(track.title)); return <article key={track.id} className="rounded-xl border border-[#334128] bg-[#0f0e0d] p-4"><audio ref={(element) => { audioRefs.current[track.id] = element; }} src={track.url} preload="metadata" onEnded={() => { setPlayingId(null); setCurrentTime(0); }} onTimeUpdate={(event) => { if (playingId === track.id) setCurrentTime(event.currentTarget.currentTime); }} /><div className="flex items-center gap-3"><button type="button" onClick={() => togglePlay(track.id)} className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[#ff9f0a] text-stone-950" aria-label={playingId === track.id ? "Pause" : "Play"}>{playingId === track.id ? <Pause className="size-5" /> : <Play className="size-5" />}</button><button type="button" onClick={() => togglePlay(track.id)} className="min-w-0 flex-1 text-left"><h3 className="truncate font-black text-stone-100 hover:text-amber-300"><span>{track.title}</span></h3></button><GatedTrackDownloadButton href={track.url} label={copy.download} tool={currentHref === "/ai-stem-splitter" ? "ai_stem_splitter" : "ai_vocal_remover"} className="min-h-11 shrink-0 rounded-xl border border-[#ff9f0a]/60 bg-transparent px-3 font-black text-[#ffc45e] hover:bg-[#ff9f0a]/10" /></div><StudioHandoffBar audioUrl={track.url} title={track.title} sourceTool={currentHref} variant={isVocal ? "vocals" : "instrumental"} excludeHref={currentHref} /></article>; })}</div></div>
        : <div className="flex h-full flex-col"><h2 className="text-2xl font-black text-stone-100"><span>{copy.samples}</span></h2><div className="mt-5 grid min-h-0 grid-cols-2 content-start gap-3 overflow-y-auto sm:gap-4">{sampleWorks.map((work) => <article key={work.id} className="group relative aspect-square overflow-hidden rounded-xl border border-[#334128] bg-[#0f0e0d] transition hover:-translate-y-0.5 hover:border-[#ff9f0a]/70"><Image src={work.image} alt={`${work.title} audio sample`} fill sizes="(max-width:640px)45vw,25vw" className="object-cover transition group-hover:scale-105" /><audio ref={(element) => { audioRefs.current[work.id] = element; }} src={work.audio} preload="none" onEnded={() => { setPlayingId(null); setCurrentTime(0); }} onTimeUpdate={(event) => { if (playingId === work.id) setCurrentTime(event.currentTarget.currentTime); }} /><div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-transparent" /><button type="button" onClick={() => togglePlay(work.id)} className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 transition group-hover:opacity-100 focus:opacity-100" aria-label={playingId === work.id ? "Pause" : "Play"}>{playingId === work.id ? <Pause className="size-10 text-white" /> : <Play className="size-10 text-white" />}</button><div className="absolute bottom-0 left-0 right-0 p-3"><p className="truncate font-black text-white"><span>{work.title}</span></p><p className="text-sm font-bold text-white/70"><span>{work.duration}</span></p></div><span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-[#00c85a] px-2 py-1 text-xs font-black text-white"><CheckCircle2 className="size-3.5" /><span>{copy.complete}</span></span></article>)}</div></div>}
      </div>
    </div>
  </section>

  {currentItem && playingId && <div translate="no" className="notranslate fixed inset-x-3 bottom-3 z-50 mx-auto w-auto max-w-4xl sm:inset-x-6 sm:bottom-5">
    <div className="rounded-2xl border border-white/10 bg-[#050b20]/95 px-3 py-3 shadow-2xl backdrop-blur-xl sm:px-5">
      <div className="flex items-center gap-2 sm:gap-4">
        {currentItem.image ? <div className="relative size-11 shrink-0 overflow-hidden rounded-lg sm:size-14"><Image src={currentItem.image} alt={currentItem.title} fill sizes="56px" className="object-cover" /></div> : <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-[#ff9f0a]/15 text-[#ffc45e] sm:size-14"><FileAudio2 className="size-5" /></span>}
        <div className="min-w-0 flex-1"><p className="truncate text-sm font-black text-white"><span>{currentItem.title}</span></p><p className="text-xs text-white/55"><span>Producer AI</span></p></div>
        <div className="flex items-center gap-0.5">
          <button type="button" onClick={() => playAdjacent(-1)} className="flex size-9 items-center justify-center text-white/70 hover:text-white" aria-label="Previous"><SkipBack className="size-4" /></button>
          <button type="button" onClick={() => togglePlay(playingId)} className="flex size-10 items-center justify-center rounded-full bg-[#ff9f0a] text-stone-950 transition hover:scale-105" aria-label="Pause"><Pause className="size-4" /></button>
          <button type="button" onClick={() => playAdjacent(1)} className="flex size-9 items-center justify-center text-white/70 hover:text-white" aria-label="Next"><SkipForward className="size-4" /></button>
        </div>
        <div className="relative hidden sm:block">
          <button type="button" onClick={() => setShowVolumeSlider((shown) => !shown)} className="flex size-9 items-center justify-center text-white/70 hover:text-white" aria-label="Volume">{isMuted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}</button>
          {showVolumeSlider && <div className="absolute bottom-full right-0 mb-3 rounded-xl border border-white/10 bg-slate-950 p-3 shadow-2xl"><input type="range" min="0" max="1" step="0.01" value={isMuted ? 0 : volume} onChange={(event) => { const nextVolume = Number(event.target.value); setVolume(nextVolume); if (nextVolume > 0) setIsMuted(false); }} aria-label="Volume level" className="w-24 accent-[#ff9f0a]" /></div>}
        </div>
        <button type="button" onClick={() => setIsMuted((muted) => !muted)} className="flex size-9 items-center justify-center text-white/70 hover:text-white sm:hidden" aria-label="Mute">{isMuted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}</button>
        <button type="button" onClick={closePlayer} className="flex size-9 items-center justify-center text-white/70 hover:text-white" aria-label="Close"><X className="size-4" /></button>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <span className="w-9 text-[10px] font-mono text-white/55">{formatTime(currentTime)}</span>
        <input type="range" min="0" max={audioRefs.current[playingId]?.duration || 0} value={currentTime} onChange={(event) => { const nextTime = Number(event.target.value); const audio = audioRefs.current[playingId]; if (audio) audio.currentTime = nextTime; setCurrentTime(nextTime); }} aria-label="Playback position" className="h-1 min-w-0 flex-1 cursor-pointer accent-[#ff9f0a]" />
        <span className="w-9 text-right text-[10px] font-mono text-white/55">{currentItem.duration || formatTime(audioRefs.current[playingId]?.duration || 0)}</span>
      </div>
    </div>
  </div>}
  </>;
}
