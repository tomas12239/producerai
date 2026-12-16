"use client";

import { Link } from "@/i18n/routing";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { useLocale } from "next-intl";
import { useRef } from "react";
import { getRelatedMusicTools, type MusicToolCard } from "@/components/blocks/ai-music-tool-links/data";

const RELATED_COPY = {
  "de": {
    "eyebrow": "Ähnliche Tools",
    "title": "Weitere KI-Musiktools entdecken",
    "description": "Vergleiche weitere KI-Musik-Workflows und öffne direkt die passende Tool-Seite.",
    "try_tool": "{tool} ausprobieren",
    "scroll_left": "Ähnliche KI-Musiktools nach links scrollen",
    "scroll_right": "Ähnliche KI-Musiktools nach rechts scrollen",
    "logo_alt": "Logo von {tool}",
    "card_label": "Musikmodell",
    "card_description": "Nutze {tool}, um KI-Musik zu erstellen, Modelle zu vergleichen und produktionsreife Songentwürfe zu entwickeln.",
    "cards": {}
  },
  "en": {
    "eyebrow": "Related tools",
    "title": "Explore More AI Music Tools",
    "description": "Continue comparing nearby AI music workflows with direct links to focused tool pages.",
    "try_tool": "Try {tool}",
    "scroll_left": "Scroll related AI music tools left",
    "scroll_right": "Scroll related AI music tools right",
    "logo_alt": "{tool} logo",
    "card_label": "Music model",
    "card_description": "Use {tool} for AI music generation, model comparison, and production-ready song drafts.",
    "cards": {
      "flow-music": {
        "title": "Flow Music",
        "label": "Music model",
        "description": "Use Flow Music for AI music generation, model comparison, and production-ready song drafts."
      },
      "music-gpt": {
        "title": "Music GPT",
        "label": "Music model",
        "description": "Use Music GPT for AI music generation, model comparison, and production-ready song drafts."
      },
      "mureka-ai": {
        "title": "Mureka AI",
        "label": "Music model",
        "description": "Use Mureka AI for AI music generation, model comparison, and production-ready song drafts."
      },
      "tad-ai": {
        "title": "Tad AI",
        "label": "Music model",
        "description": "Use Tad AI for AI music generation, model comparison, and production-ready song drafts."
      },
      "soniva-music-ai": {
        "title": "Soniva Music AI",
        "label": "Music model",
        "description": "Use Soniva Music AI for AI music generation, model comparison, and production-ready song drafts."
      },
      "ace-step-ai": {
        "title": "ACE-Step AI",
        "label": "Music model",
        "description": "Use ACE-Step AI for AI music generation, model comparison, and production-ready song drafts."
      },
      "aiva-music": {
        "title": "AIVA Music",
        "label": "Music model",
        "description": "Use AIVA Music for AI music generation, model comparison, and production-ready song drafts."
      },
      "beatoven-ai": {
        "title": "Beatoven AI",
        "label": "Music model",
        "description": "Use Beatoven AI for AI music generation, model comparison, and production-ready song drafts."
      },
      "boomy-ai": {
        "title": "Boomy AI",
        "label": "Music model",
        "description": "Use Boomy AI for AI music generation, model comparison, and production-ready song drafts."
      },
      "brev-ai": {
        "title": "Brev AI",
        "label": "Music model",
        "description": "Use Brev AI for AI music generation, model comparison, and production-ready song drafts."
      },
      "fadr-ai": {
        "title": "Fadr AI",
        "label": "Music model",
        "description": "Use Fadr AI for AI music generation, model comparison, and production-ready song drafts."
      },
      "insmelo-ai": {
        "title": "Insmelo AI",
        "label": "Music model",
        "description": "Use Insmelo AI for AI music generation, model comparison, and production-ready song drafts."
      },
      "loudly-ai": {
        "title": "Loudly AI",
        "label": "Music model",
        "description": "Use Loudly AI for AI music generation, model comparison, and production-ready song drafts."
      },
      "mozart-ai-music": {
        "title": "Mozart AI Music",
        "label": "Music model",
        "description": "Use Mozart AI Music for AI music generation, model comparison, and production-ready song drafts."
      },
      "mubert-music": {
        "title": "Mubert Music",
        "label": "Music model",
        "description": "Use Mubert Music for AI music generation, model comparison, and production-ready song drafts."
      },
      "sonauto-ai": {
        "title": "Sonauto AI",
        "label": "Music model",
        "description": "Use Sonauto AI for AI music generation, model comparison, and production-ready song drafts."
      },
      "soundraw-ai": {
        "title": "Soundraw AI",
        "label": "Music model",
        "description": "Use Soundraw AI for AI music generation, model comparison, and production-ready song drafts."
      },
      "udio-music": {
        "title": "Udio Music",
        "label": "Music model",
        "description": "Use Udio Music for AI music generation, model comparison, and production-ready song drafts."
      },
      "zona-ai-music": {
        "title": "Zona AI Music",
        "label": "Music model",
        "description": "Use Zona AI Music for AI music generation, model comparison, and production-ready song drafts."
      }
    }
  },
  "es": {
    "eyebrow": "Herramientas relacionadas",
    "title": "Descubre más herramientas de música con IA",
    "description": "Sigue comparando flujos de trabajo de música con IA y accede directamente a la herramienta que necesitas.",
    "try_tool": "Probar {tool}",
    "scroll_left": "Desplazar las herramientas de música con IA hacia la izquierda",
    "scroll_right": "Desplazar las herramientas de música con IA hacia la derecha",
    "logo_alt": "Logotipo de {tool}",
    "card_label": "Modelo musical",
    "card_description": "Usa {tool} para generar música con IA, comparar modelos y crear borradores de canciones listos para producción.",
    "cards": {}
  },
  "nl": {
    "eyebrow": "Gerelateerde tools",
    "title": "Ontdek meer AI-muziektools",
    "description": "Vergelijk meer workflows voor AI-muziek en ga direct naar de tool die bij je past.",
    "try_tool": "{tool} proberen",
    "scroll_left": "Gerelateerde AI-muziektools naar links scrollen",
    "scroll_right": "Gerelateerde AI-muziektools naar rechts scrollen",
    "logo_alt": "Logo van {tool}",
    "card_label": "Muziekmodel",
    "card_description": "Gebruik {tool} om AI-muziek te maken, modellen te vergelijken en productieklare songconcepten te ontwikkelen.",
    "cards": {}
  },
  "ko": {
    "eyebrow": "관련 도구",
    "title": "더 많은 AI 음악 도구 살펴보기",
    "description": "다양한 AI 음악 작업 방식을 비교하고 원하는 도구 페이지로 바로 이동하세요.",
    "try_tool": "{tool} 사용해 보기",
    "scroll_left": "관련 AI 음악 도구를 왼쪽으로 스크롤",
    "scroll_right": "관련 AI 음악 도구를 오른쪽으로 스크롤",
    "logo_alt": "{tool} 로고",
    "card_label": "음악 모델",
    "card_description": "{tool}로 AI 음악을 만들고 모델을 비교하며 제작에 바로 활용할 수 있는 곡 초안을 완성하세요.",
    "cards": {}
  },
  "pt-BR": {
    "eyebrow": "Ferramentas relacionadas",
    "title": "Conheça mais ferramentas de música com IA",
    "description": "Compare outros fluxos de criação de música com IA e acesse diretamente a ferramenta ideal.",
    "try_tool": "Experimentar {tool}",
    "scroll_left": "Rolar as ferramentas de música com IA para a esquerda",
    "scroll_right": "Rolar as ferramentas de música com IA para a direita",
    "logo_alt": "Logotipo do {tool}",
    "card_label": "Modelo musical",
    "card_description": "Use {tool} para gerar música com IA, comparar modelos e criar rascunhos de músicas prontos para produção.",
    "cards": {}
  },
  "th": {
    "eyebrow": "เครื่องมือที่เกี่ยวข้อง",
    "title": "สำรวจเครื่องมือสร้างเพลง AI เพิ่มเติม",
    "description": "เปรียบเทียบขั้นตอนการทำเพลงด้วย AI แบบต่าง ๆ แล้วไปยังหน้าเครื่องมือที่ตรงกับความต้องการได้ทันที",
    "try_tool": "ลองใช้ {tool}",
    "scroll_left": "เลื่อนเครื่องมือสร้างเพลง AI ที่เกี่ยวข้องไปทางซ้าย",
    "scroll_right": "เลื่อนเครื่องมือสร้างเพลง AI ที่เกี่ยวข้องไปทางขวา",
    "logo_alt": "โลโก้ {tool}",
    "card_label": "โมเดลเพลง",
    "card_description": "ใช้ {tool} เพื่อสร้างเพลงด้วย AI เปรียบเทียบโมเดล และทำเพลงฉบับร่างที่พร้อมนำไปผลิตต่อ",
    "cards": {}
  }
} as const;

