"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Loader2, Mic, Music2, RotateCcw, Sparkles, Square, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { useSession } from "next-auth/react";
import { useAppContext } from "@/contexts/app";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { encodeAudioBufferToWavBlob } from "@/lib/web-audio-utils";
import { consumeStudioHandoff, fetchHandoffAudioAsFile } from "@/lib/studio-handoff";
import { StudioHandoffBar } from "@/components/music/studio-handoff-bar";
import { GatedTrackDownloadButton } from "@/components/music/gated-track-download-button";
import { StudioSamplesShowcase } from "./studio-samples-showcase";
import { getInsufficientCreditsDelayMsForUser, hasInsufficientCredits, runInsufficientCreditsFakeLoading } from "@/lib/insufficient-credits-flow";
import type { MusicTrack } from "@/types/music-generation";

const STYLES = ["Pop", "Acoustic Folk", "Indie Rock", "R&B", "Lo-fi Chill", "Electronic", "Hip Hop", "Cinematic Piano", "Jazz", "Synthwave"];

export interface HumWorkspaceCopy {
  recordTab: string;
  uploadTab: string;
  startRecording: string;
  stopRecording: string;
  recordingHint: string;
  chooseFile: string;
  titleLabel: string;
  styleLabel: string;
  promptLabel: string;
  promptPlaceholder: string;
  adherenceLabel: string;
  instrumentalLabel: string;
  generateBtn: string;
  generatingBtn: string;
  resultTitle: string;
  downloadBtn: string;
}

