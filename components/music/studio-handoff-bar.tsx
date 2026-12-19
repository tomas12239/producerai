"use client";

import { useRouter } from "@/i18n/routing";
import { saveStudioHandoff } from "@/lib/studio-handoff";
import {
  AudioLines,
  Disc3,
  FastForward,
  Gauge,
  Layers3,
  Mic2,
  MicOff,
  Scissors,
  Sliders,
  Sparkles,
  Waves,
} from "lucide-react";

type TrackVariant = "song" | "vocals" | "instrumental";

interface HandoffAction {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  targetMode?: string;
}

const SONG_ACTIONS: HandoffAction[] = [
  { href: "/ai-music-extender", label: "Extend", icon: FastForward },
  { href: "/ai-vocal-remover", label: "Vocal Remover", icon: MicOff },
  { href: "/ai-stem-splitter", label: "Split Stems", icon: Layers3 },
  { href: "/ai-music-remixer", label: "Remix", icon: Sliders },
  { href: "/ai-cover-generator", label: "AI Cover", icon: Disc3 },
  { href: "/ai-voice-changer", label: "Change Voice", icon: Sparkles },
  { href: "/audio-cutter", label: "Trim", icon: Scissors },
  { href: "/key-bpm-finder", label: "Key & BPM", icon: Gauge },
  { href: "/slowed-and-reverb-generator", label: "Slowed+Reverb", icon: Waves },
];

const VOCAL_ACTIONS: HandoffAction[] = [
  { href: "/ai-instrumental-generator", label: "Add Instrumental", icon: AudioLines, targetMode: "add" },
  { href: "/ai-voice-changer", label: "Change Voice", icon: Sparkles },
  { href: "/audio-cutter", label: "Trim", icon: Scissors },
  { href: "/slowed-and-reverb-generator", label: "Slowed+Reverb", icon: Waves },
];

const INSTRUMENTAL_ACTIONS: HandoffAction[] = [
  { href: "/add-vocals-to-music", label: "Add Vocals", icon: Mic2 },
  { href: "/ai-music-extender", label: "Extend", icon: FastForward },
  { href: "/audio-cutter", label: "Trim", icon: Scissors },
  { href: "/key-bpm-finder", label: "Key & BPM", icon: Gauge },
  { href: "/slowed-and-reverb-generator", label: "Slowed+Reverb", icon: Waves },
];

export function StudioHandoffBar({
  audioUrl,
  r2Key,
  title,
  duration,
  sourceTool,
  variant = "song",
  compact = false,
  excludeHref,
}: {
  audioUrl?: string;
  r2Key?: string;
  title?: string;
  duration?: number;
  sourceTool?: string;
  variant?: TrackVariant;
  compact?: boolean;
  excludeHref?: string;
}) {
  const router = useRouter();
  if (!audioUrl) return null;

  const baseActions =
    variant === "vocals"
      ? VOCAL_ACTIONS
      : variant === "instrumental"
        ? INSTRUMENTAL_ACTIONS
        : SONG_ACTIONS;
  const actions = baseActions
    .filter((a) => a.href !== excludeHref)
    .slice(0, compact ? 4 : 6);

  const handleOpen = (action: HandoffAction, event: React.MouseEvent) => {
    event.stopPropagation();
    saveStudioHandoff({
      kind: "audio",
      audioUrl,
      r2Key,
      title,
      duration,
      sourceTool,
      targetMode: action.targetMode,
    });
    router.push(action.href as any);
  };

  return (
    <div
      translate="no"
      className={`notranslate flex flex-wrap items-center gap-1.5 ${compact ? "mt-2" : "mt-3 border-t border-white/10 pt-3"}`}
      onClick={(e) => e.stopPropagation()}
    >
      {!compact && (
        <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-stone-400">
          <span>Continue in Studio:</span>
        </span>
      )}
      {actions.map((action) => {
        const Icon = action.icon;
        return (
          <button
            key={action.href}
            type="button"
            onClick={(e) => handleOpen(action, e)}
            className="inline-flex items-center gap-1 rounded-lg border border-amber-400/25 bg-amber-400/10 px-2 py-1 text-[11px] font-semibold text-amber-200 transition hover:border-amber-400/60 hover:bg-amber-400/20 hover:text-white"
          >
            <Icon className="size-3 shrink-0" />
            <span>{action.label}</span>
          </button>
        );
      })}
      {!compact && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            router.push("/" as any);
          }}
          className="inline-flex items-center gap-1 rounded-lg bg-[#ff9f0a] px-2.5 py-1 text-[11px] font-black text-stone-950 transition hover:bg-[#ffb239]"
        >
          <Sparkles className="size-3 shrink-0" />
          <span>Create AI Song</span>
        </button>
      )}
    </div>
  );
}
