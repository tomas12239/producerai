import type { Metadata } from "next";
import NextLink from "next/link";
import {
  Check,
  Music2,
  ShieldAlert,
  Sparkles,
  Sun,
  Waves,
} from "lucide-react";

import copy from "@/data/inner-pages/ai-afrobeat-generator.json";
import Crumb from "@/components/blocks/crumb";
import PricingI18n from "@/components/blocks/pricing-i18n";
import { GeneratorForm } from "@/components/music/generator-form";
import { SampleWorks } from "@/components/music/sample-works";
import { MusicGenerationProvider } from "@/contexts/music-generation-context";
import { PromptUseButton } from "@/components/inner-pages/prompt-use-button";
import { InnerFaqAccordion } from "@/components/inner-pages/faq-accordion";
import { getOpenGraphLocale } from "@/lib/seo";

const BASE_URL = (
  process.env.NEXT_PUBLIC_BASE_URL || "https://www.producerai.art"
).replace(/\/+$/, "");

const PAGE_URL = `${BASE_URL}${copy.route}`;

export const metadata: Metadata = {
  title: copy.metaTitle,
  description: copy.metaDescription,
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: copy.metaTitle,
    description: copy.metaDescription,
    url: PAGE_URL,
    siteName: "Producer AI",
    images: [
      {
        url: `${BASE_URL}${copy.ogImage}`,
        width: 1200,
        height: 630,
        alt: copy.metaTitle,
      },
    ],
    locale: getOpenGraphLocale("en"),
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: copy.metaTitle,
    description: copy.metaDescription,
    images: [`${BASE_URL}${copy.ogImage}`],
  },
};

