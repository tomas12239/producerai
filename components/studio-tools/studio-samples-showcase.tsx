"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Pause, Play } from "lucide-react";

const STUDIO_SAMPLES = [
  { id: 1, title: "Heartbreak Souvenirs", duration: "4:12", image: "/imgs/showworks/1.jpeg", audio: "/audio/showworks/1.mp3" },
  { id: 2, title: "K Bye", duration: "3:42", image: "/imgs/showworks/2.webp", audio: "/audio/showworks/2.mp3" },
  { id: 3, title: "Summer Dreams", duration: "3:28", image: "/imgs/showworks/3.webp", audio: "/audio/showworks/3.mp3" },
  { id: 4, title: "Neon Nights", duration: "4:05", image: "/imgs/showworks/4.webp", audio: "/audio/showworks/4.mp3" },
];

export function StudioSamplesShowcase({ heading = "Sample Studio Tracks" }: { heading?: string }) {
  const [playingId, setPlayingId] = useState<number | null>(null);
  const refs = useRef<Record<number, HTMLAudioElement | null>>({});

  useEffect(() => () => {
    Object.values(refs.current).forEach((el) => el?.pause());
  }, []);

  const toggle = (id: number) => {
    Object.entries(refs.current).forEach(([key, el]) => {
      if (Number(key) !== id && el) {
        el.pause();
        el.currentTime = 0;
      }
    });
    const el = refs.current[id];
    if (!el) return;
    if (playingId === id) {
      el.pause();
      setPlayingId(null);
    } else {
      void el.play().then(() => setPlayingId(id)).catch(() => setPlayingId(null));
    }
  };

  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <h2 className="mb-4 flex-shrink-0 text-xl font-black text-[#f4efe7] sm:text-2xl">
        <span>{heading}</span>
      </h2>
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        {STUDIO_SAMPLES.map((work) => (
          <article
            key={work.id}
            className="group relative aspect-square overflow-hidden rounded-[14px] border border-[#334128] bg-[#0f0e0d] transition hover:-translate-y-0.5 hover:border-[#ff9f0a]/80"
          >
            <Image src={work.image} alt={`${work.title} studio sample`} fill sizes="(max-width:640px) 45vw, 22vw" className="object-cover transition duration-300 group-hover:scale-105" />
            <audio ref={(el) => { refs.current[work.id] = el; }} src={work.audio} preload="none" onEnded={() => setPlayingId(null)} />
            <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black via-black/60 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 z-10 p-3">
              <p className="truncate text-sm font-black text-white sm:text-base"><span>{work.title}</span></p>
              <p className="text-xs font-semibold text-white/80"><span>{work.duration}</span></p>
            </div>
            <span className="absolute right-2 top-2 z-20 inline-flex items-center gap-1 rounded-full bg-[#00c85a] px-2 py-0.5 text-[10px] font-bold text-white">
              <CheckCircle2 className="size-3" />
              <span>Studio</span>
            </span>
            <button
              type="button"
              onClick={() => toggle(work.id)}
              aria-label={`${playingId === work.id ? "Pause" : "Play"} ${work.title}`}
              className="absolute inset-0 z-20 flex items-center justify-center bg-black/35 opacity-0 transition-opacity hover:opacity-100 focus-visible:opacity-100"
            >
              <span className="flex size-11 items-center justify-center rounded-full bg-black/70 text-white">
                {playingId === work.id ? <Pause className="size-5" /> : <Play className="ml-0.5 size-5" />}
              </span>
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}
