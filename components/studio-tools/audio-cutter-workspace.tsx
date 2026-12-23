"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Lock, Pause, Play, RotateCcw, Scissors, Upload } from "lucide-react";
import { toast } from "sonner";
import { useAppContext } from "@/contexts/app";
import { canDownloadGeneratedMusic } from "@/lib/music-download-gate";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { encodeAudioBufferToWavBlob, extractWaveformPeaks, trimAudioBuffer } from "@/lib/web-audio-utils";
import { consumeStudioHandoff, fetchHandoffAudioAsFile, sanitizeAudioFileName } from "@/lib/studio-handoff";
import { StudioHandoffBar } from "@/components/music/studio-handoff-bar";

export interface AudioCutterCopy {
  uploadPrompt: string;
  uploadHint: string;
  startLabel: string;
  endLabel: string;
  fadeInLabel: string;
  fadeOutLabel: string;
  previewBtn: string;
  stopBtn: string;
  exportBtn: string;
  resetBtn: string;
  privacyNote: string;
}

function fmt(sec: number) {
  const m = Math.floor(sec / 60);
  const s = (sec % 60).toFixed(1).padStart(4, "0");
  return `${m}:${s}`;
}

function safeCloseAudioContext(ctx: AudioContext | null | undefined) {
  if (!ctx || ctx.state === "closed") return;
  try {
    void ctx.close().catch(() => {});
  } catch {
    // Ignore InvalidStateError when AudioContext is already closing/closed
  }
}