export default function AiAfrobeatGeneratorPage() {
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${BASE_URL}/` },
      { "@type": "ListItem", position: 2, name: "AI Music Tools", item: `${BASE_URL}/tools` },
      { "@type": "ListItem", position: 3, name: copy.h1, item: PAGE_URL },
    ],
  };

  const appLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Producer AI – AI Afrobeat Generator",
    applicationCategory: "MultimediaApplication",
    operatingSystem: "Web",
    url: PAGE_URL,
    description: copy.metaDescription,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  };

  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: copy.faqSection.items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };

  const [leadVisual, ...sideVisuals] = copy.visuals;

  return (
    <div className="producer-dark-page flex-1 bg-[#0f0e0d] text-stone-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(appLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
      />

      {/* 0. Hero + 1:1 Full-Width Homepage Studio */}
      <section
        id="studio-generator"
        className="relative overflow-hidden bg-[#0f0e0d] px-0 pb-8 pt-4 sm:pt-5 lg:pt-5"
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(16,185,129,0.12),transparent_30%),radial-gradient(circle_at_82%_32%,rgba(251,191,36,0.09),transparent_24%),linear-gradient(180deg,#0f0e0d_0%,#101311_48%,#131512_100%)]" />
        <div className="relative z-10 mx-auto w-full max-w-[1660px] px-4 sm:px-6 lg:px-8">
          <div className="mb-3">
            <Crumb
              items={[
                { title: "Home", url: "/" },
                { title: "AI Music Tools", url: "/tools" },
                { title: "AI Afrobeat Generator", url: copy.route, is_active: true },
              ]}
            />
          </div>

          <div className="mx-auto mb-4 min-w-0 max-w-[1480px] text-center md:mb-5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-300">
              <Sun className="h-3.5 w-3.5" />
              <span>{copy.eyebrow}</span>
            </span>
            <h1 className="mx-auto mt-2.5 max-w-[72rem] break-words px-1 text-balance text-[clamp(1.78rem,2.85vw,2.75rem)] font-black leading-[1.08] tracking-normal text-[#f4efe7] [overflow-wrap:anywhere]">
              {copy.h1}
            </h1>
            <p className="mx-auto mt-2 max-w-2xl break-words px-1 text-balance text-[clamp(0.95rem,1.02vw,1.08rem)] font-medium leading-snug text-[#aebb9e] [overflow-wrap:anywhere]">
              {copy.heroLead}
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              {copy.trustBadges.map((badge) => (
                <span
                  key={badge}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-semibold text-stone-200"
                >
                  <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
                  <span>{badge}</span>
                </span>
              ))}
            </div>
          </div>

          <MusicGenerationProvider>
            <div className="grid w-full grid-cols-1 gap-5 xl:grid-cols-[1.08fr,0.92fr]">
              <div className="flex min-h-[540px] flex-col overflow-hidden rounded-[14px] border border-[#334128] bg-[#151411] p-4 shadow-[0_28px_90px_rgba(0,0,0,0.45)] sm:p-5 lg:min-h-[560px]">
                <GeneratorForm defaultPrompt={copy.defaultPrompt} />
              </div>
              <div className="flex min-h-[540px] overflow-hidden rounded-[14px] border border-[#334128] bg-[#171411] p-4 shadow-[0_28px_90px_rgba(0,0,0,0.45)] sm:p-5 lg:min-h-[560px]">
                <SampleWorks />
              </div>
            </div>
          </MusicGenerationProvider>
        </div>
      </section>

      {/* 1. Editorial Banner + 4-Metric Strip */}
      <section className="border-t border-white/10 bg-[#101613] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="max-w-4xl text-2xl font-black text-[#f4efe7] sm:text-3xl">
            {copy.splitIntro.heading}
          </h2>
          <p className="mt-4 max-w-4xl text-lg font-semibold leading-relaxed text-emerald-300">
            {copy.splitIntro.lead}
          </p>
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {copy.splitIntro.paragraphs.map((para) => (
              <p key={para} className="text-sm leading-relaxed text-stone-300 sm:text-base">
                {para}
              </p>
            ))}
          </div>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {copy.splitIntro.metrics.map((m) => (
              <li
                key={m.label}
                className="rounded-xl border border-emerald-400/20 bg-[#141e19] px-5 py-4"
              >
                <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  {m.label}
                </p>
                <p className="mt-1.5 text-base font-black text-[#f4efe7]">{m.value}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 2. Side-by-Side 3-Move Workflow */}
      <section className="border-t border-white/10 bg-[#0f0e0d] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-12 lg:items-start">
          <header className="lg:col-span-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
              <Waves className="h-4 w-4" />
              <span>3-Move Groove Flow</span>
            </span>
            <h2 className="mt-2 text-2xl font-black text-[#f4efe7] sm:text-3xl">
              {copy.stepsSection.heading}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-stone-300 sm:text-base">
              {copy.stepsSection.intro}
            </p>
          </header>
          <ol className="space-y-4 lg:col-span-8">
            {copy.stepsSection.steps.map((step) => (
              <li
                key={step.num}
                className="rounded-2xl border border-emerald-400/20 bg-[#16201b] p-6"
              >
                <p className="flex items-center gap-3">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/20 font-mono text-xs font-black text-emerald-300">
                    {step.num}
                  </span>
                  <span className="text-lg font-bold text-[#f4efe7]">{step.title}</span>
                </p>
                <p className="mt-3 text-sm leading-relaxed text-stone-300">{step.detail}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 3. Two-Column Checkboard Capabilities */}
      <section className="border-t border-white/10 bg-[#111714] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
            <Music2 className="h-4 w-4" />
            <span>Groove Capabilities</span>
          </p>
          <h2 className="mt-2 text-2xl font-black text-[#f4efe7] sm:text-3xl">
            {copy.checklistSection.heading}
          </h2>
          <p className="mt-3 max-w-3xl text-sm text-stone-300 sm:text-base">
            {copy.checklistSection.intro}
          </p>
          <ul className="mt-8 grid gap-5 md:grid-cols-2">
            {copy.checklistSection.items.map((item) => (
              <li
                key={item.title}
                className="rounded-xl border border-white/10 border-l-4 border-l-emerald-400 bg-[#161f1b] p-5"
              >
                <h3 className="text-base font-bold text-[#f4efe7]">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-300">{item.detail}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 4. Asymmetric Visual Bento + 2-Column Tabular Recipe Cards */}
      <section className="border-t border-white/10 bg-[#0f0e0d] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-2xl font-black text-[#f4efe7] sm:text-3xl">
            {copy.recipesSection.heading}
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-stone-300 sm:text-base">
            {copy.recipesSection.intro}
          </p>

          <div className="mt-8 grid gap-5 lg:grid-cols-[1.28fr,0.92fr]">
            {leadVisual && (
              <figure className="flex flex-col justify-between overflow-hidden rounded-2xl border border-emerald-400/25 bg-[#131a16]">
                <img
                  src={leadVisual.src}
                  alt={leadVisual.alt}
                  width={1200}
                  height={720}
                  loading="lazy"
                  className="h-auto w-full object-cover"
                />
                <figcaption className="px-5 py-4 text-sm font-medium text-emerald-100">
                  {leadVisual.caption}
                </figcaption>
              </figure>
            )}
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
              {sideVisuals.map((vis) => (
                <figure
                  key={vis.src}
                  className="overflow-hidden rounded-2xl border border-white/10 bg-[#131a16]"
                >
                  <img
                    src={vis.src}
                    alt={vis.alt}
                    width={1200}
                    height={720}
                    loading="lazy"
                    className="h-auto w-full object-cover"
                  />
                  <figcaption className="px-4 py-3 text-xs font-medium text-stone-300">
                    {vis.caption}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {copy.recipesSection.items.map((recipe) => (
              <article
                key={recipe.title}
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#141917] p-6"
              >
                <header>
                  <p className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                    <span className="rounded-full bg-emerald-500/15 px-3 py-1 font-mono text-xs font-bold text-emerald-300">
                      {recipe.tag}
                    </span>
                    <span className="text-xs text-amber-200">{recipe.bestFor}</span>
                  </p>
                  <h3 className="mt-4 text-lg font-bold text-[#f4efe7]">{recipe.title}</h3>
                  <p className="mt-2.5 rounded-xl bg-black/40 p-3.5 font-mono text-xs leading-relaxed text-stone-300">
                    {recipe.prompt}
                  </p>
                </header>
                <PromptUseButton
                  prompt={recipe.prompt}
                  style={recipe.style}
                  instrumental={recipe.instrumental}
                  label="Load Afrobeat Groove into Studio"
                />
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Horizontal Persona Case Rows */}
      <section className="border-t border-white/10 bg-[#111714] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-2xl font-black text-[#f4efe7] sm:text-3xl">
            {copy.personasSection.heading}
          </h2>
          <p className="mt-3 max-w-3xl text-sm text-stone-300 sm:text-base">
            {copy.personasSection.intro}
          </p>
          <ul className="mt-8 space-y-4">
            {copy.personasSection.items.map((per) => (
              <li
                key={per.role}
                className="grid gap-5 rounded-2xl border border-white/10 bg-[#151e1a] p-6 lg:grid-cols-[240px,1fr,1fr] lg:items-start"
              >
                <header>
                  <span className="inline-block rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300">
                    Creator Profile
                  </span>
                  <h3 className="mt-2.5 text-lg font-bold text-[#f4efe7]">{per.role}</h3>
                </header>
                <p className="text-sm leading-relaxed text-stone-300">
                  <strong className="mb-1 block text-xs uppercase tracking-wider text-amber-300">
                    Challenge
                  </strong>
                  {per.pain}
                </p>
                <p className="text-sm leading-relaxed text-stone-200">
                  <strong className="mb-1 block text-xs uppercase tracking-wider text-emerald-300">
                    Studio Outcome
                  </strong>
                  {per.outcome}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 6. Polyrhythm Groove Profile Cards */}
      <section className="border-t border-white/10 bg-[#0f0e0d] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-2xl font-black text-[#f4efe7] sm:text-3xl">
            {copy.polyrhythmSection.heading}
          </h2>
          <p className="mt-3 max-w-3xl text-sm text-stone-300 sm:text-base">
            {copy.polyrhythmSection.intro}
          </p>
          <div className="mt-8 space-y-4">
            {copy.polyrhythmSection.profiles.map((prof) => (
              <article
                key={prof.style}
                className="grid gap-4 rounded-2xl border border-white/10 bg-[#131917] p-5 md:grid-cols-[190px,130px,1fr,1fr]"
              >
                <header>
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                    Groove Style
                  </p>
                  <h3 className="mt-1 text-base font-black text-[#f4efe7]">{prof.style}</h3>
                </header>
                <p className="text-sm">
                  <span className="block text-xs font-bold uppercase tracking-wider text-stone-400">
                    Tempo
                  </span>
                  <span className="mt-1 block font-mono font-bold text-amber-300">{prof.bpm}</span>
                </p>
                <p className="text-sm text-stone-300">
                  <span className="block text-xs font-bold uppercase tracking-wider text-stone-400">
                    Percussion &amp; Instruments
                  </span>
                  <span className="mt-1 block">
                    {prof.groove} {prof.instrumentation}
                  </span>
                </p>
                <p className="text-sm text-stone-200">
                  <span className="block text-xs font-bold uppercase tracking-wider text-emerald-300">
                    Prompt Direction
                  </span>
                  <span className="mt-1 block">{prof.promptTip}</span>
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Dual Bordered Scope Panels */}
      <section className="border-t border-white/10 bg-[#111714] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-2xl font-black text-[#f4efe7] sm:text-3xl">
            {copy.fitSection.heading}
          </h2>
          <p className="mt-3 max-w-3xl text-sm text-stone-300 sm:text-base">
            {copy.fitSection.intro}
          </p>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <aside className="rounded-2xl border border-emerald-400/30 bg-[#121c17] p-6">
              <h3 className="flex items-center gap-2 text-lg font-bold text-emerald-300">
                <Check className="h-5 w-5" />
                <span>{copy.fitSection.goodFitTitle}</span>
              </h3>
              <ul className="mt-4 space-y-3 text-sm leading-relaxed text-stone-200">
                {copy.fitSection.goodFit.map((pt) => (
                  <li key={pt} className="flex gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </aside>

            <aside className="rounded-2xl border border-amber-400/25 bg-[#1a1712] p-6">
              <h3 className="flex items-center gap-2 text-lg font-bold text-amber-300">
                <ShieldAlert className="h-5 w-5" />
                <span>{copy.fitSection.boundaryTitle}</span>
              </h3>
              <ul className="mt-4 space-y-3 text-sm leading-relaxed text-stone-300">
                {copy.fitSection.boundaries.map((pt) => (
                  <li key={pt} className="flex gap-2.5">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </aside>
          </div>
        </div>
      </section>

      {/* 8. 3-Column Elevated Emerald-Top Review Cards */}
      <section className="border-t border-white/10 bg-[#0f0e0d] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-2xl font-black text-[#f4efe7] sm:text-3xl">
            {copy.reviewsSection.heading}
          </h2>
          <p className="mt-3 max-w-3xl text-sm text-stone-300 sm:text-base">
            {copy.reviewsSection.intro}
          </p>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {copy.reviewsSection.items.map((rev) => (
              <blockquote
                key={rev.name}
                className="flex flex-col justify-between rounded-2xl border border-white/10 border-t-2 border-t-emerald-400 bg-[#141a17] p-6"
              >
                <p className="text-sm leading-relaxed text-stone-200">
                  <span className="mb-3 inline-block rounded-md bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-300">
                    {rev.tag}
                  </span>
                  <span className="block">&ldquo;{rev.quote}&rdquo;</span>
                </p>
                <footer className="mt-5 border-t border-white/10 pt-3">
                  <p className="text-sm font-bold text-[#f4efe7]">{rev.name}</p>
                  <p className="text-xs text-stone-400">{rev.role}</p>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* 9. Shared Single-Source Pricing */}
      <div className="border-t border-white/10">
        <PricingI18n />
      </div>

      {/* 10. FAQ + OG Visual + Related Tools + Notice */}
      <section className="border-t border-white/10 bg-[#0f0e0d] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-2xl font-black text-[#f4efe7] sm:text-3xl">
            {copy.faqSection.heading}
          </h2>
          <div className="mt-6">
            <InnerFaqAccordion items={copy.faqSection.items} />
          </div>

          <figure className="mt-10 overflow-hidden rounded-2xl border border-emerald-400/20 bg-[#141a17]">
            <img
              src={copy.ogImage}
              alt={`${copy.h1} studio overview card`}
              width={1200}
              height={630}
              loading="lazy"
              className="h-auto w-full object-cover"
            />
          </figure>

          <nav aria-label="Related Afrobeat tools" className="mt-12 grid gap-5 md:grid-cols-3">
            {copy.relatedTools.map((rel) => (
              <article
                key={rel.href}
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#141a17] p-5"
              >
                <header>
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                    {rel.badge}
                  </span>
                  <h3 className="mt-2 text-lg font-bold text-[#f4efe7]">{rel.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-stone-300">{rel.description}</p>
                </header>
                <NextLink
                  href={rel.href}
                  className="mt-4 inline-flex min-h-[44px] items-center text-sm font-bold text-[#7fff19] hover:underline"
                >
                  <span>{rel.cta}</span>
                </NextLink>
              </article>
            ))}
          </nav>

          <aside className="mt-10 flex flex-col gap-4 rounded-2xl border border-dashed border-emerald-400/30 bg-[#131916] p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-bold text-[#f4efe7]">{copy.notice.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-stone-400">{copy.notice.body}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href="#studio-generator"
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-emerald-400 px-5 py-2.5 text-sm font-black text-stone-950 hover:bg-emerald-300"
              >
                <span>Generate Afrobeat ↑</span>
              </a>
              <NextLink
                href={copy.notice.ctaHref}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-stone-200 hover:border-emerald-400/60"
              >
                <span>{copy.notice.ctaLabel}</span>
              </NextLink>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
