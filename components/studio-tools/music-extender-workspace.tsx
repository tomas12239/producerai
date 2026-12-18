"use client";

import { useEffect, useRef, useState } from "react";
import { Download, FastForward, FileAudio, Loader2, Music2, RotateCcw, Sparkles, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { useSession } from "next-auth/react";
import { useAppContext } from "@/contexts/app";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { consumeStudioHandoff, fetchHandoffAudioAsFile } from "@/lib/studio-handoff";
import { StudioHandoffBar } from "@/components/music/studio-handoff-bar";
import { GatedTrackDownloadButton } from "@/components/music/gated-track-download-button";
import { StudioSamplesShowcase } from "./studio-samples-showcase";
import { getInsufficientCreditsDelayMsForUser, hasInsufficientCredits, runInsufficientCreditsFakeLoading } from "@/lib/insufficient-credits-flow";
import type { MusicTrack } from "@/types/music-generation";

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_EXT = /\.(mp3|wav|m4a|mp4)$/i;
const STYLES = ["Pop", "Rock", "Hip Hop", "Electronic", "R&B", "Jazz", "Lo-fi", "Cinematic", "Folk", "Country", "Funk", "Classical"];
const MOODS = ["auto", "energetic", "uplifting", "emotional", "chill", "cinematic", "dark"];

function readAudioDuration(file: File) {
  return new Promise<number>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const audio = document.createElement("audio");
    const timer = window.setTimeout(() => done(false), 12_000);
    const done = (ok: boolean) => {
      window.clearTimeout(timer);
      URL.revokeObjectURL(url);
      ok && Number.isFinite(audio.duration) && audio.duration > 0 ? resolve(audio.duration) : reject(new Error("unreadable"));
    };
    audio.preload = "metadata";
    audio.onloadedmetadata = () => done(true);
    audio.onerror = () => done(false);
    audio.src = url;
  });
}

export interface ExtenderWorkspaceCopy {
  uploadTitle: string;
  uploadHint: string;
  chooseFile: string;
  replaceFile: string;
  continueAtLabel: string;
  titleLabel: string;
  titlePlaceholder: string;
  promptLabel: string;
  promptPlaceholder: string;
  styleLabel: string;
  moodLabel: string;
  instrumentalLabel: string;
  vocalGenderLabel: string;
  generateBtn: string;
  generatingBtn: string;
  resultTitle: string;
  downloadBtn: string;
  extendAnother: string;
}

