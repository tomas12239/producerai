"use client";

import { Link } from "@/i18n/routing";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useRef } from "react";
import { getHomeMusicTools, type MusicToolCard } from "@/components/blocks/ai-music-tool-links/data";

function ToolLogo({ card, alt }: { card: MusicToolCard; alt: string }) {
  if (card.logoSrc) {
    return <img src={card.logoSrc} alt={alt} className="h-10 w-10 rounded-md object-contain" loading="lazy" />;
  }
  return <Sparkles className="h-5 w-5 text-white" />;
}

export default function FeaturedMusicHub() {
  const t = useTranslations("featured_music_hub");
  const scrollerRef = useRef<HTMLDivElement>(null);
  const cards = useMemo(() => getHomeMusicTools(), []);
  const scrollCards = (direction: "left" | "right") => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    scroller.scrollBy({ left: direction === "left" ? -scroller.clientWidth : scroller.clientWidth, behavior: "smooth" });
  };

  return (
    <section id="featured-music-hub" className="bg-background py-10 sm:py-12 lg:py-14">
      <div className="mx-auto w-full max-w-[1920px] px-3 sm:px-4 md:px-6 lg:px-8 xl:px-12">
        <div className="mx-auto mb-6 flex max-w-3xl flex-col items-center gap-3 text-center sm:mb-8">
          <span className="inline-flex rounded-full border border-sky-500/20 bg-sky-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-sky-200">{t("badge")}</span>
          <h2 className="break-words text-2xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl [overflow-wrap:anywhere]">{t("title")}</h2>
          <p className="break-words text-sm leading-6 text-muted-foreground sm:text-base [overflow-wrap:anywhere]">{t("description")}</p>
        </div>
        <div className="mb-5 flex justify-end gap-3">
          <button type="button" aria-label={t("scroll_left")} onClick={() => scrollCards("left")} className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/5 text-foreground hover:bg-white/10"><ChevronLeft className="h-5 w-5" /></button>
          <button type="button" aria-label={t("scroll_right")} onClick={() => scrollCards("right")} className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/5 text-foreground hover:bg-white/10"><ChevronRight className="h-5 w-5" /></button>
        </div>
        <div ref={scrollerRef} className="-mx-3 overflow-x-auto px-3 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div className="grid auto-cols-[minmax(236px,1fr)] grid-flow-col grid-rows-2 gap-3 sm:auto-cols-[minmax(260px,1fr)] lg:auto-cols-[calc((100%_-_60px)_/_6)]">
            {cards.map((card) => {
              const key = card.key.replaceAll("_", "-");
              const title = t.has(`cards.${key}.title`) ? t(`cards.${key}.title`) : card.title;
              const label = t.has(`cards.${key}.label`) ? t(`cards.${key}.label`) : t("card_label");
              const description = t.has(`cards.${key}.description`) ? t(`cards.${key}.description`) : card.description;
              return (
                <Link key={card.href} href={card.href as any} className="group relative flex h-full min-h-[198px] min-w-0 flex-col overflow-hidden rounded-lg border bg-[#0b1120] p-4 text-white transition-all duration-300 hover:-translate-y-1 hover:border-white/20" style={{ borderColor: card.edge, backgroundImage: `linear-gradient(180deg, ${card.surface} 0%, rgba(15,23,42,.96) 38%, rgba(2,6,23,1) 100%)` }}>
                  <div className="absolute inset-x-0 top-0 h-20 opacity-80 blur-3xl" style={{ background: `radial-gradient(circle at top, ${card.accent}, transparent 72%)` }} />
                  <div className="relative z-10 flex h-full flex-col">
                    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg border bg-white/5" style={{ borderColor: card.edge }}><ToolLogo card={card} alt={t("logo_alt", { tool: title })} /></div>
                    <div className="mb-2 break-words text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-300 [overflow-wrap:anywhere]">{label}</div>
                    <h3 className="break-words text-base font-semibold leading-5 text-white [overflow-wrap:anywhere]">{title}</h3>
                    <p className="mt-3 line-clamp-4 break-words text-sm leading-5 text-slate-300 [overflow-wrap:anywhere]">{description}</p>
                    <div className="mt-auto break-words pt-4 text-sm font-medium text-sky-200 transition-transform group-hover:translate-x-1 [overflow-wrap:anywhere]">{t("try_tool", { tool: title })}</div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
