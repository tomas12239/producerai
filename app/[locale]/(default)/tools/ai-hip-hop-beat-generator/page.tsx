import type { Metadata } from "next";
import NextLink from "next/link";
import { Disc3, Sparkles, Headphones, Layers } from "lucide-react";

import copy from "@/data/inner-pages/ai-hip-hop-beat-generator.json";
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

export default function AiHipHopBeatGeneratorPage() {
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
    name: "Producer AI – AI Hip Hop Beat Generator",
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
        className="relative overflow-hidden bg-[#0f0e0d] px-0 pb-10 pt-6 sm:pt-8 lg:pt-10"
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(56,189,248,0.11),transparent_28%),radial-gradient(circle_at_16%_46%,rgba(101,88,69,0.18),transparent_24%),linear-gradient(180deg,#0f0e0d_0%,#11100e_48%,#151310_100%)]" />
        <div className="relative z-10 mx-auto w-full max-w-[1660px] px-4 sm:px-6 lg:px-8">
          <div className="mb-4">
            <Crumb
              items={[
                { title: "Home", url: "/" },
                { title: "AI Music Tools", url: "/tools" },
                { title: "AI Hip Hop Beat Generator", url: copy.route, is_active: true },
              ]}
            />
          </div>

          <div className="mx-auto mb-6 min-w-0 max-w-[1480px] text-center md:mb-8">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/35 bg-sky-500/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-sky-300">
              <Disc3 className="h-3.5 w-3.5" />
              <span>{copy.eyebrow}</span>
            </span>
            <h1 className="mx-auto mt-3 max-w-[72rem] break-words px-1 text-balance text-[clamp(1.78rem,2.85vw,3rem)] font-black leading-[1.08] tracking-normal text-[#f4efe7] [overflow-wrap:anywhere]">
              {copy.h1}
            </h1>
            <p className="mx-auto mt-3 max-w-2xl break-words px-1 text-balance text-[clamp(0.98rem,1.05vw,1.12rem)] font-medium leading-relaxed text-[#aebb9e] [overflow-wrap:anywhere]">
              {copy.heroLead}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {copy.trustBadges.map((badge) => (
                <span
                  key={badge}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-semibold text-stone-200"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#7fff19]" />
                  <span>{badge}</span>
                </span>
              ))}
            </div>
          </div>

          <MusicGenerationProvider>
            <div className="grid w-full grid-cols-1 gap-5 xl:grid-cols-[1.08fr,0.92fr]">
              <div className="flex min-h-[600px] flex-col overflow-hidden rounded-[14px] border border-[#334128] bg-[#151411] p-5 shadow-[0_28px_90px_rgba(0,0,0,0.45)] sm:p-6 lg:min-h-[680px]">
                <GeneratorForm defaultPrompt={copy.defaultPrompt} />
              </div>
              <div className="flex min-h-[600px] overflow-hidden rounded-[14px] border border-[#334128] bg-[#171411] p-5 shadow-[0_28px_90px_rgba(0,0,0,0.45)] sm:p-6 lg:min-h-[680px]">
                <SampleWorks />
              </div>
            </div>
          </MusicGenerationProvider>
        </div>
      </section>

      {/* 1. Editorial Overview + Inline Spec Strip */}
      <section className="border-t border-white/10 bg-[#121316] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="max-w-4xl">
            <h2 className="text-2xl font-black text-[#f4efe7] sm:text-3xl">
              {copy.splitIntro.heading}
            </h2>
            <p className="mt-4 text-lg font-semibold text-sky-300">{copy.splitIntro.lead}</p>
          </div>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {copy.splitIntro.paragraphs.map((para) => (
              <p key={para} className="text-sm leading-relaxed text-stone-300 sm:text-base">
                {para}
              </p>
            ))}
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {copy.splitIntro.specStrip.map((spec) => (
              <div
                key={spec.label}
                className="rounded-xl border border-sky-400/20 bg-[#17191e] px-5 py-4"
              >
                <p className="text-xs font-bold uppercase tracking-wider text-stone-400">
                  {spec.label}
                </p>
                <p className="mt-1.5 text-base font-black text-[#f4efe7]">{spec.value}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Hip-Hop Prompt Recipes + Visual Groove Diagrams */}
      <section className="border-t border-white/10 bg-[#0f0e0d] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-2xl font-black text-[#f4efe7] sm:text-3xl">
            {copy.recipesSection.heading}
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-stone-300 sm:text-base">
            {copy.recipesSection.intro}
          </p>

          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {copy.recipesSection.items.map((recipe) => (
              <article
                key={recipe.title}
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#151619] p-6"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-block rounded-full bg-sky-500/15 px-3 py-1 text-xs font-bold text-sky-300">
                      {recipe.voice}
                    </span>
                    <span className="text-xs font-medium text-stone-400">{recipe.bestFor}</span>
                  </div>
                  <h3 className="mt-3 text-lg font-bold text-[#f4efe7]">{recipe.title}</h3>
                  <p className="mt-2.5 rounded-lg border border-white/5 bg-black/40 p-3.5 font-mono text-xs leading-relaxed text-stone-300">
                    {recipe.prompt}
                  </p>
                </div>
                <PromptUseButton
                  prompt={recipe.prompt}
                  style={recipe.style}
                  instrumental={recipe.instrumental}
                  label="Load Hip-Hop Prompt into Studio"
                />
              </article>
            ))}
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {copy.visuals.map((vis) => (
              <figure
                key={vis.src}
                className="overflow-hidden rounded-xl border border-white/10 bg-[#171411]"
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
      </section>

      {/* 3. Compact 3-Column Steps */}
      <section className="border-t border-white/10 bg-[#141310] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-2xl font-black text-[#f4efe7] sm:text-3xl">
            {copy.stepsSection.heading}
          </h2>
          <p className="mt-3 max-w-3xl text-sm text-stone-300 sm:text-base">
            {copy.stepsSection.intro}
          </p>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {copy.stepsSection.steps.map((step) => (
              <div
                key={step.num}
                className="rounded-2xl border border-white/10 bg-[#1a1815] p-6"
              >
                <span className="font-mono text-sm font-black text-sky-300">{step.num}</span>
                <h3 className="mt-2 text-lg font-bold text-[#f4efe7]">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-300">{step.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Sub-Genre Comparison Cards / Responsive Table */}
      <section className="border-t border-white/10 bg-[#0f0e0d] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-2xl font-black text-[#f4efe7] sm:text-3xl">
            {copy.comparisonSection.heading}
          </h2>
          <p className="mt-3 max-w-3xl text-sm text-stone-300 sm:text-base">
            {copy.comparisonSection.intro}
          </p>
          <div className="mt-8 space-y-4">
            {copy.comparisonSection.rows.map((row) => (
              <div
                key={row.style}
                className="grid gap-4 rounded-2xl border border-white/10 bg-[#15161a] p-5 md:grid-cols-[180px,130px,1fr,1fr]"
              >
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-sky-300">Sub-Genre</p>
                  <h3 className="mt-1 text-base font-black text-[#f4efe7]">{row.style}</h3>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-stone-400">Tempo</p>
                  <p className="mt-1 text-sm font-semibold text-amber-200">{row.bpm}</p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-stone-400">Drums &amp; Melody</p>
                  <p className="mt-1 text-sm text-stone-300">{row.drums}. {row.melody}.</p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#7fff19]">Prompt Cue</p>
                  <p className="mt-1 text-sm text-stone-200">{row.bestPromptCue}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Capabilities Bento Grid */}
      <section className="border-t border-white/10 bg-[#141310] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-300">
            <Layers className="h-4 w-4" />
            <span>Studio Capabilities</span>
          </div>
          <h2 className="mt-2 text-2xl font-black text-[#f4efe7] sm:text-3xl">
            {copy.checklistSection.heading}
          </h2>
          <p className="mt-3 max-w-3xl text-sm text-stone-300 sm:text-base">
            {copy.checklistSection.intro}
          </p>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {copy.checklistSection.items.map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-white/10 bg-[#191714] p-5"
              >
                <h3 className="text-base font-bold text-[#f4efe7]">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-300">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Creator Use Cases */}
      <section className="border-t border-white/10 bg-[#0f0e0d] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#7fff19]">
            <Headphones className="h-4 w-4" />
            <span>Daily Writing Workflows</span>
          </div>
          <h2 className="mt-2 text-2xl font-black text-[#f4efe7] sm:text-3xl">
            {copy.personasSection.heading}
          </h2>
          <p className="mt-3 max-w-3xl text-sm text-stone-300 sm:text-base">
            {copy.personasSection.intro}
          </p>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {copy.personasSection.items.map((per) => (
              <div
                key={per.role}
                className="rounded-2xl border border-sky-400/20 bg-[#15171c] p-6"
              >
                <h3 className="text-lg font-bold text-[#f4efe7]">{per.role}</h3>
                <p className="mt-3 text-xs font-bold uppercase tracking-wider text-amber-300">
                  Challenge
                </p>
                <p className="mt-1 text-sm leading-relaxed text-stone-300">{per.pain}</p>
                <p className="mt-4 text-xs font-bold uppercase tracking-wider text-[#7fff19]">
                  Studio Outcome
                </p>
                <p className="mt-1 text-sm leading-relaxed text-stone-200">{per.outcome}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Reviews */}
      <section className="border-t border-white/10 bg-[#141310] px-4 py-14 sm:px-6 lg:px-8">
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
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#1a1815] p-6"
              >
                <div>
                  <span className="inline-block rounded-md bg-sky-500/15 px-2.5 py-1 text-xs font-semibold text-sky-300">
                    {rev.tag}
                  </span>
                  <p className="mt-4 text-sm leading-relaxed text-stone-200">
                    &ldquo;{rev.quote}&rdquo;
                  </p>
                </div>
                <footer className="mt-5 border-t border-white/10 pt-3">
                  <p className="text-sm font-bold text-[#f4efe7]">{rev.name}</p>
                  <p className="text-xs text-stone-400">{rev.role}</p>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Shared Single-Source Pricing */}
      <div className="border-t border-white/10">
        <PricingI18n />
      </div>

      {/* 9. FAQ + OG Visual + Related Tools + Notice */}
      <section className="border-t border-white/10 bg-[#0f0e0d] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-2xl font-black text-[#f4efe7] sm:text-3xl">
            {copy.faqSection.heading}
          </h2>
          <div className="mt-6">
            <InnerFaqAccordion items={copy.faqSection.items} />
          </div>

          <figure className="mt-10 overflow-hidden rounded-2xl border border-white/10 bg-[#171411]">
            <img
              src={copy.ogImage}
              alt={`${copy.h1} studio overview card`}
              width={1200}
              height={630}
              loading="lazy"
              className="h-auto w-full object-cover"
            />
          </figure>

          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {copy.relatedTools.map((rel) => (
              <div
                key={rel.href}
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#151619] p-5"
              >
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-sky-300">
                    {rel.badge}
                  </span>
                  <h3 className="mt-2 text-lg font-bold text-[#f4efe7]">{rel.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-stone-300">{rel.description}</p>
                </div>
                <NextLink
                  href={rel.href}
                  className="mt-4 inline-flex min-h-[44px] items-center text-sm font-bold text-[#7fff19] hover:underline"
                >
                  <span>{rel.cta}</span>
                </NextLink>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-col gap-4 rounded-2xl border border-dashed border-white/20 bg-[#151411] p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-bold text-[#f4efe7]">{copy.notice.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-stone-400">{copy.notice.body}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href="#studio-generator"
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#7fff19] px-5 py-2.5 text-sm font-black text-stone-950 hover:bg-[#93ff3b]"
              >
                <span>Generate Hip-Hop Beat ↑</span>
              </a>
              <NextLink
                href={copy.notice.ctaHref}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-stone-200 hover:border-sky-400/60"
              >
                <span>{copy.notice.ctaLabel}</span>
              </NextLink>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
