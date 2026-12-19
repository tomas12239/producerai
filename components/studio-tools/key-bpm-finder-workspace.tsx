"use client";

import { useEffect, useRef, useState } from "react";
import { Activity, Disc3, Gauge, Music2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { detectBpmAndKeyFromSamples, type KeyBpmAnalysisResult } from "@/lib/web-audio-utils";
import { consumeStudioHandoff, fetchHandoffAudioAsFile } from "@/lib/studio-handoff";
import { StudioHandoffBar } from "@/components/music/studio-handoff-bar";

export interface KeyBpmCopy {
  uploadPrompt: string;
  uploadHint: string;
  privacyNote: string;
  bpmLabel: string;
  keyLabel: string;
  camelotLabel: string;
  energyLabel: string;
  tapTitle: string;
  tapHint: string;
}

interface AnalyzedItem {
  id: string;
  name: string;
  audioUrl: string;
  result: KeyBpmAnalysisResult;
}

export function KeyBpmFinderWorkspace({ copy }: { copy: KeyBpmCopy }) {
  const [items, setItems] = useState<AnalyzedItem[]>([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [tapBpm, setTapBpm] = useState<number | null>(null);
  const tapTimesRef = useRef<number[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const analyzeFiles = async (fileList: File[]) => {
    if (!fileList.length) return;
    setAnalyzing(true);
    const next: AnalyzedItem[] = [];
    for (const file of fileList.slice(0, 8)) {
      try {
        const buf = await file.arrayBuffer();
        const ctx = new AudioContext();
        let decoded: AudioBuffer;
        try {
          decoded = await ctx.decodeAudioData(buf.slice(0));
        } finally {
          if (ctx.state !== "closed") {
            await ctx.close().catch(() => {});
          }
        }
        // Mix to mono Float32Array
        const mono = new Float32Array(decoded.length);
        const channels = decoded.numberOfChannels;
        for (let c = 0; c < channels; c += 1) {
          const data = decoded.getChannelData(c);
          for (let i = 0; i < decoded.length; i += 1) {
            mono[i] += data[i] / channels;
          }
        }
        const result = detectBpmAndKeyFromSamples(mono, decoded.sampleRate);
        next.push({
          id: `${file.name}-${Date.now()}-${Math.random()}`,
          name: file.name,
          audioUrl: URL.createObjectURL(file),
          result,
        });
      } catch {
        toast.error(<span>Could not decode {file.name}</span>);
      }
    }
    if (next.length) {
      setItems((prev) => [...next, ...prev]);
      toast.success(<span>Analyzed {next.length} track(s) locally!</span>);
    }
    setAnalyzing(false);
  };

  useEffect(() => {
    const handoff = consumeStudioHandoff("audio");
    if (!handoff?.audioUrl) return;
    let cancelled = false;
    void fetchHandoffAudioAsFile(handoff.audioUrl, handoff.title, handoff.r2Key)
      .then((f) => { if (!cancelled) void analyzeFiles([f]); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const handleTap = () => {
    const now = performance.now();
    const list = tapTimesRef.current.filter((t) => now - t < 3000);
    list.push(now);
    tapTimesRef.current = list.slice(-8);
    if (list.length >= 2) {
      let sum = 0;
      for (let i = 1; i < list.length; i += 1) sum += list[i] - list[i - 1];
      const avgMs = sum / (list.length - 1);
      if (avgMs > 150) setTapBpm(Math.round(60000 / avgMs));
    }
  };

  const latest = items[0];

  return (
    <section id="key-bpm-finder-workspace" translate="no" className="notranslate pb-8 pt-2 sm:pb-10">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="rounded-2xl border border-stone-700 bg-[#171513] p-5 shadow-[0_22px_70px_rgba(0,0,0,.22)] sm:p-8">
          <input ref={inputRef} type="file" multiple accept=".mp3,.wav,.m4a,.ogg,.flac,audio/*" className="sr-only" onChange={(e) => { const list = Array.from(e.target.files || []); if (list.length) void analyzeFiles(list); e.target.value = ""; }} />
          <div className="grid gap-4 md:grid-cols-[1.6fr_1fr]">
            <button
              type="button"
              disabled={analyzing}
              onClick={() => inputRef.current?.click()}
              className="flex min-h-44 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-stone-600 bg-[#0f0e0d] p-6 text-center transition hover:border-[#ff9f0a] hover:bg-[#ff9f0a]/5"
            >
              <span className="mb-3 flex size-14 items-center justify-center rounded-2xl bg-[#ff9f0a]/15 text-[#ff9f0a]">
                <Upload className="size-7" />
              </span>
              <span className="text-lg font-black text-stone-100">{analyzing ? "Analyzing BPM & Musical Key..." : copy.uploadPrompt}</span>
              <span className="mt-1.5 text-xs text-stone-400">{copy.uploadHint}</span>
              <span className="mt-3 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-300">{copy.privacyNote}</span>
            </button>

            <div className="flex flex-col items-center justify-center rounded-2xl border border-[#334128] bg-[#0f0e0d] p-5 text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-amber-300"><span>{copy.tapTitle}</span></p>
              <p className="mt-2 font-mono text-4xl font-black text-white"><span>{tapBpm ? `${tapBpm}` : "--"}</span></p>
              <p className="text-xs text-stone-400"><span>BPM</span></p>
              <Button type="button" onClick={handleTap} className="mt-4 w-full !bg-[#ff9f0a] font-black !text-stone-950 hover:!bg-[#ffb239]">
                <Activity className="mr-2 size-4" /><span>Tap Beat</span>
              </Button>
              <p className="mt-2 text-[11px] text-stone-500"><span>{copy.tapHint}</span></p>
            </div>
          </div>

          {latest && (
            <div className="mt-6 space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-amber-400/40 bg-[#0f0e0d] p-4 text-center">
                  <Gauge className="mx-auto mb-1.5 size-5 text-[#ff9f0a]" />
                  <p className="text-xs text-stone-400"><span>{copy.bpmLabel}</span></p>
                  <p className="mt-1 font-mono text-3xl font-black text-white"><span>{latest.result.bpm}</span></p>
                  <p className="mt-1 text-[11px] text-stone-500"><span>Half {latest.result.halfBpm} · Double {latest.result.doubleBpm}</span></p>
                </div>
                <div className="rounded-xl border border-amber-400/40 bg-[#0f0e0d] p-4 text-center">
                  <Music2 className="mx-auto mb-1.5 size-5 text-emerald-400" />
                  <p className="text-xs text-stone-400"><span>{copy.keyLabel}</span></p>
                  <p className="mt-1 text-2xl font-black text-white"><span>{latest.result.fullKey}</span></p>
                  <p className="mt-1 text-[11px] text-stone-500"><span>Confidence {latest.result.confidence}%</span></p>
                </div>
                <div className="rounded-xl border border-stone-700 bg-[#0f0e0d] p-4 text-center">
                  <Disc3 className="mx-auto mb-1.5 size-5 text-cyan-400" />
                  <p className="text-xs text-stone-400"><span>{copy.camelotLabel}</span></p>
                  <p className="mt-1 font-mono text-3xl font-black text-cyan-300"><span>{latest.result.camelot}</span></p>
                  <p className="mt-1 text-[11px] text-stone-500"><span>Harmonic DJ Wheel</span></p>
                </div>
                <div className="rounded-xl border border-stone-700 bg-[#0f0e0d] p-4 text-center">
                  <Activity className="mx-auto mb-1.5 size-5 text-pink-400" />
                  <p className="text-xs text-stone-400"><span>{copy.energyLabel}</span></p>
                  <p className="mt-1 font-mono text-3xl font-black text-white"><span>{latest.result.energy}%</span></p>
                  <p className="mt-1 text-[11px] text-stone-500"><span>{Math.floor(latest.result.durationSeconds / 60)}:{String(Math.floor(latest.result.durationSeconds % 60)).padStart(2, "0")}</span></p>
                </div>
              </div>

              <div className="space-y-3">
                {items.map((item) => (
                  <div key={item.id} className="rounded-xl border border-[#334128] bg-[#0f0e0d] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="truncate font-bold text-white">{item.name}</span>
                      <div className="flex items-center gap-2 text-xs font-mono">
                        <span className="rounded bg-amber-400/15 px-2 py-0.5 font-bold text-amber-300">{item.result.bpm} BPM</span>
                        <span className="rounded bg-emerald-400/15 px-2 py-0.5 font-bold text-emerald-300">{item.result.fullKey}</span>
                        <span className="rounded bg-cyan-400/15 px-2 py-0.5 font-bold text-cyan-300">{item.result.camelot}</span>
                        <button type="button" onClick={() => setItems((cur) => cur.filter((x) => x.id !== item.id))} className="text-stone-500 hover:text-red-400" aria-label="Remove item">
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    </div>
                    <audio controls src={item.audioUrl} className="mt-3 h-9 w-full" />
                    <StudioHandoffBar audioUrl={item.audioUrl} title={item.name.replace(/\.[^.]+$/, "")} duration={item.result.durationSeconds} sourceTool="/key-bpm-finder" excludeHref="/key-bpm-finder" />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
