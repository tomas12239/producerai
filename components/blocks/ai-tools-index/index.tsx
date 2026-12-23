import { Link } from "@/i18n/routing";
import PricingI18n from "@/components/blocks/pricing-i18n";
import { AI_MUSIC_TOOL_CARDS, AI_MUSIC_TOOL_CATEGORIES } from "@/components/blocks/ai-music-tool-links/data";
import { ArrowRight, CreditCard, Music2, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";

export default function AIToolsIndex() {
  const t = useTranslations("ai_tools_index");
  const footerT = useTranslations("footer");
  return (
    <main className="bg-background text-foreground">
      <section className="border-b border-border/60 py-16 sm:py-20">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center px-4 text-center sm:px-6 lg:px-8">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-sky-300">{t("hero.eyebrow")}</p>
          <h1 className="max-w-5xl break-words text-balance text-4xl font-bold tracking-tight [overflow-wrap:anywhere] sm:text-5xl lg:text-6xl">{t("hero.title")}</h1>
          <p className="mt-5 max-w-3xl break-words text-base leading-7 text-muted-foreground [overflow-wrap:anywhere] sm:text-lg">{t("hero.description")}</p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/"
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-400 px-5 text-sm font-black text-slate-950 shadow-lg shadow-orange-500/20 transition hover:brightness-110"
            >
              <Sparkles className="h-4 w-4" />
              <span>Create Song</span>
            </Link>
            <Link
              href="/pricing"
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-400/10 px-5 text-sm font-bold text-amber-200 transition hover:border-amber-400 hover:bg-amber-400/20"
            >
              <CreditCard className="h-4 w-4" />
              <span>{footerT("pricing")}</span>
            </Link>
          </div>
        </div>
      </section>
      <section className="py-12 sm:py-16">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="space-y-12">
            {AI_MUSIC_TOOL_CATEGORIES.map((category) => {
              const cards = AI_MUSIC_TOOL_CARDS.filter((card) => card.category === category);
              if (!cards.length) return null;
              return (
                <section key={category} aria-labelledby={`ai-tools-${category}`}>
                  <div className="mb-6 max-w-3xl">
                    <h2 id={`ai-tools-${category}`} className="break-words text-balance text-2xl font-semibold tracking-tight [overflow-wrap:anywhere] sm:text-3xl">{t(`categories.${category}.title`)}</h2>
                    <p className="mt-2 break-words text-sm leading-6 text-muted-foreground [overflow-wrap:anywhere] sm:text-base">{t(`categories.${category}.description`)}</p>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {cards.map((card) => {
                      const title = t.has(`cards.${card.key}.title`) ? t(`cards.${card.key}.title`) : card.title;
                      const description = t.has(`cards.${card.key}.description`) ? t(`cards.${card.key}.description`) : card.description;
                      return (
                        <Link key={card.href} href={card.href as any} className="group relative flex min-h-[210px] flex-col overflow-hidden rounded-lg border bg-[#0b1120] p-5 text-white transition duration-300 hover:-translate-y-1 hover:border-white/20" style={{ borderColor: card.edge, backgroundImage: `linear-gradient(180deg, ${card.surface} 0%, rgba(15,23,42,.96) 42%, rgba(2,6,23,1) 100%)` }}>
                          <div className="absolute inset-x-0 top-0 h-24 opacity-70 blur-3xl" style={{ background: `radial-gradient(circle at top, ${card.accent}, transparent 72%)` }} />
                          <div className="relative z-10 flex h-full flex-col">
                            <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-md border bg-white/5" style={{ borderColor: card.edge }}><Music2 className="h-5 w-5" /></div>
                            <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-300">{t("card_label")}</div>
                            <h3 className="text-xl font-semibold leading-6 text-white">{title}</h3>
                            <p className="mt-3 line-clamp-4 text-sm leading-6 text-slate-300">{description}</p>
                            <div className="mt-auto flex items-center gap-2 pt-5 text-sm font-semibold text-sky-200 transition-transform group-hover:translate-x-1">{t("try_tool", { tool: title })}<ArrowRight className="h-4 w-4" /></div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      </section>
      <div className="border-t border-border/60">
        <PricingI18n />
      </div>
    </main>
  );
}
