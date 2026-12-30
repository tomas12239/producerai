"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Download, FileAudio, Loader2, Mic2, Music2, Pause, Play, Trash2, Upload } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useSession } from "next-auth/react";
import { useAppContext } from "@/contexts/app";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { versionStaticAudio } from "@/lib/static-media";
import { consumeStudioHandoff, fetchHandoffAudioAsFile } from "@/lib/studio-handoff";
import { StudioHandoffBar } from "@/components/music/studio-handoff-bar";
import { GatedTrackDownloadButton } from "@/components/music/gated-track-download-button";
import { clearToolDraft, loadToolDraft, saveToolDraft } from "@/lib/tool-draft-storage";
import {
  prepareAudioFileForStudio,
  RUNWARE_SAFE_MAX_SECONDS,
} from "@/lib/client-audio-transcode";
import type { AddVocalsCopy } from "./copy";

const DRAFT_KEY = "producerai_draft_add_vocals_v1";

const MAX_BYTES = 10 * 1024 * 1024;
const MAX_SECONDS = 8 * 60;
const MAX_TITLE_LENGTH = 80;
const MIN_LYRICS_LENGTH = 10;
const MAX_LYRICS_LENGTH = 5000;
const MIN_STYLE_LENGTH = 3;
const MAX_STYLE_LENGTH = 1000;
const MAX_STYLE_SELECTIONS = 3;
const ALLOWED_EXTENSION = /\.(mp3|wav|m4a|mp4)$/i;

const SAMPLE_WORKS = [
  { id: 1, title: "Heartbreak Souvenirs", duration: "4:12", image: "/imgs/showworks/1.jpeg", audio: "/audio/showworks/1.mp3" },
  { id: 2, title: "K Bye", duration: "3:42", image: "/imgs/showworks/2.webp", audio: "/audio/showworks/2.mp3" },
  { id: 3, title: "Summer Dreams", duration: "3:28", image: "/imgs/showworks/3.webp", audio: "/audio/showworks/3.mp3" },
  { id: 4, title: "Neon Nights", duration: "4:05", image: "/imgs/showworks/4.webp", audio: "/audio/showworks/4.mp3" },
] as const;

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