export function MusicExtenderWorkspace({ copy }: { copy: ExtenderWorkspaceCopy }) {
  const { status: sessionStatus } = useSession();
  const { openSignModal, openPricingModal, user } = useAppContext();

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [preloadedRemoteUrl, setPreloadedRemoteUrl] = useState<string>("");
  const [duration, setDuration] = useState<number>(0);
  const [continueAt, setContinueAt] = useState<number>(30);
  const [title, setTitle] = useState("");
  const [prompt, setPrompt] = useState("");
  const [selectedStyles, setSelectedStyles] = useState<string[]>([]);
  const [mood, setMood] = useState("auto");
  const [instrumental, setInstrumental] = useState(false);
  const [vocalGender, setVocalGender] = useState<"random" | "m" | "f">("random");
  const [stage, setStage] = useState<"idle" | "uploading" | "processing" | "completed" | "failed">("idle");
  const [progress, setProgress] = useState(0);
  const [tracks, setTracks] = useState<MusicTrack[]>([]);

  const inputRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef("");
  const pollRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { previewRef.current = previewUrl; }, [previewUrl]);
  useEffect(() => () => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    if (pollRef.current) clearTimeout(pollRef.current);
  }, []);

  useEffect(() => {
    const handoff = consumeStudioHandoff("audio");
    if (!handoff?.audioUrl) return;
    let cancelled = false;
    setPreloadedRemoteUrl(handoff.audioUrl);
    if (handoff.title) setTitle(`${handoff.title} (Extended)`.slice(0, 80));
    void fetchHandoffAudioAsFile(handoff.audioUrl, handoff.title, handoff.r2Key)
      .then(async (loaded) => {
        if (cancelled) return;
        const dur = await readAudioDuration(loaded).catch(() => handoff.duration || 60);
        if (cancelled) return;
        setFile(loaded);
        setDuration(dur);
        setContinueAt(Math.max(3, Math.min(Math.floor(dur - 2), Math.floor(dur * 0.85))));
        setPreviewUrl(URL.createObjectURL(loaded));
        toast.success(<span>Loaded track from Studio: {handoff.title || loaded.name}</span>);
      })
      .catch(() => {
        if (cancelled) return;
        const dur = handoff.duration || 60;
        setDuration(dur);
        setContinueAt(Math.max(3, Math.floor(dur * 0.85)));
      });
    return () => { cancelled = true; };
  }, []);

  const selectFile = async (next?: File) => {
    if (!next) return;
    if (!ALLOWED_EXT.test(next.name)) {
      toast.error(<span>Please upload MP3, WAV, M4A, or MP4 audio.</span>);
      return;
    }
    if (next.size > MAX_BYTES) {
      toast.error(<span>Audio file must be under 10 MB.</span>);
      return;
    }
    try {
      const dur = await readAudioDuration(next);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setFile(next);
      setPreloadedRemoteUrl("");
      setDuration(dur);
      setContinueAt(Math.max(2, Math.min(Math.floor(dur - 1), Math.floor(dur * 0.8))));
      setPreviewUrl(URL.createObjectURL(next));
      if (!title) setTitle(next.name.replace(/\.[^.]+$/, "").slice(0, 70));
      setTracks([]);
    } catch {
      toast.error(<span>Could not read audio duration. Please try another file.</span>);
    } finally {
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const pollStatus = async (generationId: string, tries = 0) => {
    if (tries > 240) {
      setStage("failed");
      toast.error(<span>Extension timed out. Please check My Creations or retry.</span>);
      return;
    }
    try {
      const res = await fetch(`/api/music-task-status?generation_id=${encodeURIComponent(generationId)}`, { cache: "no-store" });
      const data = await res.json();
      if (data?.success && data?.data) {
        const st = data.data.status;
        if (st === "completed") {
          const list: MusicTrack[] = Array.isArray(data.data.music_tracks) && data.data.music_tracks.length
            ? data.data.music_tracks
            : data.data.generated_music_url
              ? [{ id: generationId, title: title || "Extended Track", audio_url: data.data.generated_music_url, duration: data.data.duration }]
              : [];
          setTracks(list);
          setProgress(100);
          setStage("completed");
          toast.success(<span>Song extended successfully!</span>);
          return;
        }
        if (st === "failed") {
          setStage("failed");
          toast.error(<span>{data.data.error_message || "Extension failed. Credits refunded."}</span>);
          return;
        }
      }
    } catch {}
    setProgress((p) => Math.min(92, p + 2));
    pollRef.current = setTimeout(() => void pollStatus(generationId, tries + 1), 2500);
  };

  const handleExtend = async () => {
    if (!file && !preloadedRemoteUrl) {
      toast.error(<span>Please upload an audio clip first.</span>);
      return;
    }
    if (!instrumental && !prompt.trim()) {
      toast.error(<span>Describe how the continuation should sound or enter continuation lyrics.</span>);
      return;
    }
    if (sessionStatus !== "authenticated") {
      openSignModal("ai_music_extender");
      return;
    }
    if (hasInsufficientCredits(user, 10)) {
      setStage("processing");
      runInsufficientCreditsFakeLoading({
        setProgressPercent: setProgress,
        durationMs: getInsufficientCreditsDelayMsForUser(user),
        onComplete: () => {
          setStage("idle");
          openPricingModal("ai_music_extender_insufficient_credits", { reason: "insufficient_credits", tool: "ai_music_extender" });
        },
      });
      return;
    }

    setStage("uploading");
    setProgress(12);
    setTracks([]);

    try {
      let sourceUrl = preloadedRemoteUrl;
      if (!sourceUrl && file) {
        const formData = new FormData();
        formData.append("audio", file);
        const upRes = await fetch("/api/upload/audio", { method: "POST", body: formData });
        const upData = await upRes.json();
        if (!upRes.ok || !upData?.success || !upData?.data?.url) {
          if (upRes.status === 401) openSignModal("ai_music_extender");
          throw new Error(upData?.error || "upload_failed");
        }
        sourceUrl = upData.data.url;
      }

      setStage("processing");
      setProgress(28);

      const res = await fetch("/api/generate/extend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audio_url: sourceUrl,
          prompt: prompt.trim(),
          model: "V5",
          style: selectedStyles.join(", ") || undefined,
          title: title.trim() || undefined,
          continue_at: continueAt,
          mood: mood === "auto" ? undefined : mood,
          instrumental,
          vocal_gender: vocalGender === "random" ? undefined : vocalGender,
        }),
      });
      const payload = await res.json();
      if (!res.ok || !payload?.success) {
        if (payload?.error === "insufficient_credits" || res.status === 402) {
          openPricingModal("ai_music_extender", { reason: "insufficient_credits", tool: "ai_music_extender" });
        }
        throw new Error(payload?.error || "extend_failed");
      }
      void pollStatus(payload.data.generation_id);
    } catch (err) {
      setStage("failed");
      toast.error(<span>{err instanceof Error ? err.message : "Extension failed"}</span>);
    }
  };

  const busy = stage === "uploading" || stage === "processing";
  const maxContinue = Math.max(5, Math.floor(duration || 120));

  return (
    <section id="ai-music-extender-workspace" translate="no" className="notranslate pb-8 pt-2 sm:pb-10">
      <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-6">
        <div className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-stone-700 bg-[#171513] p-4 shadow-[0_22px_70px_rgba(0,0,0,.22)] sm:p-6">
          <div className="space-y-5">
            {/* Audio Upload */}
            <div className="rounded-xl border border-[#334128] bg-[#11100e] p-4">
              <div className="mb-3 flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-xl bg-[#ff9f0a]/15 text-[#ffb640]">
                  <FileAudio className="size-5" />
                </span>
                <div>
                  <h2 className="font-black text-stone-100"><span>{copy.uploadTitle}</span></h2>
                  <p className="text-xs text-stone-400"><span>{copy.uploadHint}</span></p>
                </div>
              </div>
              <input ref={inputRef} type="file" accept=".mp3,.wav,.m4a,.mp4,audio/*" className="sr-only" onChange={(e) => void selectFile(e.target.files?.[0])} />
              {file || preloadedRemoteUrl ? (
                <div className="space-y-3">
                  <audio controls preload="metadata" src={previewUrl || preloadedRemoteUrl} className="h-10 w-full" />
                  <div className="flex items-center justify-between gap-2 text-xs text-stone-300">
                    <span className="truncate font-semibold">{file ? file.name : title || "Studio Handoff Track"}</span>
                    <span className="shrink-0 font-mono text-amber-300">
                      {Math.floor(duration / 60)}:{String(Math.floor(duration % 60)).padStart(2, "0")}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <Button type="button" variant="secondary" className="flex-1" disabled={busy} onClick={() => inputRef.current?.click()}>
                      <span>{copy.replaceFile}</span>
                    </Button>
                    <Button type="button" variant="outline" size="icon" disabled={busy} aria-label="Remove audio" onClick={() => { setFile(null); setPreloadedRemoteUrl(""); setPreviewUrl(""); setDuration(0); }}>
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="flex min-h-32 w-full flex-col items-center justify-center rounded-xl border border-dashed border-stone-600 bg-[#0f0e0d] p-4 text-center transition hover:border-[#ff9f0a] hover:bg-[#ff9f0a]/5"
                >
                  <Upload className="mb-2 size-6 text-stone-300" />
                  <span className="font-bold text-stone-100">{copy.chooseFile}</span>
                  <span className="mt-1 text-xs text-stone-500">MP3, WAV, M4A, MP4 · Max 10 MB</span>
                </button>
              )}
            </div>

            {/* Continue At Slider */}
            <div className="rounded-xl border border-stone-800 bg-[#11100e] p-4">
              <div className="mb-2 flex items-center justify-between text-sm">
                <Label className="font-bold text-stone-100"><span>{copy.continueAtLabel}</span></Label>
                <span className="rounded-md bg-amber-400/15 px-2 py-0.5 font-mono text-xs font-bold text-amber-300">
                  {Math.floor(continueAt / 60)}:{String(continueAt % 60).padStart(2, "0")} ({continueAt}s)
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={maxContinue}
                value={Math.min(continueAt, maxContinue)}
                onChange={(e) => setContinueAt(Number(e.target.value))}
                disabled={busy}
                className="w-full cursor-pointer accent-[#ff9f0a]"
              />
            </div>

            {/* Mode + Title */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label className="mb-1.5 block text-sm font-bold text-stone-200"><span>{copy.titleLabel}</span></Label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={copy.titlePlaceholder}
                  maxLength={80}
                  disabled={busy}
                  className="border-[#334128] bg-[#0f0e0d] text-stone-100"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => setInstrumental((v) => !v)}
                  disabled={busy}
                  className={`flex h-10 w-full items-center justify-center gap-2 rounded-lg border text-sm font-bold transition ${
                    instrumental
                      ? "border-[#ff9f0a] bg-[#ff9f0a]/15 text-amber-300"
                      : "border-[#334128] bg-[#0f0e0d] text-stone-300 hover:border-stone-500"
                  }`}
                >
                  <Sparkles className="size-4" />
                  <span>{copy.instrumentalLabel}: {instrumental ? "ON" : "OFF"}</span>
                </button>
              </div>
            </div>

            {/* Continuation Prompt / Lyrics */}
            <div>
              <Label className="mb-1.5 block text-sm font-bold text-stone-200"><span>{copy.promptLabel}</span></Label>
              <Textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={copy.promptPlaceholder}
                rows={4}
                maxLength={5000}
                disabled={busy}
                className="resize-none border-[#334128] bg-[#0f0e0d] text-stone-100"
              />
            </div>

            {/* Styles */}
            <div>
              <Label className="mb-2 block text-sm font-bold text-stone-200"><span>{copy.styleLabel}</span></Label>
              <div className="flex flex-wrap gap-1.5">
                {STYLES.map((st) => {
                  const active = selectedStyles.includes(st);
                  return (
                    <button
                      key={st}
                      type="button"
                      disabled={busy}
                      onClick={() => setSelectedStyles((cur) => active ? cur.filter((x) => x !== st) : [...cur, st].slice(-3))}
                      className={`rounded-full border px-3 py-1 text-xs font-bold transition ${
                        active ? "border-[#ff9f0a] bg-[#ff9f0a] text-stone-950" : "border-[#334128] bg-[#0f0e0d] text-stone-300 hover:border-[#ff9f0a]/60"
                      }`}
                    >
                      <span>{st}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Mood & Vocal */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label className="mb-1.5 block text-xs font-bold text-stone-300"><span>{copy.moodLabel}</span></Label>
                <div className="flex flex-wrap gap-1.5">
                  {MOODS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      disabled={busy}
                      onClick={() => setMood(m)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-semibold capitalize transition ${
                        mood === m ? "border-[#ff9f0a] bg-[#ff9f0a]/15 text-amber-300" : "border-stone-700 bg-[#0f0e0d] text-stone-400"
                      }`}
                    >
                      <span>{m}</span>
                    </button>
                  ))}
                </div>
              </div>
              {!instrumental && (
                <div>
                  <Label className="mb-1.5 block text-xs font-bold text-stone-300"><span>{copy.vocalGenderLabel}</span></Label>
                  <div className="flex gap-1.5">
                    {([["random", "Auto"], ["m", "Male"], ["f", "Female"]] as const).map(([val, lbl]) => (
                      <button
                        key={val}
                        type="button"
                        disabled={busy}
                        onClick={() => setVocalGender(val)}
                        className={`flex-1 rounded-lg border py-1.5 text-xs font-semibold transition ${
                          vocalGender === val ? "border-[#ff9f0a] bg-[#ff9f0a]/15 text-amber-300" : "border-stone-700 bg-[#0f0e0d] text-stone-400"
                        }`}
                      >
                        <span>{lbl}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <Button
              type="button"
              onClick={() => void handleExtend()}
              disabled={busy}
              className="h-14 w-full rounded-xl !bg-[#ff9f0a] text-base font-black !text-stone-950 hover:!bg-[#ffb239]"
            >
              {busy ? <Loader2 className="mr-2 size-5 animate-spin" /> : <FastForward className="mr-2 size-5" />}
              <span>{busy ? `${copy.generatingBtn} (${progress}%)` : copy.generateBtn}</span>
            </Button>
          </div>
        </div>

        <aside className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-stone-700 bg-[#171513] p-4 sm:p-6">
          {busy ? (
            <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
              <span className="mb-6 flex size-20 items-center justify-center rounded-full bg-[#ff9f0a]/15 text-[#ff9f0a]">
                <Music2 className="size-10 animate-pulse" />
              </span>
              <p className="text-lg font-black text-stone-100"><span>{copy.generatingBtn}</span></p>
              <div className="mt-4 h-2.5 w-full max-w-xs overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-[#ff9f0a] transition-all duration-500" style={{ width: `${Math.max(10, progress)}%` }} />
              </div>
              <p className="mt-2 font-mono text-xs text-stone-400"><span>{progress}%</span></p>
            </div>
          ) : tracks.length > 0 ? (
            <div className="flex h-full flex-col">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="text-xl font-black text-stone-100"><span>{copy.resultTitle}</span></h2>
                <button type="button" onClick={() => setTracks([])} className="inline-flex items-center gap-1.5 rounded-lg border border-stone-600 px-3 py-1.5 text-xs font-bold text-stone-200 hover:border-[#ff9f0a]">
                  <RotateCcw className="size-3.5" /><span>{copy.extendAnother}</span>
                </button>
              </div>
              <div className="space-y-4 overflow-y-auto">
                {tracks.map((tr, i) => (
                  <div key={tr.id || i} className="rounded-xl border border-[#334128] bg-[#0f0e0d] p-4">
                    <p className="mb-2 truncate font-bold text-white"><span>{tr.title || `Extended Track ${i + 1}`}</span></p>
                    <audio controls preload="none" src={tr.audio_url} className="mb-3 w-full" />
                    <GatedTrackDownloadButton
                      href={tr.metadata?.r2_key ? `/api/download-music?key=${encodeURIComponent(tr.metadata.r2_key)}` : tr.audio_url}
                      label={copy.downloadBtn}
                      tool="ai_music_extender"
                      className="w-full"
                    />
                    <StudioHandoffBar audioUrl={tr.audio_url} r2Key={tr.metadata?.r2_key} title={tr.title} duration={tr.duration} sourceTool="/ai-music-extender" excludeHref="/ai-music-extender" />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <StudioSamplesShowcase />
          )}
        </aside>
      </div>
    </section>
  );
}
