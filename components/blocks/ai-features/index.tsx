"use client";

import { useScrollAnimation } from "@/components/hooks/useScrollAnimation";
import { useTranslations } from "next-intl";

const featureImages = [
  {
    src: "https://cdn-o.suno.com/splash-page/highlights/highlight%201.png",
    alt: "Producer AI AI music generator for YouTube content creators - compose original songs and background music with artificial intelligence",
  },
  {
    src: "https://cdn-o.suno.com/splash-page/highlights/highlight%202.png",
    alt: "Producer AI podcast music maker - generate professional intro, outro and background music for podcasts using AI technology",
  },
  {
    src: "https://cdn-o.suno.com/splash-page/highlights/highlight%203.png",
    alt: "Producer AI AI for filmmakers - create custom film scores and cinematic soundtracks powered by artificial intelligence",
  },
  {
    src: "https://cdn-o.suno.com/splash-page/highlights/highlight%204.png",
    alt: "Producer AI advertising music tool - produce branded sonic identities and commercial jingles with AI music generation",
  },
  {
    src: "https://cdn-o.suno.com/splash-page/highlights/highlight%205-v2.png",
    alt: "Producer AI AI musician assistant - compose and generate original music across all genres with intelligent AI tools",
  },
  {
    src: "https://cdn-o.suno.com/splash-page/highlights/highlight%206.png",
    alt: "Producer AI brand identity music generator - create signature brand anthems and audio logos with AI music maker",
  },
];

export default function AIFeatures() {
  const { ref, isVisible } = useScrollAnimation();
  const t = useTranslations('ai_features');
  const features = [
    { title: t('features.analysis.title'), description: t('features.analysis.description') },
    { title: t('features.plant_selection.title'), description: t('features.plant_selection.description') },
    { title: t('features.design_optimization.title'), description: t('features.design_optimization.description') },
    { title: t('features.seasonal_planning.title'), description: t('features.seasonal_planning.description') },
    { title: t('features.plant_database.title'), description: t('features.plant_database.description') },
    { title: t('features.instant_results.title'), description: t('features.instant_results.description') },
  ];

  return (
    <section
      ref={ref}
      className={`relative overflow-hidden bg-slate-950 py-16 transition-all duration-1000 md:py-24 ${
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-20'
      }`}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_15%,rgba(45,212,191,0.18),transparent_30%),radial-gradient(circle_at_20%_75%,rgba(255,255,255,0.08),transparent_24%)]" />

      <div className="relative z-10 mx-auto w-full max-w-[1500px] px-4 sm:px-6 lg:px-8">
        {/* Section header */}
        <div className="mb-12 max-w-2xl md:mb-16">
          <div className="mb-4 inline-flex rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-teal-200">
            {t("subtitle")}
          </div>
          <h2 className="break-words text-2xl font-black leading-tight tracking-normal text-white sm:text-4xl md:text-5xl lg:text-6xl [overflow-wrap:anywhere]">
            {t('title')}
          </h2>
          <p className="mt-5 max-w-xl break-words text-sm font-medium leading-relaxed text-white/60 sm:text-base md:text-lg [overflow-wrap:anywhere]">
            {t('description')}
          </p>
        </div>

        {/* Cards grid */}
        <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 sm:gap-6">
          {features.map((feature, index) => {
            const img = featureImages[index];
            return (
              <div
                key={index}
                className="group relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] transition-all duration-500 hover:-translate-y-1 hover:border-teal-300/60 hover:bg-white/[0.07]"
              >
                {/* Content - top */}
                <div className="p-5 pb-3 sm:p-6 sm:pb-4">
                  <h3 className="mb-2 break-words text-base font-black leading-snug text-white sm:text-lg [overflow-wrap:anywhere]">
                    {feature.title}
                  </h3>
                  <p className="break-words text-sm font-medium leading-relaxed text-white/55 transition-colors duration-300 group-hover:text-white/70 [overflow-wrap:anywhere]">
                    {feature.description}
                  </p>
                </div>

                {/* Image - bottom */}
                <div className="relative mt-auto aspect-[16/9] w-full overflow-hidden">
                  <img
                    src={img.src}
                    alt={feature.title}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  {/* Top gradient fade */}
                  <div className="pointer-events-none absolute left-0 right-0 top-0 h-16 bg-gradient-to-b from-slate-950/75 via-slate-950/20 to-transparent" />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