export function HumToSongWorkspace({ copy }: { copy: HumWorkspaceCopy }) {
  const { status: sessionStatus } = useSession();
  const { openSignModal, openPricingModal, user } = useAppContext();

  const [inputMode, setInputMode] = useState<"record" | "upload">("record");
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [preloadedUrl, setPreloadedUrl] = useState("");
  const [title, setTitle] = useState("");
  const [selectedStyles, setSelectedStyles] = useState<string[]>(["Pop"]);
  const [prompt, setPrompt] = useState("");
  const [adherence, setAdherence] = useState(0.65);
  const [instrumental, setInstrumental] = useState(false);
  const [stage, setStage] = useState<"idle" | "uploading" | "processing" | "completed" | "failed">("idle");
  const [progress, setProgress] = useState(0);
  const [tracks, setTracks] = useState<MusicTrack[]>([]);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pollRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef("");

  useEffect(() => { previewRef.current = previewUrl; }, [previewUrl]);
  useEffect(() => () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (pollRef.current) clearTimeout(pollRef.current);
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
  }, []);

  useEffect(() => {
    const handoff = consumeStudioHandoff("audio");
    if (!handoff?.audioUrl) return;
    let cancelled = false;
    setInputMode("upload");
    setPreloadedUrl(handoff.audioUrl);
    if (handoff.title) setTitle(handoff.title.slice(0, 80));
    void fetchHandoffAudioAsFile(handoff.audioUrl, handoff.title, handoff.r2Key)
      .then((loaded) => {
        if (cancelled) return;
        setAudioFile(loaded);
        setPreviewUrl(URL.createObjectURL(loaded));
        toast.success(<span>Loaded melody clip from Studio</span>);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const startRecording = async () => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      toast.error(<span>Microphone recording is unavailable in this browser. Switch to Upload File.</span>);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const rawBlob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        try {
          // Convert mic capture cleanly to standard 16-bit PCM WAV so KIE upload-cover accepts 100% of browsers
          const arrayBuf = await rawBlob.arrayBuffer();
          const audioCtx = new AudioContext();
          let decoded: AudioBuffer;
          try {
            decoded = await audioCtx.decodeAudioData(arrayBuf.slice(0));
          } finally {
            if (audioCtx.state !== "closed") {
              await audioCtx.close().catch(() => {});
            }
          }
          const wavBlob = encodeAudioBufferToWavBlob(decoded);
          const wavFile = new File([wavBlob], `hum-melody-${Date.now()}.wav`, { type: "audio/wav" });
          if (previewRef.current) URL.revokeObjectURL(previewRef.current);
          setAudioFile(wavFile);
          setPreloadedUrl("");
          setPreviewUrl(URL.createObjectURL(wavFile));
          toast.success(<span>Melody captured as WAV ({decoded.duration.toFixed(1)}s)!</span>);
        } catch {
          const fallbackFile = new File([rawBlob], `hum-melody-${Date.now()}.mp4`, { type: "audio/mp4" });
          if (previewRef.current) URL.revokeObjectURL(previewRef.current);
          setAudioFile(fallbackFile);
          setPreloadedUrl("");
          setPreviewUrl(URL.createObjectURL(fallbackFile));
        }
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setRecordSeconds(0);
      timerRef.current = setInterval(() => {
        setRecordSeconds((s) => {
          if (s >= 59) {
            stopRecording();
            return 60;
          }
          return s + 1;
        });
      }, 1000);
    } catch {
      toast.error(<span>Microphone access denied. Allow mic permissions or upload a voice memo.</span>);
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleFilePick = (next?: File) => {
    if (!next) return;
    if (!/\.(mp3|wav|m4a|mp4)$/i.test(next.name)) {
      toast.error(<span>Please select MP3, WAV, M4A, or MP4 audio.</span>);
      return;
    }
    if (next.size > 10 * 1024 * 1024) {
      toast.error(<span>Audio file must be under 10 MB.</span>);
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setAudioFile(next);
    setPreloadedUrl("");
    setPreviewUrl(URL.createObjectURL(next));
    if (!title) setTitle(next.name.replace(/\.[^.]+$/, "").slice(0, 70));
  };

  const pollStatus = async (generationId: string, tries = 0) => {
    if (tries > 240) {
      setStage("failed");
      toast.error(<span>Generation timed out. Check My Creations or retry.</span>);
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
              ? [{ id: generationId, title: title || "Hum to Song Track", audio_url: data.data.generated_music_url, duration: data.data.duration }]
              : [];
          setTracks(list);
          setProgress(100);
          setStage("completed");
          toast.success(<span>Full song produced from your hummed melody!</span>);
          return;
        }
        if (st === "failed") {
          setStage("failed");
          toast.error(<span>{data.data.error_message || "Generation failed. Credits refunded."}</span>);
          return;
        }
      }
    } catch {}
    setProgress((p) => Math.min(92, p + 2));
    pollRef.current = setTimeout(() => void pollStatus(generationId, tries + 1), 2500);
  };

  const handleGenerate = async () => {
    if (!audioFile && !preloadedUrl) {
      toast.error(<span>Record a quick hummed melody or upload a voice memo first.</span>);
      return;
    }
    if (sessionStatus !== "authenticated") {
      openSignModal("hum_to_song");
      return;
    }
    if (hasInsufficientCredits(user, 10)) {
      setStage("processing");
      runInsufficientCreditsFakeLoading({
        setProgressPercent: setProgress,
        durationMs: getInsufficientCreditsDelayMsForUser(user),
        onComplete: () => {
          setStage("idle");
          openPricingModal("hum_to_song_insufficient_credits", { reason: "insufficient_credits", tool: "hum_to_song" });
        },
      });
      return;
    }

    setStage("uploading");
    setProgress(15);
    setTracks([]);

    try {
      let sourceUrl = preloadedUrl;
      if (!sourceUrl && audioFile) {
        const fd = new FormData();
        fd.append("audio", audioFile);
        const upRes = await fetch("/api/upload/audio", { method: "POST", body: fd });
        const upData = await upRes.json();
        if (!upRes.ok || !upData?.success || !upData?.data?.url) {
          if (upRes.status === 401) openSignModal("hum_to_song");
          throw new Error(upData?.error || "upload_failed");
        }
        sourceUrl = upData.data.url;
      }

      setStage("processing");
      setProgress(30);
      const res = await fetch("/api/hum-to-song/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audio_url: sourceUrl,
          style: selectedStyles.join(", ") || "Pop",
          title: title.trim() || "Hum to Song Creation",
          prompt: prompt.trim(),
          instrumental,
          audio_weight: adherence,
        }),
      });
      const payload = await res.json();
      if (!res.ok || !payload?.success) {
        if (payload?.error === "insufficient_credits" || res.status === 402) {
          openPricingModal("hum_to_song", { reason: "insufficient_credits", tool: "hum_to_song" });
        }
        throw new Error(payload?.error || "generation_failed");
      }
      void pollStatus(payload.data.generation_id);
    } catch (err) {
      setStage("failed");
      toast.error(<span>{err instanceof Error ? err.message : "Hum to Song generation failed"}</span>);
    }
  };

  const busy = stage === "uploading" || stage === "processing";

  return (
    <section id="hum-to-song-workspace" translate="no" className="notranslate pb-8 pt-2 sm:pb-10">
      <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-6">
        <div className="flex min-w-0 flex-col rounded-2xl border border-stone-700 bg-[#171513] p-4 shadow-[0_22px_70px_rgba(0,0,0,.22)] sm:p-6">
          <div className="mb-4 grid grid-cols-2 gap-1.5 rounded-xl bg-[#102011] p-1.5">
            <button
              type="button"
              onClick={() => setInputMode("record")}
              className={`min-h-11 rounded-lg px-3 text-sm font-black transition ${inputMode === "record" ? "bg-[#ff9f0a] text-stone-950" : "text-stone-300 hover:text-white"}`}
            >
              <span>{copy.recordTab}</span>
            </button>
            <button
              type="button"
              onClick={() => setInputMode("upload")}
              className={`min-h-11 rounded-lg px-3 text-sm font-black transition ${inputMode === "upload" ? "bg-[#ff9f0a] text-stone-950" : "text-stone-300 hover:text-white"}`}
            >
              <span>{copy.uploadTab}</span>
            </button>
          </div>

          <div className="space-y-5">
            {inputMode === "record" ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-[#334128] bg-[#11100e] p-6 text-center">
                <button
                  type="button"
                  disabled={busy}
                  onClick={isRecording ? stopRecording : () => void startRecording()}
                  className={`flex size-20 items-center justify-center rounded-full shadow-lg transition ${
                    isRecording
                      ? "animate-pulse bg-red-500 text-white shadow-red-500/30"
                      : "bg-[#ff9f0a] text-stone-950 hover:scale-105 hover:bg-[#ffb239]"
                  }`}
                >
                  {isRecording ? <Square className="size-8 fill-current" /> : <Mic className="size-8" />}
                </button>
                <p className="mt-3 text-sm font-bold text-stone-100">
                  <span>{isRecording ? `${copy.stopRecording} · 0:${String(recordSeconds).padStart(2, "0")} / 1:00` : copy.startRecording}</span>
                </p>
                <p className="mt-1 text-xs text-stone-400"><span>{copy.recordingHint}</span></p>
              </div>
            ) : (
              <div className="rounded-xl border border-[#334128] bg-[#11100e] p-4">
                <input ref={inputRef} type="file" accept=".mp3,.wav,.m4a,.mp4,audio/*" className="sr-only" onChange={(e) => handleFilePick(e.target.files?.[0])} />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => inputRef.current?.click()}
                  className="flex min-h-32 w-full flex-col items-center justify-center rounded-xl border border-dashed border-stone-600 bg-[#0f0e0d] p-4 text-center transition hover:border-[#ff9f0a]"
                >
                  <Upload className="mb-2 size-6 text-stone-300" />
                  <span className="font-bold text-stone-100">{audioFile ? audioFile.name : copy.chooseFile}</span>
                  <span className="mt-1 text-xs text-stone-500">MP3, WAV, M4A, MP4 · Max 10 MB</span>
                </button>
              </div>
            )}

            {(previewUrl || preloadedUrl) && (
              <div className="flex items-center gap-3 rounded-xl border border-amber-400/30 bg-[#0f0e0d] p-3">
                <audio controls preload="metadata" src={previewUrl || preloadedUrl} className="h-10 flex-1" />
                <Button type="button" variant="outline" size="icon" disabled={busy} aria-label="Clear recording" onClick={() => { setAudioFile(null); setPreviewUrl(""); setPreloadedUrl(""); }}>
                  <Trash2 className="size-4" />
                </Button>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label className="mb-1.5 block text-sm font-bold text-stone-200"><span>{copy.titleLabel}</span></Label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Midnight Hum Idea" maxLength={80} disabled={busy} className="border-[#334128] bg-[#0f0e0d] text-stone-100" />
              </div>
              <div className="flex items-end">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setInstrumental((v) => !v)}
                  className={`flex h-10 w-full items-center justify-center gap-2 rounded-lg border text-sm font-bold transition ${
                    instrumental ? "border-[#ff9f0a] bg-[#ff9f0a]/15 text-amber-300" : "border-[#334128] bg-[#0f0e0d] text-stone-300"
                  }`}
                >
                  <Sparkles className="size-4" />
                  <span>{copy.instrumentalLabel}: {instrumental ? "ON" : "OFF"}</span>
                </button>
              </div>
            </div>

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

            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-stone-200">
                <span>{copy.adherenceLabel}</span>
                <span className="font-mono text-amber-300">{Math.round(adherence * 100)}%</span>
              </div>
              <input type="range" min={0.3} max={0.9} step={0.05} value={adherence} onChange={(e) => setAdherence(Number(e.target.value))} disabled={busy} className="w-full cursor-pointer accent-[#ff9f0a]" />
            </div>

            <div>
              <Label className="mb-1.5 block text-sm font-bold text-stone-200"><span>{copy.promptLabel}</span></Label>
              <Textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder={copy.promptPlaceholder} rows={3} maxLength={2000} disabled={busy} className="resize-none border-[#334128] bg-[#0f0e0d] text-stone-100" />
            </div>

            <Button type="button" disabled={busy || isRecording} onClick={() => void handleGenerate()} className="h-14 w-full rounded-xl !bg-[#ff9f0a] text-base font-black !text-stone-950 hover:!bg-[#ffb239]">
              {busy ? <Loader2 className="mr-2 size-5 animate-spin" /> : <Music2 className="mr-2 size-5" />}
              <span>{busy ? `${copy.generatingBtn} (${progress}%)` : copy.generateBtn}</span>
            </Button>
          </div>
        </div>

        <aside className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-stone-700 bg-[#171513] p-4 sm:p-6">
          {busy ? (
            <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
              <span className="mb-5 flex size-20 items-center justify-center rounded-full bg-[#ff9f0a]/15 text-[#ff9f0a]"><Music2 className="size-10 animate-pulse" /></span>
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
                  <RotateCcw className="size-3.5" /><span>New Hum</span>
                </button>
              </div>
              <div className="space-y-4 overflow-y-auto">
                {tracks.map((tr, i) => (
                  <div key={tr.id || i} className="rounded-xl border border-[#334128] bg-[#0f0e0d] p-4">
                    <p className="mb-2 truncate font-bold text-white"><span>{tr.title || `Produced Track ${i + 1}`}</span></p>
                    <audio controls preload="none" src={tr.audio_url} className="mb-3 w-full" />
                    <GatedTrackDownloadButton
                      href={tr.metadata?.r2_key ? `/api/download-music?key=${encodeURIComponent(tr.metadata.r2_key)}` : tr.audio_url}
                      label={copy.downloadBtn}
                      tool="hum_to_song"
                      className="w-full"
                    />
                    <StudioHandoffBar audioUrl={tr.audio_url} r2Key={tr.metadata?.r2_key} title={tr.title} duration={tr.duration} sourceTool="/hum-to-song" excludeHref="/hum-to-song" />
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
