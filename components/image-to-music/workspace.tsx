"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, ImagePlus, LoaderCircle, Music2, Pause, Play, RotateCcw, Sparkles, Upload } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useAppContext } from "@/contexts/app";
import { GatedTrackDownloadButton } from "@/components/music/gated-track-download-button";
import type { ImageToMusicCopy } from "./copy";

type TaskState = "idle" | "analyzing" | "processing" | "completed" | "failed";
type Track = { id?: string; title?: string; audio_url: string; duration?: number };

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_DETAIL_LENGTH = 500;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const lyricLanguages = ["English", "Spanish", "Portuguese", "German", "Dutch", "Korean", "Thai"];
const sampleWorks = [
  { id: "sample-1", title: "Golden Horizon", duration: "3:28", image: "/imgs/showworks/1.jpeg", audio: "/audio/showworks/1.mp3" },
  { id: "sample-2", title: "Midnight Drive", duration: "3:42", image: "/imgs/showworks/2.webp", audio: "/audio/showworks/2.mp3" },
  { id: "sample-3", title: "Quiet Focus", duration: "4:05", image: "/imgs/showworks/3.webp", audio: "/audio/showworks/3.mp3" },
  { id: "sample-4", title: "Neon Motion", duration: "4:12", image: "/imgs/showworks/4.webp", audio: "/audio/showworks/4.mp3" },
];

function createClientRequestId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID().replace(/-/g, "");
  return `${Date.now()}_${Math.random().toString(36).slice(2)}_${Math.random().toString(36).slice(2)}`;
}

