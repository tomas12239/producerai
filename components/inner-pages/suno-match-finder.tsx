"use client";

import { useState } from "react";
import NextLink from "next/link";
import { Scale } from "lucide-react";

type PriorityId = "occasional" | "tags" | "wav" | "youtube";

const PRIORITIES: {
  id: PriorityId;
  label: string;
  winner: string;
  badge: string;
  reason: string;
  ctaHref: string;
  ctaLabel: string;
}[] = [
  {
    id: "occasional",
    label: "Occasional Projects (No Monthly Waste)",
    winner: "Best Fit: Producer AI One-Time Credit Packs",
    badge: "Producer AI Advantage",
    reason:
      "If you only create tracks a few times per quarter, Producer AI lets you buy $20–$800 credit packs that never expire and include commercial licensing, avoiding unused monthly resets.",
    ctaHref: "/pricing",
    ctaLabel: "View Credit Packs →",
  },
  {
    id: "tags",
    label: "Beat Tags, DJ Drops & Lyrics in One Studio",
    winner: "Best Fit: Producer AI Studio",
    badge: "Producer AI Advantage",
    reason:
      "Producer AI pairs full text-to-music generation with dedicated AI Producer Tag prompt workflows and a standalone AI Lyrics Generator inside one browser tab.",
    ctaHref: "/tools/producer-tag-generator",
    ctaLabel: "Open Producer Tag Studio →",
  },
  {
    id: "wav",
    label: "Lossless WAV Exports & Multi-Track Stems",
    winner: "Best Fit: Suno Directly",
    badge: "Honest Suno Win",
    reason:
      "Producer AI currently exports downloadable MP3 files without WAV stem splitting. If your DAW mastering chain requires native lossless WAV stems or day-one experimental Suno checkpoints, Suno directly is the better choice.",
    ctaHref: "/commercial-license",
    ctaLabel: "Check Format Specs →",
  },
  {
    id: "youtube",
    label: "Fast YouTube Background Tracks + Clear Refunds",
    winner: "Best Fit: Producer AI Lite or Pro",
    badge: "Producer AI Advantage",
    reason:
      "Lite ($9.90/mo for 800 credits) covers up to 160 tracks with commercial monetization rights, private mode, and a proportional unused-credit refund policy.",
    ctaHref: "/use-cases/youtube-music",
    ctaLabel: "Explore YouTube Music →",
  },
];

export function SunoMatchFinderWidget() {
  const [selected, setSelected] = useState<PriorityId>("occasional");
  const current = PRIORITIES.find((p) => p.id === selected) ?? PRIORITIES[0];

  return (
    <div className="rounded-2xl border border-[#334128] bg-[#151411] p-5 shadow-[0_24px_70px_rgba(0,0,0,0.45)] sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
        <div className="flex items-center gap-2 text-sm font-bold text-sky-300">
          <Scale className="h-5 w-5 shrink-0" />
          <span>Interactive Workflow Fit Finder: Producer AI vs Suno</span>
        </div>
        <span className="text-xs text-stone-400">Pick your #1 requirement</span>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {PRIORITIES.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSelected(item.id)}
            className={`min-h-[48px] rounded-xl border px-3.5 py-3 text-left text-sm font-semibold leading-snug transition ${
              selected === item.id
                ? "border-sky-400 bg-sky-400/15 text-[#f4efe7]"
                : "border-white/10 bg-black/30 text-stone-300 hover:border-white/25"
            }`}
          >
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      <div className="mt-5 flex flex-col gap-4 rounded-xl border border-white/10 bg-black/35 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-2xl">
          <span className="inline-block rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-bold text-[#bef264]">
            {current.badge}
          </span>
          <p className="mt-2 text-lg font-bold text-[#f4efe7]">{current.winner}</p>
          <p className="mt-1 text-sm leading-relaxed text-stone-300">{current.reason}</p>
        </div>
        <NextLink
          href={current.ctaHref}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl bg-[#7fff19] px-5 py-2.5 text-sm font-black text-stone-950 transition hover:bg-[#94ff3b]"
        >
          <span>{current.ctaLabel}</span>
        </NextLink>
      </div>
    </div>
  );
}
