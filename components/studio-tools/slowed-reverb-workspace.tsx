"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Loader2, Lock, Sparkles, Upload, Waves } from "lucide-react";
import { toast } from "sonner";
import { useAppContext } from "@/contexts/app";
import { canDownloadGeneratedMusic } from "@/lib/music-download-gate";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { encodeAudioBufferToWavBlob, renderSlowedReverbBuffer } from "@/lib/web-audio-utils";
import { consumeStudioHandoff, fetchHandoffAudioAsFile, sanitizeAudioFileName } from "@/lib/studio-handoff";
import { StudioHandoffBar } from "@/components/music/studio-handoff-bar";

export interface SlowedReverbCopy {
  uploadPrompt: string;
  uploadHint: string;
  privacyNote: string;
  speedLabel: string;
  reverbLabel: string;
  decayLabel: string;
  warmthLabel: string;
  renderBtn: string;
  renderingBtn: string;
  downloadBtn: string;
}

const PRESETS = [
  { name: "Classic Slowed + Reverb", speed: 0.85, wet: 0.42, decay: 3.4, warmth: 11000 },
  { name: "Dreamy Cathedral", speed: 0.78, wet: 0.62, decay: 5.0, warmth: 8500 },
  { name: "Lo-Fi Warm Tape", speed: 0.88, wet: 0.28, decay: 2.2, warmth: 6200 },
  { name: "Nightcore Sped Up", speed: 1.22, wet: 0.14, decay: 1.4, warmth: 18000 },
];