export function ImageToMusicWorkspace({ copy }: { copy: ImageToMusicCopy }) {
  const { openSignModal, openPricingModal } = useAppContext();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [detail, setDetail] = useState("");
  const [instrumental, setInstrumental] = useState(false);
  const [language, setLanguage] = useState("English");
  const [state, setState] = useState<TaskState>("idle");
  const [progress, setProgress] = useState(0);
  const [generationId, setGenerationId] = useState("");
  const [tracks, setTracks] = useState<Track[]>([]);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const audioRefs = useRef<Record<string, HTMLAudioElement | null>>({});
  const pollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const busy = state === "analyzing" || state === "processing";

  const showError = useCallback((key?: string) => {
    toast.error(<span>{copy.errors[key || ""] || copy.errors.default}</span>);
  }, [copy.errors]);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
    if (pollTimer.current) clearTimeout(pollTimer.current);
    Object.values(audioRefs.current).forEach((audio) => audio?.pause());
  }, [preview]);

  useEffect(() => {
    if (!busy) return;
    const timer = window.setInterval(() => setProgress((value) => value >= 92 ? value : value + Math.max(1, Math.round((92 - value) / 10))), 900);
    return () => window.clearInterval(timer);
  }, [busy]);

  const pollStatus = useCallback(async (id: string, statusEndpoint = "/api/music-task-status") => {
    try {
      const response = await fetch(`${statusEndpoint}?generation_id=${encodeURIComponent(id)}`, { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok || !payload?.success) throw new Error(payload?.error || "generation_failed");
      const taskStatus = String(payload.data?.status || "");
      if (taskStatus === "completed") {
        const received = Array.isArray(payload.data?.music_tracks)
          ? payload.data.music_tracks.filter((track: Track) => Boolean(track?.audio_url))
          : [];
        const fallback = payload.data?.generated_music_url
          ? [{ id, title: copy.result, audio_url: payload.data.generated_music_url, duration: payload.data.duration }]
          : [];
        setTracks(received.length ? received : fallback);
        setProgress(100);
        setState("completed");
        return;
      }
      if (taskStatus === "failed") {
        setState("failed");
        showError(payload.data?.error_message || "generation_failed");
        return;
      }
      pollTimer.current = setTimeout(() => void pollStatus(id, statusEndpoint), 3500);
    } catch (error) {
      console.error("Image-to-music status check failed", error);
      pollTimer.current = setTimeout(() => void pollStatus(id, statusEndpoint), 5000);
    }
  }, [copy.result, showError]);

  function handleFile(nextFile: File | null) {
    if (!nextFile) return;
    if (!ALLOWED_TYPES.has(nextFile.type)) return showError("invalid_image_format");
    if (nextFile.size > MAX_IMAGE_BYTES) return showError("image_too_large");
    if (preview) URL.revokeObjectURL(preview);
    setFile(nextFile);
    setPreview(URL.createObjectURL(nextFile));
    setTracks([]);
    setState("idle");
  }

  async function handleSubmit() {
    if (busy) return;
    if (!file) return showError("image_required");
    if (detail.length > MAX_DETAIL_LENGTH) return showError("detail_too_long");
    setTracks([]);
    setProgress(8);
    setState("analyzing");
    try {
      const formData = new FormData();
      formData.set("image", file);
      formData.set("detail", detail.trim());
      formData.set("instrumental", String(instrumental));
      formData.set("language", language);
      const analysisResponse = await fetch("/api/image-to-music/analyze", { method: "POST", body: formData });
      const analysis = await analysisResponse.json();
      if (!analysisResponse.ok || !analysis?.success || !analysis.data?.prompt) throw new Error(analysis?.error || "image_analysis_failed");

      setState("processing");
      setProgress(24);
      const genBody = {
        prompt: String(analysis.data.prompt), tags: "", title: "", mv: "chirp-v4",
        make_instrumental: instrumental, is_lyrics_mode: false, client_request_id: createClientRequestId(),
      };
      let generationResponse = await fetch("/api/generate-music", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(genBody),
      });
      let generation = await generationResponse.json();
      let statusEndpoint = "/api/music-task-status";
      if (!generationResponse.ok && generation?.error === "free_users_use_runware") {
        generationResponse = await fetch("/api/generate-music-runware", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...genBody, client_request_id: createClientRequestId() }),
        });
        generation = await generationResponse.json();
        statusEndpoint = "/api/music-task-status-runware";
      }
      if (!generationResponse.ok || !generation?.success || !generation.generation_id) throw new Error(generation?.error || "generation_failed");
      setGenerationId(String(generation.generation_id));
      void pollStatus(String(generation.generation_id), generation.status_endpoint || statusEndpoint);
    } catch (error) {
      const key = error instanceof Error ? error.message : "generation_failed";
      setState("failed");
      showError(key);
      if (key === "sign_in_required") openSignModal("image_to_music");
      if (key === "insufficient_credits" || key === "free_users_use_runware") {
        openPricingModal("image_to_music", { reason: key, tool: "image_to_music" });
      }
    }
  }

  function reset() {
    if (pollTimer.current) clearTimeout(pollTimer.current);
    setState("idle"); setProgress(0); setGenerationId(""); setTracks([]); setPlayingId(null);
  }

  function togglePlay(id: string) {
    Object.entries(audioRefs.current).forEach(([key, audio]) => { if (key !== id) audio?.pause(); });
    const audio = audioRefs.current[id];
    if (!audio) return;
    if (playingId === id) { audio.pause(); setPlayingId(null); }
    else {
      setPlayingId(id);
      void Promise.resolve(audio.play()).catch(() => {
        setPlayingId((current) => (current === id ? null : current));
      });
    }
  }

  return <section id="image-to-music-workspace" className="bg-[#0f0e0d] pb-12 pt-4 sm:pb-16">
    <div className="mx-auto w-full max-w-[1500px] px-3 sm:px-5 lg:px-8">
      <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-6">
        <div className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-stone-700 bg-[#171513] p-3 shadow-[0_22px_70px_rgba(0,0,0,.22)] sm:p-5 lg:h-[720px]">
          <div className="min-h-0 flex-1 overflow-y-auto pr-1 sm:pr-2">
            <div className="rounded-xl border border-[#334128] bg-[#11100e] p-4">
              <div className="flex items-center gap-3"><span className="flex size-11 items-center justify-center rounded-xl bg-[#ff9f0a]/15 text-[#ffb640]"><ImagePlus className="size-5" /></span><h2 className="font-black text-stone-100"><span>{copy.uploadTitle}</span></h2></div>
              <label className="relative mt-4 flex min-h-56 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed border-stone-600 bg-[#0f0e0d] p-4 text-center transition hover:border-[#ff9f0a] hover:bg-[#ff9f0a]/5">
                {preview ? <Image src={preview} alt="Selected image preview" fill unoptimized className="object-contain p-2" /> : <><Upload className="mb-2 size-7 text-stone-300" /><span className="font-black text-stone-100">{copy.chooseImage}</span></>}
                <input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" className="sr-only" onChange={(event) => handleFile(event.target.files?.[0] || null)} />
              </label>
              <p className="mt-3 text-center text-xs text-stone-500"><span>{copy.imageRules}</span></p>
            </div>

            <label className="mt-5 block"><span className="mb-2 flex items-center justify-between gap-3 text-sm font-black text-stone-200"><span>{copy.detailLabel}</span><span className={detail.length > MAX_DETAIL_LENGTH ? "text-red-400" : "text-stone-400"}>{detail.length}/{MAX_DETAIL_LENGTH}</span></span><textarea value={detail} onChange={(event) => setDetail(event.target.value)} placeholder={copy.detailPlaceholder} className="min-h-32 w-full resize-y rounded-xl border border-[#334128] bg-[#0f0e0d] p-4 text-stone-100 outline-none placeholder:text-stone-600 focus:border-[#ff9f0a]" /><span className="mt-2 block text-xs leading-relaxed text-stone-500">{copy.detailHint}</span></label>

            <div className="mt-5 flex items-center justify-between gap-4 rounded-xl border border-[#334128] bg-[#11100e] p-4"><div><p className="font-black text-stone-100"><span>{copy.instrumental}</span></p><p className="text-xs text-stone-500"><span>{copy.instrumentalHint}</span></p></div><button type="button" role="switch" aria-checked={instrumental} onClick={() => setInstrumental((value) => !value)} className={`relative h-7 w-12 rounded-full transition ${instrumental ? "bg-[#ff9f0a]" : "bg-stone-700"}`}><span className={`absolute top-1 size-5 rounded-full bg-white transition ${instrumental ? "left-6" : "left-1"}`}><span className="sr-only">{copy.instrumental}</span></span></button></div>
            {!instrumental && <label className="mt-5 block"><span className="mb-2 block text-sm font-black text-stone-200">{copy.language}</span><select value={language} onChange={(event) => setLanguage(event.target.value)} className="min-h-12 w-full rounded-xl border border-[#334128] bg-[#0f0e0d] px-4 text-stone-100 outline-none focus:border-[#ff9f0a]">{lyricLanguages.map((item) => <option key={item}>{item}</option>)}</select></label>}
          </div>
          <Button type="button" onClick={handleSubmit} disabled={busy} className="mt-5 min-h-14 w-full rounded-xl !bg-[#ff9f0a] text-base font-black !text-stone-950 hover:!bg-[#ffb239] disabled:opacity-60">{busy ? <LoaderCircle className="mr-2 size-5 animate-spin" /> : <Sparkles className="mr-2 size-5" />}<span>{state === "analyzing" ? copy.analyzing : state === "processing" ? copy.generating : copy.generate}</span></Button>
        </div>

        <div translate="no" className="notranslate flex min-w-0 flex-col overflow-hidden rounded-2xl border border-stone-700 bg-[#171513] p-4 sm:p-6 lg:h-[720px]">
          {busy ? <div className="flex h-full flex-col"><h2 className="text-2xl font-black text-stone-100"><span>{state === "analyzing" ? copy.analyzing : copy.generating}</span></h2><div className="mt-6 flex flex-1 flex-col items-center justify-center rounded-2xl border border-[#334128] bg-[#0f0e0d] p-6"><span className="flex size-24 items-center justify-center rounded-full bg-[#ff9f0a]/15 text-[#ffc45e] shadow-[0_0_70px_rgba(255,159,10,.2)]"><Music2 className="size-12 animate-pulse" /></span><div className="mt-8 h-2 w-full max-w-md overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-[#ff9f0a] to-[#ffe0a3] transition-all" style={{ width: `${Math.max(8, progress)}%` }} /></div><p className="mt-2 text-sm text-stone-400"><span>{progress}%</span></p></div></div>
          : tracks.length ? <div className="flex h-full flex-col"><div className="flex items-center justify-between gap-3"><h2 className="text-2xl font-black text-stone-100"><span>{copy.result}</span></h2><button type="button" onClick={reset} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-stone-600 px-3 text-sm font-bold text-stone-200 hover:border-[#ff9f0a]"><RotateCcw className="size-4" /><span>{copy.another}</span></button></div><div className="mt-5 space-y-3 overflow-y-auto">{tracks.map((track, index) => { const id = track.id || `${generationId}-${index}`; return <article key={id} className="rounded-xl border border-[#334128] bg-[#0f0e0d] p-4"><div className="flex items-center gap-3"><button type="button" onClick={() => togglePlay(id)} className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[#ff9f0a] text-stone-950" aria-label={playingId === id ? "Pause" : "Play"}>{playingId === id ? <Pause className="size-5" /> : <Play className="size-5" />}</button><button type="button" onClick={() => togglePlay(id)} className="min-w-0 flex-1 text-left"><h3 className="truncate font-black text-stone-100 hover:text-amber-300"><span>{track.title || `${copy.result} ${index + 1}`}</span></h3></button><GatedTrackDownloadButton href={track.audio_url} label={copy.download} tool="image_to_music" className="min-h-11 shrink-0 rounded-xl border border-[#ff9f0a]/60 bg-transparent px-3 font-black text-[#ffc45e] hover:bg-[#ff9f0a]/10" /></div><audio ref={(element) => { audioRefs.current[id] = element; }} controls preload="metadata" src={track.audio_url} onPlay={() => setPlayingId(id)} onPause={() => setPlayingId((curr) => (curr === id ? null : curr))} onEnded={() => setPlayingId(null)} className="mt-3 w-full" /></article>; })}</div></div>
          : <div className="flex h-full flex-col"><h2 className="text-2xl font-black text-stone-100"><span>{copy.samples}</span></h2><div className="mt-5 grid min-h-0 grid-cols-2 content-start gap-3 overflow-y-auto sm:gap-4">{sampleWorks.map((work) => <article key={work.id} className="group relative aspect-square overflow-hidden rounded-xl border border-[#334128] bg-[#0f0e0d] transition hover:-translate-y-0.5 hover:border-[#ff9f0a]/70"><Image src={work.image} alt={`${work.title} sample`} fill sizes="(max-width:640px)45vw,25vw" className="object-cover transition group-hover:scale-105" /><audio ref={(element) => { audioRefs.current[work.id] = element; }} src={work.audio} preload="none" onEnded={() => setPlayingId(null)} /><div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/95 via-black/30 to-black/15" /><button type="button" onClick={() => togglePlay(work.id)} className="absolute inset-0 flex items-center justify-center bg-black/25 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100" aria-label={playingId === work.id ? "Pause" : "Play"}><span className="flex size-11 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm">{playingId === work.id ? <Pause className="size-5 text-white" /> : <Play className="size-5 translate-x-0.5 text-white" />}</span></button><div className="pointer-events-none absolute bottom-0 left-0 right-0 p-2.5 sm:p-3"><p className="truncate text-sm font-black text-white sm:text-base"><span>{work.title}</span></p><p className="text-xs font-bold text-white/75 sm:text-sm"><span>{work.duration}</span></p></div><span className="pointer-events-none absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-[#00c85a]/95 px-2 py-0.5 text-[10px] font-black text-white shadow sm:px-2 sm:py-1 sm:text-xs"><CheckCircle2 className="size-3 sm:size-3.5" /><span>Complete</span></span></article>)}</div></div>}
        </div>
      </div>
    </div>
  </section>;
}