type RelatedLocale = keyof typeof RELATED_COPY;
type LocalizedCardCopy = { title?: string; label?: string; description?: string };

function getCopy(locale: string) {
  return RELATED_COPY[locale as RelatedLocale] ?? RELATED_COPY.en ?? Object.values(RELATED_COPY)[0];
}

function formatTryTool(template: string, tool: string) {
  return template.replace("{tool}", tool);
}

function ToolLogo({ card, alt }: { card: MusicToolCard; alt: string }) {
  if (card.logoSrc) return <img src={card.logoSrc} alt={alt} className="h-10 w-10 rounded-md object-contain" loading="lazy" />;
  return <Sparkles className="h-5 w-5 text-white" />;
}

export default function RelatedMusicTools({ currentHref }: { currentHref: string }) {
  const locale = useLocale();
  const copy = getCopy(locale);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const cards = getRelatedMusicTools(currentHref);
  const scrollCards = (direction: "left" | "right") => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    scroller.scrollBy({ left: direction === "left" ? -scroller.clientWidth : scroller.clientWidth, behavior: "smooth" });
  };
  return (
    <section id="related-music-tools" className="bg-background py-10 sm:py-12">
      <div className="mx-auto w-full max-w-[1920px] px-3 sm:px-4 md:px-6 lg:px-8 xl:px-12">
        <div className="mb-6 max-w-3xl">
          <p className="mb-2 break-words text-xs font-semibold uppercase tracking-[0.18em] text-sky-300 [overflow-wrap:anywhere]">{copy.eyebrow}</p>
          <h2 className="break-words text-2xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl [overflow-wrap:anywhere]">{copy.title}</h2>
          <p className="mt-3 break-words text-sm leading-6 text-muted-foreground sm:text-base [overflow-wrap:anywhere]">{copy.description}</p>
        </div>
        <div className="mb-5 flex justify-end gap-3">
          <button type="button" aria-label={copy.scroll_left} onClick={() => scrollCards("left")} className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/5 text-foreground hover:bg-white/10"><ChevronLeft className="h-5 w-5" /></button>
          <button type="button" aria-label={copy.scroll_right} onClick={() => scrollCards("right")} className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/5 text-foreground hover:bg-white/10"><ChevronRight className="h-5 w-5" /></button>
        </div>
        <div ref={scrollerRef} className="-mx-3 overflow-x-auto px-3 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div className="grid auto-cols-[minmax(236px,1fr)] grid-flow-col grid-rows-2 gap-3 sm:auto-cols-[minmax(260px,1fr)] lg:auto-cols-[calc((100%_-_60px)_/_6)]">
            {cards.map((card) => {
              const key = card.key.replaceAll("_", "-");
              const localizedCard = (copy.cards as Record<string, LocalizedCardCopy>)[key];
              const title = localizedCard?.title ?? card.title;
              const label = localizedCard?.label ?? copy.card_label;
              const description =
                localizedCard?.description ??
                formatTryTool(copy.card_description, title);
              return (
                <Link key={card.href} href={card.href as any} className="group relative flex h-full min-h-[198px] min-w-0 flex-col overflow-hidden rounded-lg border bg-[#0b1120] p-4 text-white transition-all duration-300 hover:-translate-y-1 hover:border-white/20" style={{ borderColor: card.edge, backgroundImage: `linear-gradient(180deg, ${card.surface} 0%, rgba(15,23,42,.96) 38%, rgba(2,6,23,1) 100%)` }}>
                  <div className="absolute inset-x-0 top-0 h-20 opacity-80 blur-3xl" style={{ background: `radial-gradient(circle at top, ${card.accent}, transparent 72%)` }} />
                  <div className="relative z-10 flex h-full flex-col">
                    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg border bg-white/5" style={{ borderColor: card.edge }}><ToolLogo card={card} alt={formatTryTool(copy.logo_alt, title)} /></div>
                    <div className="mb-2 break-words text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-300 [overflow-wrap:anywhere]">{label}</div>
                    <h3 className="break-words text-base font-semibold leading-5 text-white [overflow-wrap:anywhere]">{title}</h3>
                    <p className="mt-3 line-clamp-4 break-words text-sm leading-5 text-slate-300 [overflow-wrap:anywhere]">{description}</p>
                    <div className="mt-auto break-words pt-4 text-sm font-medium text-sky-200 transition-transform group-hover:translate-x-1 [overflow-wrap:anywhere]">{formatTryTool(copy.try_tool, title)}</div>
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