function AudioPicker({ value, copy, disabled, maxSeconds, onChange }: { value: PickedAudio | null; copy: AddVocalsCopy; disabled: boolean; maxSeconds: number; onChange: (value: PickedAudio | null) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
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

  return <section className="rounded-[10px] border border-[#334128] bg-[#0f0e0d] p-4 sm:p-5">
    <div className="mb-4 flex items-start gap-3">
      <div className="rounded-xl bg-[#ff9f0a]/15 p-2.5 text-[#ff9f0a]"><FileAudio className="size-5" /></div>
      <div className="min-w-0"><h3 className="font-bold text-white"><span>{copy.sourceAudio}</span></h3><p className="text-sm text-white/55"><span>{copy.sourceAudioHint}</span></p></div>
    </div>
    <input ref={inputRef} type="file" accept=".mp3,.wav,.m4a,.mp4,audio/mpeg,audio/wav,audio/mp4" className="sr-only" onChange={(event) => void selectFile(event.target.files?.[0])} />
    {value ? <div className="space-y-3">
      <audio controls preload="metadata" src={value.previewUrl} className="h-10 w-full max-w-full" />
      <div className="flex min-w-0 items-center justify-between gap-3"><span className="truncate text-sm text-white/75">{value.file.name}</span><span className="shrink-0 text-xs text-white/45"><span>{Math.floor(value.duration / 60)}</span><span>:</span><span>{String(Math.floor(value.duration % 60)).padStart(2, "0")}</span></span></div>
      <div className="flex gap-2"><Button type="button" variant="secondary" className="min-h-11 flex-1" disabled={disabled} onClick={() => inputRef.current?.click()}><span>{copy.replaceFile}</span></Button><Button type="button" variant="outline" size="icon" className="size-11 shrink-0" disabled={disabled} aria-label={copy.removeFile} onClick={() => { URL.revokeObjectURL(value.previewUrl); onChange(null); }}><Trash2 className="size-4" /></Button></div>
    </div> : <Button type="button" variant="outline" className="h-28 w-full rounded-[10px] border-dashed border-white/20 bg-black/15 hover:border-[#ff9f0a]/70 hover:bg-white/5" disabled={disabled} onClick={() => inputRef.current?.click()}><span className="flex flex-col items-center gap-2"><Upload className="size-5" /><span>{copy.chooseFile}</span></span></Button>}
  </section>;
}

function SampleWorksPanel({ title, completeLabel }: { title: string; completeLabel: string }) {
  const [playingId, setPlayingId] = useState<number | null>(null);
  const audioRefs = useRef<Record<number, HTMLAudioElement | null>>({});

  useEffect(() => () => {
    Object.values(audioRefs.current).forEach((audio) => audio?.pause());
  }, []);

  const togglePlay = (id: number) => {
    Object.entries(audioRefs.current).forEach(([key, audio]) => {
      if (Number(key) !== id && audio) {
        audio.pause();
        audio.currentTime = 0;
      }
    });
    const audio = audioRefs.current[id];
    if (!audio) return;
    if (playingId === id) {
      audio.pause();
      setPlayingId(null);
      return;
    }
    void audio.play().then(() => setPlayingId(id)).catch(() => setPlayingId(null));
  };

  return <div className="flex h-full min-h-0 w-full flex-col">
    <h2 className="mb-5 flex-shrink-0 text-2xl font-black text-[#f4efe7] sm:text-3xl"><span>{title}</span></h2>
    <div className="min-h-0 flex-1 overflow-y-auto pr-1">
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        {SAMPLE_WORKS.map((work) => <article key={work.id} className="group relative aspect-square min-w-0 overflow-hidden rounded-[14px] border border-[#334128] bg-[#0f0e0d] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#ff9f0a]/80 hover:shadow-[0_0_28px_rgba(245,158,11,0.18)] focus-within:border-[#ff9f0a]">
          <Image src={work.image} alt={`${work.title} - Producer AI sample track`} fill priority={work.id === 1} sizes="(max-width: 640px) 44vw, 22vw" className="object-cover transition-transform duration-300 group-hover:scale-105" />
          <audio ref={(element) => { audioRefs.current[work.id] = element; }} src={versionStaticAudio(work.audio)} preload="none" onEnded={() => setPlayingId(null)} />
          <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black via-black/65 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 z-10 p-3 sm:p-4"><h3 className="truncate text-base font-black text-white sm:text-xl"><span>{work.title}</span></h3><p className="text-sm font-semibold text-white/85"><span>{work.duration}</span></p></div>
          <span className="absolute right-2 top-2 z-20 inline-flex items-center gap-1 rounded-full bg-[#00c85a] px-2 py-1 text-[10px] font-bold text-white shadow sm:right-3 sm:top-3 sm:px-3 sm:text-xs"><CheckCircle2 className="size-3.5" /><span>{completeLabel}</span></span>
          <button type="button" aria-label={`${playingId === work.id ? "Pause" : "Play"} ${work.title}`} onClick={() => togglePlay(work.id)} className="absolute inset-0 z-20 flex items-center justify-center bg-black/35 opacity-0 outline-none transition-opacity hover:opacity-100 focus-visible:opacity-100"><span className="flex size-12 items-center justify-center rounded-full bg-black/65 text-white shadow-xl">{playingId === work.id ? <Pause className="size-6" /> : <Play className="ml-0.5 size-6" />}</span></button>
        </article>)}
      </div>
    </div>
  </div>;
}

export function AddVocalsForm({ copy }: { copy: AddVocalsCopy }) {
  const t = useTranslations("upload");
  const commonT = useTranslations("common");
  const { status: sessionStatus } = useSession();
  const { openSignModal, openPricingModal, user } = useAppContext();
  const isPaidUser = Boolean(user?.credits?.is_recharged);
  const maxAudioSeconds = isPaidUser ? MAX_SECONDS : RUNWARE_SAFE_MAX_SECONDS;
  const [audio, setAudio] = useState<PickedAudio | null>(null);
  const [title, setTitle] = useState("");
  const [lyrics, setLyrics] = useState("");
  const [style, setStyle] = useState("");
  const [styleTags, setStyleTags] = useState<string[]>([]);
  const [stage, setStage] = useState<Stage>("idle");
  const [generationId, setGenerationId] = useState("");
  const [tracks, setTracks] = useState<ResultTrack[]>([]);
  const audioRef = useRef<PickedAudio | null>(null);
  const submittingRef = useRef(false);
  const busy = ["uploading", "creating", "processing", "finalizing"].includes(stage);
  const progress = stage === "uploading" ? 18 : stage === "creating" ? 36 : stage === "processing" ? 72 : stage === "finalizing" ? 92 : 0;
  const styleOptions = [
    { value: "Pop", label: t("genres.pop") }, { value: "Rock", label: t("genres.rock") }, { value: "Jazz", label: t("genres.jazz") }, { value: "R&B", label: t("genres.r_and_b") },
    { value: "Electronic", label: t("genres.electronic") }, { value: "Folk", label: t("genres.folk") }, { value: "Hip Hop", label: t("genres.hip_hop") }, { value: "Classical", label: t("genres.classical") },
  ];

  const draftLoadedRef = useRef(false);
  useEffect(() => { audioRef.current = audio; }, [audio]);
  useEffect(() => {
    const saved = loadToolDraft<{ title?: string; lyrics?: string; style?: string; styleTags?: string[] }>(DRAFT_KEY);
    if (saved) {
      if (typeof saved.title === "string" && saved.title) setTitle(saved.title.slice(0, MAX_TITLE_LENGTH));
      if (typeof saved.lyrics === "string" && saved.lyrics) setLyrics(saved.lyrics.slice(0, MAX_LYRICS_LENGTH));
      if (typeof saved.style === "string" && saved.style) setStyle(saved.style.slice(0, MAX_STYLE_LENGTH));
      if (Array.isArray(saved.styleTags) && saved.styleTags.length) setStyleTags(saved.styleTags.slice(0, MAX_STYLE_SELECTIONS));
    }
    draftLoadedRef.current = true;
  }, []);
  useEffect(() => {
    if (!draftLoadedRef.current) return;
    if (title.trim() || lyrics.trim() || style.trim() || styleTags.length > 0) {
      saveToolDraft(DRAFT_KEY, { title, lyrics, style, styleTags });
    }
  }, [title, lyrics, style, styleTags]);
  useEffect(() => () => { if (audioRef.current) URL.revokeObjectURL(audioRef.current.previewUrl); }, []);
  useEffect(() => {
    const handoff = consumeStudioHandoff();
    if (!handoff) return;
    if (handoff.kind === "lyrics" && handoff.lyrics) {
      setLyrics(handoff.lyrics.slice(0, MAX_LYRICS_LENGTH));
      if (handoff.title) setTitle(handoff.title.slice(0, MAX_TITLE_LENGTH));
      toast.success(<span>Lyrics loaded into Add Vocals Studio!</span>);
      return;
    }
    if (handoff.kind === "audio" && handoff.audioUrl) {
      let cancelled = false;
      void fetchHandoffAudioAsFile(handoff.audioUrl, handoff.title, handoff.r2Key)
        .then(async (loaded) => {
          if (cancelled) return;
          const duration = await readDuration(loaded).catch(() => handoff.duration || 120);
          if (cancelled) return;
          setAudio({ file: loaded, duration: Math.min(MAX_SECONDS - 1, Math.max(1, duration)), previewUrl: URL.createObjectURL(loaded) });
          if (handoff.title && !title) setTitle(handoff.title.slice(0, MAX_TITLE_LENGTH));
          toast.success(<span>Loaded instrumental from Studio: {handoff.title || loaded.name}</span>);
        })
        .catch(() => {});
      return () => { cancelled = true; };
    }
  }, []);

  useEffect(() => {
    if (!generationId || !["processing", "finalizing"].includes(stage)) return;
    let stopped = false;
    let tries = 0;
    const poll = async () => {
      if (stopped || ++tries > 300) {
        if (!stopped) { setStage("failed"); toast.error(<span>{copy.timeout}</span>); }
        return;
      }
      try {
        const response = await fetch(`/api/add-vocals-to-music/status?generation_id=${encodeURIComponent(generationId)}`);
        const payload = await response.json();
        const state = payload?.data?.status;
        if (state === "completed") {
          const nextTracks = Array.isArray(payload.data.music_tracks) && payload.data.music_tracks.length ? payload.data.music_tracks : payload.data.generated_music_url ? [{ audio_url: payload.data.generated_music_url }] : [];
          setTracks(nextTracks); setStage("completed"); toast.success(<span>{copy.complete}</span>); return;
        }
        if (state === "failed") {
          const errorMessage = payload?.data?.error_message;
          const message = errorMessage === "generated_audio_too_large" ? copy.tooLarge : errorMessage === "generated_audio_too_long" ? copy.tooLong : errorMessage === "lyrics_rejected" ? copy.lyricsRejected : errorMessage === "audio_matched_existing_work" ? copy.matchedAudio : errorMessage === "provider_rate_limited" ? copy.providerRate : copy.provider;
          setStage("failed"); toast.error(<span>{message}</span>); return;
        }
        setStage(state === "finalizing" ? "finalizing" : "processing");
      } catch { /* A later poll can recover from a temporary network error. */ }
      window.setTimeout(poll, 2000);
    };
    void poll();
    return () => { stopped = true; };
  }, [copy, generationId, stage]);

  const upload = async (picked: PickedAudio) => {
    const body = new FormData(); body.append("audio", picked.file);
    const response = await fetch("/api/add-vocals-to-music/upload", { method: "POST", body });
    const payload = await response.json();
    if (!response.ok || !payload?.success || !payload?.data?.url) throw new Error(payload?.error || "upload_failed");
    return payload.data.url as string;
  };

  const generate = async () => {
    if (submittingRef.current) return;
    if (!audio) return toast.error(<span>{copy.audioRequired}</span>);
    const normalizedTitle = title.trim();
    const normalizedLyrics = lyrics.trim();
    const normalizedStyle = style.trim();
    if (!normalizedTitle) return toast.error(<span>{copy.titleRequired}</span>);
    if (normalizedTitle.length > MAX_TITLE_LENGTH) return toast.error(<span>{copy.titleTooLong}</span>);
    if (normalizedLyrics.length < MIN_LYRICS_LENGTH) return toast.error(<span>{copy.lyricsTooShort}</span>);
    if (normalizedLyrics.length > MAX_LYRICS_LENGTH) return toast.error(<span>{copy.lyricsTooLong}</span>);
    const combinedStyle = [styleTags.join(", "), normalizedStyle].filter(Boolean).join(". ");
    if (combinedStyle.length < MIN_STYLE_LENGTH) return toast.error(<span>{copy.styleTooShort}</span>);
    if (combinedStyle.length > MAX_STYLE_LENGTH) return toast.error(<span>{copy.styleTooLong}</span>);
    if (sessionStatus !== "authenticated") { toast.error(<span>{copy.signIn}</span>); openSignModal("add_vocals_to_music"); return; }
    submittingRef.current = true; setTracks([]); setGenerationId(""); setStage("uploading");
    try {
      const sourceUrl = await upload(audio);
      setStage("creating");
      const response = await fetch("/api/add-vocals-to-music/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ source_audio_url: sourceUrl, source_audio_duration: audio.duration, title: normalizedTitle, lyrics: normalizedLyrics, style: normalizedStyle, style_tags: styleTags, client_request_id: crypto.randomUUID().replaceAll("-", "") }) });
      const payload = await response.json();
      if (!response.ok || !payload?.success) {
        const isPaywallError = [402, 403].includes(response.status) || payload?.error === "insufficient_credits" || payload?.error === "paid_account_required" || payload?.error === "free_users_use_runware";
        if (isPaywallError) openPricingModal("add_vocals_to_music", { reason: payload?.error || "credits", tool: "add_vocals_to_music" });
        const messages: Record<string, string> = { insufficient_credits: copy.credits, paid_account_required: copy.paidAccount, free_users_use_runware: copy.paidAccount, too_many_active_generations: copy.tooMany, title_required: copy.titleRequired, title_too_long: copy.titleTooLong, lyrics_too_short: copy.lyricsTooShort, lyrics_too_long: copy.lyricsTooLong, style_too_short: copy.styleTooShort, style_too_long: copy.styleTooLong, invalid_style_tags: copy.styleTooMany, invalid_audio_duration: copy.tooLong, lyrics_rejected: copy.lyricsRejected, audio_matched_existing_work: copy.matchedAudio, provider_rate_limited: copy.providerRate, submission_unknown: copy.generating };
        if (payload?.generation_id && payload?.error === "submission_unknown") { setGenerationId(payload.generation_id); setStage("processing"); return; }
        if (isPaywallError) {
          setStage("failed");
          toast.error(<span>{messages[payload?.error] || copy.credits}</span>, {
            action: { label: "Upgrade", onClick: () => openPricingModal("add_vocals_to_music_toast", { reason: payload?.error || "credits", tool: "add_vocals_to_music" }) },
          });
          return;
        }
        throw new Error(messages[payload?.error] || copy.provider);
      }
      clearToolDraft(DRAFT_KEY);
      setGenerationId(payload.generation_id); setStage("processing");
    } catch (error) {
      setStage("failed");
      const code = error instanceof Error ? error.message : "upload_failed";
      const messages: Record<string, string> = { invalid_audio_format: copy.invalidFormat, audio_too_large: copy.tooLarge, audio_unreadable: copy.unreadable, sign_in_required: copy.signIn, upload_failed: copy.uploadFailed };
      toast.error(<span>{messages[code] || (Object.values(copy).includes(code) ? code : copy.generic)}</span>);
    } finally { submittingRef.current = false; }
  };

  const stageText = stage === "uploading" ? copy.statusUpload : stage === "creating" ? copy.statusCreate : stage === "processing" ? copy.statusProcess : stage === "finalizing" ? copy.statusFinal : "";

  return <div className="grid min-w-0 w-full grid-cols-1 gap-4 md:gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-8">
    <div className="flex min-w-0 flex-col overflow-hidden rounded-lg border bg-card shadow-sm lg:h-[760px]" style={{ padding: "clamp(1rem, 2vw, 1.75rem)" }}>
      <div className="flex min-h-0 flex-1 flex-col"><div className="min-h-0 flex-1 overflow-y-auto pr-1"><div className="space-y-5 pr-1 sm:space-y-6">
        <AudioPicker value={audio} copy={copy} disabled={busy} maxSeconds={maxAudioSeconds} onChange={setAudio} /><p className="text-center text-xs text-white/45"><span>{copy.uploadLimits}</span></p>
        <div className="space-y-2"><div className="flex items-center justify-between gap-3"><Label htmlFor="add-vocals-title" className="text-lg font-black text-[#f4efe7]"><span>{copy.songTitle}</span></Label><span className={`text-xs ${title.length > MAX_TITLE_LENGTH ? "text-red-400" : "text-[#aebb9e]"}`}><span>{title.length}</span><span>/</span><span>{MAX_TITLE_LENGTH}</span></span></div><Input id="add-vocals-title" value={title} disabled={busy} maxLength={MAX_TITLE_LENGTH + 20} placeholder={copy.songTitlePlaceholder} onChange={(event) => setTitle(event.target.value)} className="h-12 rounded-[10px] border-[#334128] bg-[#0f0e0d] text-[#f4efe7] placeholder:text-[#575d51] focus-visible:ring-[#ff9f0a]" /></div>
        <div className="space-y-2"><div className="flex items-start justify-between gap-3"><div><Label htmlFor="add-vocals-lyrics" className="text-lg font-black text-[#f4efe7]"><span>{copy.lyrics}</span></Label><p className="mt-1 text-xs text-white/50"><span>{copy.lyricsHint}</span></p></div><span className={`shrink-0 text-xs ${lyrics.length > MAX_LYRICS_LENGTH ? "text-red-400" : "text-[#aebb9e]"}`}><span>{lyrics.length}</span><span>/</span><span>{MAX_LYRICS_LENGTH}</span></span></div><Textarea id="add-vocals-lyrics" value={lyrics} disabled={busy} rows={8} placeholder={copy.lyricsPlaceholder} onChange={(event) => setLyrics(event.target.value)} className="min-h-44 resize-y rounded-[10px] border-[#334128] bg-[#0f0e0d] text-[#f4efe7] placeholder:text-[#575d51] focus-visible:ring-[#ff9f0a]" /></div>
        <div className="space-y-2"><div className="flex items-start justify-between gap-3"><div><Label htmlFor="add-vocals-style" className="text-lg font-black text-[#f4efe7]"><span>{copy.singingStyle}</span></Label><p className="mt-1 text-xs text-white/50"><span>{copy.singingStyleHint}</span></p></div><span className={`shrink-0 text-xs ${style.length > MAX_STYLE_LENGTH ? "text-red-400" : "text-[#aebb9e]"}`}><span>{style.length}</span><span>/</span><span>{MAX_STYLE_LENGTH}</span></span></div><Textarea id="add-vocals-style" value={style} disabled={busy} rows={4} placeholder={copy.singingStylePlaceholder} onChange={(event) => setStyle(event.target.value)} className="min-h-28 resize-none rounded-[10px] border-[#334128] bg-[#0f0e0d] text-[#f4efe7] placeholder:text-[#575d51] focus-visible:ring-[#ff9f0a]" /></div>
        <div className="space-y-3"><div><Label className="text-lg font-black text-[#f4efe7]"><span>{copy.quickStyles}</span></Label><p className="mt-1 text-xs text-white/50"><span>{copy.quickStylesHint}</span></p></div><div className="flex flex-wrap gap-2">{styleOptions.map((option) => { const selected = styleTags.includes(option.value); return <button key={option.value} type="button" aria-pressed={selected} disabled={busy} onClick={() => setStyleTags((current) => { if (current.includes(option.value)) return current.filter((value) => value !== option.value); if (current.length >= MAX_STYLE_SELECTIONS) { toast.error(<span>{copy.styleTooMany}</span>); return current; } return [...current, option.value]; })} className={`min-h-11 rounded-[10px] border px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-50 sm:text-base ${selected ? "border-[#ff9f0a] bg-[#ff9f0a] text-black" : "border-[#334128] bg-[#0f0e0d] text-[#c8c1b5] hover:border-[#ff9f0a]/70 hover:text-white"}`}><span>{option.label}</span></button>; })}</div></div>
        <p className="text-xs text-white/45"><span>{copy.rights}</span></p>
      </div></div><div className="mt-4 flex-shrink-0 border-t border-[#25301f] pt-4"><Button type="button" className="h-14 w-full rounded-[12px] bg-[#ff9f0a] text-base font-bold text-black hover:bg-[#ffad29]" disabled={busy} onClick={() => void generate()}>{busy ? <Loader2 className="mr-2 size-5 animate-spin" /> : <Mic2 className="mr-2 size-5" />}<span>{busy ? copy.generating : stage === "failed" ? copy.retry : copy.generate}</span></Button></div></div>
    </div>
    <aside className="flex min-w-0 overflow-hidden rounded-lg border bg-card shadow-sm lg:h-[760px]" style={{ padding: "clamp(1rem, 2vw, 1.75rem)" }}>
      {busy ? <div className="flex h-full min-h-0 w-full flex-col">
        <h2 className="mb-5 flex-shrink-0 text-2xl font-black text-[#f4efe7] sm:text-3xl"><span>{copy.generating}</span></h2>
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center rounded-[14px] border border-[#334128] bg-[#0f0e0d] px-5 text-center shadow-[inset_0_0_50px_rgba(245,158,11,0.03)]">
          <span className="mb-8 flex size-24 items-center justify-center rounded-full border border-[#ff9f0a]/35 bg-[#ff9f0a]/15 text-[#ffb333] shadow-[0_0_42px_rgba(245,158,11,0.28)]"><Music2 className="size-11" /></span>
          <div className="w-full max-w-md">
            <div className="mb-3 flex items-center justify-between gap-4 text-sm font-semibold text-white"><span>{stageText}</span><span className="text-[#f6c76a]"><span>{progress}</span><span>%</span></span></div>
            <div className="h-3 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-gradient-to-r from-[#ff9f0a] via-[#ffd66b] to-[#fff4d6] transition-[width] duration-700" style={{ width: `${progress}%` }} /></div>
            <p className="mt-6 inline-flex items-center gap-2 text-sm text-white/55"><Loader2 className="size-4 animate-spin text-[#ff9f0a]" /><span>{copy.generating}</span></p>
          </div>
        </div>
      </div> : tracks.length ? <div className="flex h-full min-h-0 w-full flex-col">
        <h2 className="mb-5 flex-shrink-0 text-2xl font-black text-[#f4efe7] sm:text-3xl"><span>{copy.result}</span></h2>
        <div className="min-h-0 flex-1 overflow-y-auto pr-1"><div className="space-y-4">{tracks.map((track, index) => { const key = track.metadata?.r2_key; const downloadUrl = key ? `/api/download-music?key=${encodeURIComponent(key)}` : track.audio_url; return <div key={track.id || `${track.audio_url}-${index}`} className="rounded-[14px] border border-[#334128] bg-[#0f0e0d] p-4 transition-all hover:border-[#ff9f0a]/70 hover:shadow-[0_0_24px_rgba(245,158,11,0.12)]"><p className="mb-3 truncate font-semibold text-white"><span>{track.title || `${copy.result} ${index + 1}`}</span></p><audio controls preload="none" src={track.audio_url} className="mb-3 w-full max-w-full" /><GatedTrackDownloadButton href={downloadUrl} label={copy.download} tool="add_vocals_to_music" /><StudioHandoffBar audioUrl={track.audio_url} r2Key={key} title={track.title || `${copy.result} ${index + 1}`} sourceTool="/add-vocals-to-music" excludeHref="/add-vocals-to-music" /></div>; })}</div></div>
      </div> : <SampleWorksPanel title={t("sample_works")} completeLabel={commonT("complete")} />}
    </aside>
  </div>;
}