export function SlowedReverbWorkspace({ copy }: { copy: SlowedReverbCopy }) {
  const { user, openPricingModal } = useAppContext();
  const [fromStudioHandoff, setFromStudioHandoff] = useState(false);
  const [fileName, setFileName] = useState("");
  const [sourceBuffer, setSourceBuffer] = useState<AudioBuffer | null>(null);
  const [speedRate, setSpeedRate] = useState(0.85);
  const [reverbWet, setReverbWet] = useState(0.42);
  const [reverbDecay, setReverbDecay] = useState(3.4);
  const [warmthHz, setWarmthHz] = useState(11000);
  const [rendering, setRendering] = useState(false);
  const [outputUrl, setOutputUrl] = useState("");
  const [outputDuration, setOutputDuration] = useState(0);

  const inputRef = useRef<HTMLInputElement>(null);
  const outputRef = useRef("");

  useEffect(() => { outputRef.current = outputUrl; }, [outputUrl]);
  useEffect(() => () => { if (outputRef.current) URL.revokeObjectURL(outputRef.current); }, []);

  const loadAudioFile = async (file: File, isHandoff = false) => {
    try {
      const ab = await file.arrayBuffer();
      const ctx = new AudioContext();
      let decoded: AudioBuffer;
      try {
        decoded = await ctx.decodeAudioData(ab.slice(0));
      } finally {
        if (ctx.state !== "closed") {
          await ctx.close().catch(() => {});
        }
      }
      setSourceBuffer(decoded);
      setFromStudioHandoff(isHandoff);
      setFileName(file.name);
      if (outputRef.current) {
        URL.revokeObjectURL(outputRef.current);
        setOutputUrl("");
      }
    } catch {
      toast.error(<span>Unable to decode audio file. Please choose MP3, WAV, M4A, or OGG.</span>);
    }
  };

  useEffect(() => {
    const handoff = consumeStudioHandoff("audio");
    if (!handoff?.audioUrl) return;
    let cancelled = false;
    void fetchHandoffAudioAsFile(handoff.audioUrl, handoff.title, handoff.r2Key)
      .then((file) => {
        if (!cancelled) {
          void loadAudioFile(file, true);
          toast.success(<span>Loaded track from Studio into Slowed & Reverb Generator</span>);
        }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const handleRender = async () => {
    if (!sourceBuffer) return;
    setRendering(true);
    try {
      const rendered = await renderSlowedReverbBuffer(sourceBuffer, {
        speedRate,
        reverbWet,
        reverbDecay,
        warmthFilterHz: warmthHz,
      });
      const blob = encodeAudioBufferToWavBlob(rendered);
      if (outputUrl) URL.revokeObjectURL(outputUrl);
      const url = URL.createObjectURL(blob);
      setOutputUrl(url);
      setOutputDuration(rendered.duration);
      toast.success(<span>Slowed & Reverb WAV rendered!</span>);
    } catch {
      toast.error(<span>Rendering failed in browser. Try a shorter clip under 6 minutes.</span>);
    } finally {
      setRendering(false);
    }
  };

  return (
    <section id="slowed-and-reverb-workspace" translate="no" className="notranslate pb-8 pt-2 sm:pb-10">
      <div className="mx-auto max-w-5xl rounded-2xl border border-stone-700 bg-[#171513] p-5 shadow-[0_22px_70px_rgba(0,0,0,.22)] sm:p-8">
        <input ref={inputRef} type="file" accept=".mp3,.wav,.m4a,.ogg,.flac,audio/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) void loadAudioFile(f, false); }} />

        {!sourceBuffer ? (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex min-h-60 w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-stone-600 bg-[#0f0e0d] p-8 text-center transition hover:border-[#ff9f0a] hover:bg-[#ff9f0a]/5"
          >
            <span className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-[#ff9f0a]/15 text-[#ff9f0a]">
              <Upload className="size-8" />
            </span>
            <span className="text-xl font-black text-stone-100">{copy.uploadPrompt}</span>
            <span className="mt-2 text-sm text-stone-400">{copy.uploadHint}</span>
            <span className="mt-4 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">{copy.privacyNote}</span>
          </button>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-lg font-black text-white"><span>{fileName}</span></p>
                <p className="text-xs text-stone-400"><span>Original length: {Math.floor(sourceBuffer.duration / 60)}:{String(Math.floor(sourceBuffer.duration % 60)).padStart(2, "0")}</span></p>
              </div>
              <Button type="button" variant="secondary" size="sm" onClick={() => inputRef.current?.click()}><span>Change Audio</span></Button>
            </div>

            {/* 1-click Presets */}
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => { setSpeedRate(p.speed); setReverbWet(p.wet); setReverbDecay(p.decay); setWarmthHz(p.warmth); }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#334128] bg-[#0f0e0d] px-3.5 py-1.5 text-xs font-bold text-stone-200 transition hover:border-[#ff9f0a] hover:text-amber-300"
                >
                  <Sparkles className="size-3.5 text-[#ff9f0a]" />
                  <span>{p.name}</span>
                </button>
              ))}
            </div>

            {/* DSP Controls */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-stone-800 bg-[#11100e] p-4">
                <div className="mb-1.5 flex justify-between text-xs font-bold text-stone-200">
                  <Label><span>{copy.speedLabel}</span></Label>
                  <span className="font-mono text-amber-300">{speedRate.toFixed(2)}x</span>
                </div>
                <input type="range" min={0.65} max={1.35} step={0.01} value={speedRate} onChange={(e) => setSpeedRate(Number(e.target.value))} className="w-full cursor-pointer accent-[#ff9f0a]" />
              </div>
              <div className="rounded-xl border border-stone-800 bg-[#11100e] p-4">
                <div className="mb-1.5 flex justify-between text-xs font-bold text-stone-200">
                  <Label><span>{copy.reverbLabel}</span></Label>
                  <span className="font-mono text-amber-300">{Math.round(reverbWet * 100)}%</span>
                </div>
                <input type="range" min={0} max={0.85} step={0.02} value={reverbWet} onChange={(e) => setReverbWet(Number(e.target.value))} className="w-full cursor-pointer accent-[#ff9f0a]" />
              </div>
              <div className="rounded-xl border border-stone-800 bg-[#11100e] p-4">
                <div className="mb-1.5 flex justify-between text-xs font-bold text-stone-200">
                  <Label><span>{copy.decayLabel}</span></Label>
                  <span className="font-mono text-amber-300">{reverbDecay.toFixed(1)}s</span>
                </div>
                <input type="range" min={1.0} max={6.0} step={0.2} value={reverbDecay} onChange={(e) => setReverbDecay(Number(e.target.value))} className="w-full cursor-pointer accent-[#ff9f0a]" />
              </div>
              <div className="rounded-xl border border-stone-800 bg-[#11100e] p-4">
                <div className="mb-1.5 flex justify-between text-xs font-bold text-stone-200">
                  <Label><span>{copy.warmthLabel}</span></Label>
                  <span className="font-mono text-amber-300">{(warmthHz / 1000).toFixed(1)} kHz</span>
                </div>
                <input type="range" min={4000} max={18000} step={500} value={warmthHz} onChange={(e) => setWarmthHz(Number(e.target.value))} className="w-full cursor-pointer accent-[#ff9f0a]" />
              </div>
            </div>

            <Button type="button" disabled={rendering} onClick={() => void handleRender()} className="h-14 w-full rounded-xl !bg-[#ff9f0a] text-base font-black !text-stone-950 hover:!bg-[#ffb239]">
              {rendering ? <Loader2 className="mr-2 size-5 animate-spin" /> : <Waves className="mr-2 size-5" />}
              <span>{rendering ? copy.renderingBtn : copy.renderBtn}</span>
            </Button>

            {outputUrl && (
              <div className="rounded-xl border border-amber-400/35 bg-[#0f0e0d] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-white"><span>Rendered Audio Ready ({Math.floor(outputDuration / 60)}:{String(Math.floor(outputDuration % 60)).padStart(2, "0")})</span></span>
                  {fromStudioHandoff && !canDownloadGeneratedMusic(user) ? (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        openPricingModal("slowed_reverb_handoff_download_gate", {
                          reason: "download_requires_paid",
                          tool: "slowed_and_reverb",
                        })
                      }
                    >
                      <Lock className="mr-1.5 size-4" /><span>{copy.downloadBtn}</span>
                    </Button>
                  ) : (
                    <Button asChild variant="secondary" size="sm">
                      <a href={outputUrl} download={sanitizeAudioFileName(`${fileName.replace(/\.[^.]+$/, "")}-slowed-reverb`, "wav")}>
                        <Download className="mr-1.5 size-4" /><span>{copy.downloadBtn}</span>
                      </a>
                    </Button>
                  )}
                </div>
                <audio controls src={outputUrl} className="w-full" />
                <StudioHandoffBar audioUrl={outputUrl} title={`${fileName.replace(/\.[^.]+$/, "")} (Slowed + Reverb)`} duration={outputDuration} sourceTool="/slowed-and-reverb-generator" excludeHref="/slowed-and-reverb-generator" />
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