export function AudioCutterWorkspace({ copy }: { copy: AudioCutterCopy }) {
  const { user, openPricingModal } = useAppContext();
  const [fromStudioHandoff, setFromStudioHandoff] = useState(false);
  const [fileName, setFileName] = useState("");
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [peaks, setPeaks] = useState<number[]>([]);
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(0);
  const [fadeIn, setFadeIn] = useState(0);
  const [fadeOut, setFadeOut] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [exportedUrl, setExportedUrl] = useState("");
  const [decoding, setDecoding] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const playCtxRef = useRef<AudioContext | null>(null);
  const playSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const exportedRef = useRef("");

  useEffect(() => { exportedRef.current = exportedUrl; }, [exportedUrl]);
  useEffect(() => () => {
    try { playSourceRef.current?.stop(); } catch {}
    playSourceRef.current = null;
    safeCloseAudioContext(playCtxRef.current);
    playCtxRef.current = null;
    if (exportedRef.current) URL.revokeObjectURL(exportedRef.current);
  }, []);

  const decodeFile = async (file: File, isHandoff = false) => {
    setDecoding(true);
    let ctx: AudioContext | null = null;
    try {
      const arrayBuffer = await file.arrayBuffer();
      ctx = new AudioContext();
      const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
      safeCloseAudioContext(ctx);
      ctx = null;
      setAudioBuffer(decoded);
      setFromStudioHandoff(isHandoff);
      setFileName(file.name);
      setPeaks(extractWaveformPeaks(decoded, 96));
      setStartSec(0);
      setEndSec(Number(decoded.duration.toFixed(1)));
      setFadeIn(0);
      setFadeOut(0);
      if (exportedRef.current) {
        URL.revokeObjectURL(exportedRef.current);
        setExportedUrl("");
      }
    } catch {
      toast.error(<span>Unable to decode this audio file. Try MP3, WAV, M4A, or OGG.</span>);
    } finally {
      safeCloseAudioContext(ctx);
      setDecoding(false);
    }
  };

  useEffect(() => {
    const handoff = consumeStudioHandoff("audio");
    if (!handoff?.audioUrl) return;
    let cancelled = false;
    void fetchHandoffAudioAsFile(handoff.audioUrl, handoff.title, handoff.r2Key)
      .then((file) => {
        if (!cancelled) {
          void decodeFile(file, true);
          toast.success(<span>Loaded track from Studio into Audio Cutter</span>);
        }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const stopPreview = () => {
    try { playSourceRef.current?.stop(); } catch {}
    playSourceRef.current = null;
    if (playCtxRef.current) {
      const ctxToClose = playCtxRef.current;
      playCtxRef.current = null;
      safeCloseAudioContext(ctxToClose);
    }
    setIsPlaying(false);
  };

  const togglePreview = () => {
    if (!audioBuffer) return;
    if (isPlaying) {
      stopPreview();
      return;
    }
    const trimmed = trimAudioBuffer(audioBuffer, startSec, endSec, fadeIn, fadeOut);
    const ctx = new AudioContext();
    const src = ctx.createBufferSource();
    src.buffer = trimmed;
    src.connect(ctx.destination);
    src.onended = () => {
      if (playSourceRef.current === src) playSourceRef.current = null;
      if (playCtxRef.current === ctx) playCtxRef.current = null;
      setIsPlaying(false);
      safeCloseAudioContext(ctx);
    };
    playCtxRef.current = ctx;
    playSourceRef.current = src;
    try {
      src.start(0);
      setIsPlaying(true);
    } catch {
      playSourceRef.current = null;
      playCtxRef.current = null;
      safeCloseAudioContext(ctx);
      setIsPlaying(false);
    }
  };

  const handleExport = () => {
    if (!audioBuffer) return;
    if (fromStudioHandoff && !canDownloadGeneratedMusic(user)) {
      openPricingModal("audio_cutter_handoff_download_gate", {
        reason: "download_requires_paid",
        tool: "audio_cutter",
      });
      return;
    }
    const trimmed = trimAudioBuffer(audioBuffer, startSec, endSec, fadeIn, fadeOut);
    const wavBlob = encodeAudioBufferToWavBlob(trimmed);
    if (exportedUrl) URL.revokeObjectURL(exportedUrl);
    const url = URL.createObjectURL(wavBlob);
    setExportedUrl(url);
    const a = document.createElement("a");
    a.href = url;
    a.download = sanitizeAudioFileName(`${fileName.replace(/\.[^.]+$/, "")}-cut`, "wav");
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    toast.success(<span>Trimmed WAV exported ({(endSec - startSec).toFixed(1)}s)!</span>);
  };

  const duration = audioBuffer?.duration || 0;
  const startPct = duration > 0 ? (startSec / duration) * 100 : 0;
  const endPct = duration > 0 ? (endSec / duration) * 100 : 100;

  return (
    <section id="audio-cutter-workspace" translate="no" className="notranslate pb-8 pt-2 sm:pb-10">
      <div className="mx-auto max-w-5xl rounded-2xl border border-stone-700 bg-[#171513] p-5 shadow-[0_22px_70px_rgba(0,0,0,.22)] sm:p-8">
        <input ref={inputRef} type="file" accept=".mp3,.wav,.m4a,.ogg,.flac,audio/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) void decodeFile(f, false); }} />
        {!audioBuffer ? (
          <button
            type="button"
            disabled={decoding}
            onClick={() => inputRef.current?.click()}
            className="flex min-h-60 w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-stone-600 bg-[#0f0e0d] p-8 text-center transition hover:border-[#ff9f0a] hover:bg-[#ff9f0a]/5"
          >
            <span className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-[#ff9f0a]/15 text-[#ff9f0a]">
              <Upload className="size-8" />
            </span>
            <span className="text-xl font-black text-stone-100">{decoding ? "Decoding waveform..." : copy.uploadPrompt}</span>
            <span className="mt-2 text-sm text-stone-400">{copy.uploadHint}</span>
            <span className="mt-4 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">{copy.privacyNote}</span>
          </button>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-lg font-black text-white"><span>{fileName}</span></p>
                <p className="text-xs text-stone-400">
                  <span>Selected: {fmt(startSec)} → {fmt(endSec)} ({(endSec - startSec).toFixed(1)}s of {fmt(duration)})</span>
                </p>
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="secondary" size="sm" onClick={() => inputRef.current?.click()}><span>Change File</span></Button>
                <Button type="button" variant="outline" size="sm" onClick={() => { stopPreview(); setStartSec(0); setEndSec(Number(duration.toFixed(1))); setFadeIn(0); setFadeOut(0); }}>
                  <RotateCcw className="mr-1.5 size-3.5" /><span>{copy.resetBtn}</span>
                </Button>
              </div>
            </div>

            {/* Interactive Waveform Visualizer */}
            <div className="relative flex h-36 items-center gap-[2px] overflow-hidden rounded-xl border border-[#334128] bg-[#0f0e0d] px-3 py-4">
              {peaks.map((pk, idx) => {
                const barPct = (idx / peaks.length) * 100;
                const active = barPct >= startPct && barPct <= endPct;
                return (
                  <div
                    key={idx}
                    className={`flex-1 rounded-full transition-colors ${active ? "bg-[#ff9f0a]" : "bg-stone-700/60"}`}
                    style={{ height: `${Math.round(pk * 100)}%` }}
                  />
                );
              })}
            </div>

            {/* Trim Range & Fade Sliders */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-stone-800 bg-[#11100e] p-4">
                <div className="mb-1.5 flex justify-between text-xs font-bold text-stone-200">
                  <Label><span>{copy.startLabel}</span></Label>
                  <span className="font-mono text-amber-300">{fmt(startSec)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.max(0.1, endSec - 0.5)}
                  step={0.1}
                  value={startSec}
                  onChange={(e) => { stopPreview(); setStartSec(Number(e.target.value)); }}
                  className="w-full cursor-pointer accent-[#ff9f0a]"
                />
              </div>
              <div className="rounded-xl border border-stone-800 bg-[#11100e] p-4">
                <div className="mb-1.5 flex justify-between text-xs font-bold text-stone-200">
                  <Label><span>{copy.endLabel}</span></Label>
                  <span className="font-mono text-amber-300">{fmt(endSec)}</span>
                </div>
                <input
                  type="range"
                  min={Math.min(duration, startSec + 0.5)}
                  max={Number(duration.toFixed(1))}
                  step={0.1}
                  value={endSec}
                  onChange={(e) => { stopPreview(); setEndSec(Number(e.target.value)); }}
                  className="w-full cursor-pointer accent-[#ff9f0a]"
                />
              </div>
              <div className="rounded-xl border border-stone-800 bg-[#11100e] p-4">
                <div className="mb-1.5 flex justify-between text-xs font-bold text-stone-200">
                  <Label><span>{copy.fadeInLabel}</span></Label>
                  <span className="font-mono text-amber-300">{fadeIn.toFixed(1)}s</span>
                </div>
                <input type="range" min={0} max={5} step={0.1} value={fadeIn} onChange={(e) => setFadeIn(Number(e.target.value))} className="w-full cursor-pointer accent-[#ff9f0a]" />
              </div>
              <div className="rounded-xl border border-stone-800 bg-[#11100e] p-4">
                <div className="mb-1.5 flex justify-between text-xs font-bold text-stone-200">
                  <Label><span>{copy.fadeOutLabel}</span></Label>
                  <span className="font-mono text-amber-300">{fadeOut.toFixed(1)}s</span>
                </div>
                <input type="range" min={0} max={5} step={0.1} value={fadeOut} onChange={(e) => setFadeOut(Number(e.target.value))} className="w-full cursor-pointer accent-[#ff9f0a]" />
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Button type="button" variant="secondary" onClick={togglePreview} className="h-12 flex-1 text-base font-bold">
                {isPlaying ? <Pause className="mr-2 size-5" /> : <Play className="mr-2 size-5" />}
                <span>{isPlaying ? copy.stopBtn : copy.previewBtn}</span>
              </Button>
              <Button type="button" onClick={handleExport} className="h-12 flex-1 !bg-[#ff9f0a] text-base font-black !text-stone-950 hover:!bg-[#ffb239]">
                {fromStudioHandoff && !canDownloadGeneratedMusic(user) ? <Lock className="mr-2 size-5" /> : <Scissors className="mr-2 size-5" />}
                <span>{copy.exportBtn}</span>
              </Button>
            </div>

            {exportedUrl && (
              <div className="rounded-xl border border-amber-400/30 bg-[#0f0e0d] p-4">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-white"><span>Trimmed WAV Ready</span></span>
                  <a href={exportedUrl} download={sanitizeAudioFileName(`${fileName.replace(/\.[^.]+$/, "")}-cut`, "wav")} className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 hover:underline">
                    <Download className="size-3.5" /><span>Download WAV again</span>
                  </a>
                </div>
                <audio controls src={exportedUrl} className="w-full" />
                <StudioHandoffBar audioUrl={exportedUrl} title={`${fileName.replace(/\.[^.]+$/, "")} (Trimmed)`} duration={endSec - startSec} sourceTool="/audio-cutter" excludeHref="/audio-cutter" />
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
