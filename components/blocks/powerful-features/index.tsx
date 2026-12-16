"use client";

import {
  Wand2,
  Mic2,
  Download,
  Zap,
  Users,
  Shield
} from "lucide-react";
import { useScrollAnimation } from "@/components/hooks/useScrollAnimation";
import { useTranslations } from "next-intl";

const accentStyles = [
  { border: "border-stone-700", iconBg: "bg-amber-400/15", iconColor: "text-amber-300" },
  { border: "border-stone-700", iconBg: "bg-stone-700/45", iconColor: "text-stone-200" },
  { border: "border-stone-700", iconBg: "bg-amber-500/12", iconColor: "text-amber-200" },
  { border: "border-stone-700", iconBg: "bg-stone-800", iconColor: "text-amber-300" },
  { border: "border-stone-700", iconBg: "bg-zinc-800", iconColor: "text-zinc-200" },
  { border: "border-stone-700", iconBg: "bg-amber-400/15", iconColor: "text-amber-300" },
];

export default function PowerfulFeatures() {
  const { ref, isVisible } = useScrollAnimation();
  const t = useTranslations('powerful_features');
  const badge = t.has("badge") ? t("badge") : "Features";

  const features = [
    {
      icon: Wand2,
      title: t('features.advanced_ai.title'),
      description: t('features.advanced_ai.description'),
    },
    {
      icon: Mic2,
      title: t('features.vocal_synthesis.title'),
      description: t('features.vocal_synthesis.description'),
    },
    {
      icon: Download,
      title: t('features.audio_export.title'),
      description: t('features.audio_export.description'),
    },
    {
      icon: Zap,
      title: t('features.real_time.title'),
      description: t('features.real_time.description'),
    },
    {
      icon: Users,
      title: t('features.collaborative.title'),
      description: t('features.collaborative.description'),
    },
    {
      icon: Shield,
      title: t('features.commercial_license.title'),
      description: t('features.commercial_license.description'),
    },
  ];

  return (
    <section
      ref={ref}
      className="relative overflow-hidden bg-[#11100e] py-14 md:py-20"
    >
      {/* Background */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_12%,rgba(120,113,108,0.18),transparent_30%),radial-gradient(circle_at_82%_18%,rgba(245,158,11,0.08),transparent_24%),linear-gradient(180deg,#11100e_0%,#181512_100%)]" />
      <div className="absolute left-1/2 top-0 h-px w-2/3 -translate-x-1/2 bg-gradient-to-r from-transparent via-stone-600 to-transparent" />

      <div className="relative z-10 mx-auto w-full max-w-[1500px] px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className={`mx-auto mb-12 max-w-4xl text-center transition-all duration-700 md:mb-20 ${
          isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
        }`}>
          <span className="mb-4 inline-block rounded-full border border-stone-700 bg-stone-900 px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-amber-300">
            {badge}
          </span>
          <h2 className="mb-4 break-words text-2xl font-black leading-tight text-stone-100 sm:text-4xl md:text-5xl lg:text-6xl [overflow-wrap:anywhere]">
            {t('title')}
          </h2>
          <p className="mx-auto max-w-3xl break-words text-sm font-medium leading-relaxed text-stone-400 sm:text-base md:text-lg [overflow-wrap:anywhere]">
            {t('description')}
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 md:gap-6">
          {features.map((feature, index) => {
            const accent = accentStyles[index % accentStyles.length];
            const IconComponent = feature.icon;

            return (
              <div
                key={index}
                className={`group relative min-w-0 transition-all duration-700 ${
                  isVisible
                    ? 'opacity-100 translate-y-0'
                    : 'opacity-0 translate-y-10'
                }`}
                style={{ transitionDelay: `${index * 100}ms` }}
              >
                {/* Card */}
                <div className={`relative h-full rounded-2xl border ${accent.border} bg-[#1b1814] p-6 shadow-[0_18px_55px_rgba(0,0,0,0.22)] transition-all duration-500 hover:-translate-y-1 hover:border-amber-400/70 hover:bg-[#211d18] hover:shadow-[0_22px_60px_rgba(0,0,0,0.32)] md:p-8`}>
                  {/* Corner glow */}
                  <div className="absolute -top-px left-1/4 right-1/4 h-px bg-gradient-to-r from-transparent via-amber-400/60 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

                  {/* Icon */}
                  <div className={`mb-5 inline-flex h-12 w-12 items-center justify-center rounded-xl ${accent.iconBg} ${accent.iconColor} transition-transform duration-300 group-hover:scale-110 group-hover:rotate-[-4deg]`}>
                    <IconComponent className="w-6 h-6" />
                  </div>

                  {/* Content */}
                  <h3 className="mb-3 break-words text-lg font-black leading-tight text-stone-100 md:text-xl [overflow-wrap:anywhere]">
                    {feature.title}
                  </h3>
                  <p className="break-words text-sm font-medium leading-relaxed text-stone-400 md:text-base [overflow-wrap:anywhere]">
                    {feature.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
