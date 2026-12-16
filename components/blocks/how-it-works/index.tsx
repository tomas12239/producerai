"use client";

import { useScrollAnimation } from "@/components/hooks/useScrollAnimation";
import { useTranslations } from "next-intl";

export default function HowItWorks() {
  const { ref, isVisible } = useScrollAnimation();
  const t = useTranslations('how_it_works');
  const steps = [
    {
      title: t('steps.upload.title'),
      description: t('steps.upload.description')
    },
    {
      title: t('steps.style.title'),
      description: t('steps.style.description')
    },
    {
      title: t('steps.generate.title'),
      description: t('steps.generate.description')
    }
  ];

  const stepMeta = [
    {
      number: "01",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-7 h-7">
          <path d="M9 9l10.5-3m0 0l-10.5 3m10.5-3v11.25M9 9v11.25M9 9l-4.5 1.5M9 9L4.5 7.5M9 9l4.5-1.5M9 9v11.25m10.5-3l-4.5 1.5m4.5-1.5l4.5 1.5M9 20.25l10.5-3" />
        </svg>
      ),
    },
    {
      number: "02",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-7 h-7">
          <path d="M12 18v-5.25m0 0a6.01 6.01 0 001.5-.189m-1.5.189a6.01 6.01 0 01-1.5-.189m3.75 7.478a12.06 12.06 0 01-4.5 0m3.75 2.383a14.406 14.406 0 01-3 0M14.25 18v-.192c0-.983.658-1.823 1.508-2.316a7.5 7.5 0 10-7.517 0c.85.493 1.509 1.333 1.509 2.316V18" />
        </svg>
      ),
    },
    {
      number: "03",
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-7 h-7">
          <path d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
        </svg>
      ),
    },
  ];

  // HowTo Schema for SEO rich results
  const howToSchema = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    "name": t('title'),
    "description": t('description'),
    "totalTime": "PT2M",
    "tool": [{ "@type": "HowToTool", "name": "Producer AI" }],
    "step": steps.map((step, index) => ({
      "@type": "HowToStep",
      "position": index + 1,
      "name": step.title,
      "text": step.description,
      "url": `${typeof window !== 'undefined' ? window.location.origin : 'https://www.producerai.art'}#step-${index + 1}`
    }))
  };

  return (
    <section
      ref={ref}
      className="relative overflow-hidden bg-white py-14 md:py-20"
    >
      {/* HowTo JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }}
      />

      {/* Background */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(20,184,166,0.10),transparent_26%)]" />

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className={`mx-auto mb-12 max-w-3xl text-center transition-all duration-700 md:mb-20 ${
          isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
        }`}>
          <span className="mb-4 inline-block rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-teal-700">
            {t("subtitle")}
          </span>
          <h2 className="mb-4 break-words text-2xl font-black leading-tight text-slate-950 sm:text-3xl md:text-5xl lg:text-6xl [overflow-wrap:anywhere]">
            {t('title')}
          </h2>
          <p className="mx-auto max-w-2xl break-words text-sm font-medium leading-relaxed text-slate-600 sm:text-base md:text-lg [overflow-wrap:anywhere]">
            {t('description')}
          </p>
        </div>

        {/* Steps */}
        <div className="relative mx-auto w-full max-w-6xl">
          {/* Desktop connecting line */}
          <div className="hidden lg:block absolute top-16 left-[calc(16.67%+2rem)] right-[calc(16.67%+2rem)]">
            <div className={`h-px bg-gradient-to-r from-teal-300 via-slate-300 to-teal-300 transition-all duration-1000 delay-300 ${
              isVisible ? 'opacity-100 scale-x-100' : 'opacity-0 scale-x-0'
            }`} style={{ transformOrigin: 'left center' }} />
          </div>

          <div className="grid min-w-0 grid-cols-1 items-start gap-10 md:grid-cols-3 md:gap-6 lg:gap-8">
            {steps.map((step, index) => (
              <div
                key={index}
                className={`relative min-w-0 transition-all duration-700 ${
                  isVisible
                    ? 'opacity-100 translate-y-0'
                    : 'opacity-0 translate-y-10'
                }`}
                style={{ transitionDelay: `${index * 150}ms` }}
              >
                {/* Number + icon */}
                <div className="flex flex-col items-center mb-6">
                  <div className="relative mb-3 flex h-16 w-16 items-center justify-center rounded-2xl border border-teal-200 bg-teal-50 text-teal-700 shadow-sm transition-transform duration-300 hover:scale-110">
                    {stepMeta[index].icon}
                  </div>
                  <span className="text-sm font-black tracking-wider text-slate-400">
                    {stepMeta[index].number}
                  </span>
                </div>

                {/* Arrow connector */}
                {index < steps.length - 1 && (
                  <div className="hidden lg:flex absolute top-8 -right-4 z-10 justify-center">
                    <svg viewBox="0 0 16 16" fill="currentColor" className={`w-4 h-4 text-slate-300 transition-opacity duration-700 delay-500 ${
                      isVisible ? 'opacity-100' : 'opacity-0'
                    }`}>
                      <path d="M8 0l8 8-8 8-1.5-1.5L11.5 9H0V7h11.5L6.5 1.5 8 0z" />
                    </svg>
                  </div>
                )}

                {/* Content */}
                <div className="min-w-0 text-center">
                  <h3 className="mb-3 break-words text-lg font-black leading-tight text-slate-950 md:text-xl [overflow-wrap:anywhere]">
                    {step.title}
                  </h3>
                  <p className="mx-auto max-w-sm break-words text-sm font-medium leading-relaxed text-slate-600 md:text-base [overflow-wrap:anywhere]">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* CTA */}
          <div className={`flex justify-center mt-12 md:mt-16 transition-all duration-700 delay-500 ${
            isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
          }`}>
            <a
              href="/#upload-section"
              className="group inline-flex max-w-full flex-wrap items-center justify-center gap-2 rounded-2xl bg-slate-950 px-5 py-3.5 text-center font-black text-white transition-all duration-300 hover:-translate-y-0.5 hover:bg-teal-600 hover:shadow-lg sm:px-8"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5 shrink-0">
                <path d="M9 9l10.5-3m0 0l-10.5 3m10.5-3v11.25M9 9v11.25M9 9l-4.5 1.5M9 9L4.5 7.5M9 9l4.5-1.5" />
              </svg>
              <span className="min-w-0 break-words">{t("cta")}</span>
              <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5">
                <path fillRule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
