import type { Metadata } from "next";
import NextLink from "next/link";
import {
  Check,
  Disc3,
  Music,
  ShieldAlert,
  Sliders,
  Sparkles,
} from "lucide-react";

import copy from "@/data/inner-pages/ai-reggaeton-beat-generator.json";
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

export default function AiReggaetonBeatGeneratorPage() {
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
    name: "Producer AI – AI Reggaeton Beat Generator",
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
        className="relative overflow-hidden bg-[#0f0e0d] px-0 pb-8 pt-4 sm:pt-5 lg:pt-5"
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_0%,rgba(192,132,252,0.12),transparent_30%),radial-gradient(circle_at_78%_30%,rgba(251,146,60,0.11),transparent_26%),linear-gradient(180deg,#0f0e0d_0%,#120f16_48%,#151218_100%)]" />
        <div className="relative z-10 mx-auto w-full max-w-[1660px] px-4 sm:px-6 lg:px-8">
          <div className="mb-3">
            <Crumb
              items={[
                { title: "Home", url: "/" },
                { title: "AI Music Tools", url: "/tools" },
                { title: "AI Reggaeton Beat Generator", url: copy.route, is_active: true },
              ]}
            />
          </div>

          <div className="mx-auto mb-4 min-w-0 max-w-[1480px] text-center md:mb-5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-400/35 bg-purple-500/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-purple-200">
              <Disc3 className="h-3.5 w-3.5" />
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
                  <Sparkles className="h-3.5 w-3.5 text-orange-400" />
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

      {/* 1. Centered 3-Column Pill Timeline FIRST */}
      <section className="border-t border-white/10 bg-[#14101a] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <header className="mx-auto max-w-3xl text-center">
            <h2 className="text-2xl font-black text-[#f4efe7] sm:text-3xl">
              {copy.stepsSection.heading}
            </h2>
            <p className="mt-3 text-sm text-stone-300 sm:text-base">{copy.stepsSection.intro}</p>
          </header>
          <ol className="mt-10 grid gap-6 md:grid-cols-3">
            {copy.stepsSection.steps.map((step) => (
              <li
                key={step.num}
                className="rounded-2xl border border-orange-400/20 bg-[#1b1523] p-6"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 to-orange-400 font-mono text-sm font-black text-stone-950">
                  {step.num}
                </span>
                <h3 className="mt-4 text-lg font-bold text-[#f4efe7]">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-300">{step.detail}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 2. 2x2 Latin Sub-Genre Selector Grid */}
      <section className="border-t border-white/10 bg-[#0f0e0d] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-purple-300">
            <Music className="h-4 w-4" />
            <span>Latin Sub-Genre Reference</span>
          </p>
          <h2 className="mt-2 text-2xl font-black text-[#f4efe7] sm:text-3xl">
            {copy.stylesSection.heading}
          </h2>
          <p className="mt-3 max-w-3xl text-sm text-stone-300 sm:text-base">
            {copy.stylesSection.intro}
          </p>
          <dl className="mt-8 grid gap-5 md:grid-cols-2">
            {copy.stylesSection.styles.map((st) => (
              <div
                key={st.name}
                className="rounded-2xl border border-white/10 bg-[#17121e] p-6"
              >
                <dt className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg font-black text-[#f4efe7]">{st.name}</h3>
                  <span className="rounded-full bg-purple-500/15 px-3 py-1 font-mono text-xs font-bold text-purple-200">
                    {st.bpm}
                  </span>
                </dt>
                <dd className="mt-3 text-sm text-stone-300">
                  <strong className="text-orange-300">Drums:</strong> {st.drums}
                </dd>
                <dd className="mt-2 text-sm text-stone-300">
                  <strong className="text-purple-300">Melody:</strong> {st.melody}
                </dd>
                <dd className="mt-3 rounded-lg bg-black/35 px-3.5 py-2.5 font-mono text-xs text-stone-200">
                  {st.cue}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* 3. Reversed Split: Left Spec Stack + Right Editorial Story */}
      <section className="border-t border-white/10 bg-[#130f18] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[0.82fr,1.38fr] lg:items-start">
          <aside className="rounded-2xl border border-purple-400/25 bg-[#191322] p-6">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-orange-300">
              <Sliders className="h-4 w-4" />
              <span>Dembow Studio Specs</span>
            </p>
            <dl className="mt-4 space-y-3">
              {copy.splitIntro.specStack.map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-white/10 bg-black/25 px-4 py-3"
                >
                  <dt className="text-xs font-semibold uppercase tracking-wider text-stone-400">
                    {item.label}
                  </dt>
                  <dd className="mt-1 text-base font-black text-[#f4efe7]">{item.value}</dd>
                </div>
              ))}
            </dl>
          </aside>

          <article>
            <h2 className="text-2xl font-black text-[#f4efe7] sm:text-3xl">
              {copy.splitIntro.heading}
            </h2>
            <p className="mt-4 text-lg font-semibold leading-relaxed text-purple-200">
              {copy.splitIntro.lead}
            </p>
            <div className="mt-5 space-y-4 text-sm leading-relaxed text-stone-300 sm:text-base">
              {copy.splitIntro.paragraphs.map((para) => (
                <p key={para}>{para}</p>
              ))}
            </div>
          </article>
        </div>
      </section>

      {/* 4. 3-Column Recipe Deck + Wide Visual Showcase Strip */}
      <section className="border-t border-white/10 bg-[#0f0e0d] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-2xl font-black text-[#f4efe7] sm:text-3xl">
            {copy.recipesSection.heading}
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-stone-300 sm:text-base">
            {copy.recipesSection.intro}
          </p>

          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {copy.recipesSection.items.map((recipe) => (
              <article
                key={recipe.title}
                className="flex flex-col justify-between rounded-2xl border border-purple-400/20 bg-[#17121e] p-5"
              >
                <header>
                  <span className="inline-block rounded-md bg-orange-500/15 px-2.5 py-1 font-mono text-xs font-bold text-orange-300">
                    {recipe.tag}
                  </span>
                  <h3 className="mt-3 text-lg font-bold text-[#f4efe7]">{recipe.title}</h3>
                  <p className="mt-2.5 rounded-lg bg-black/40 p-3 font-mono text-xs leading-relaxed text-stone-300">
                    {recipe.prompt}
                  </p>
                  <p className="mt-3 text-xs text-stone-400">
                    <strong className="text-stone-200">Ideal for:</strong> {recipe.bestFor}
                  </p>
                </header>
                <PromptUseButton
                  prompt={recipe.prompt}
                  style={recipe.style}
                  instrumental={recipe.instrumental}
                  label="Load Dembow Prompt into Studio"
                />
              </article>
            ))}
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {copy.visuals.map((vis) => (
              <figure
                key={vis.src}
                className="overflow-hidden rounded-2xl border border-white/10 bg-[#17121e]"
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

      {/* 5. Stacked Full-Width Scope Bands */}
      <section className="border-t border-white/10 bg-[#14101a] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-2xl font-black text-[#f4efe7] sm:text-3xl">
            {copy.fitSection.heading}
          </h2>
          <p className="mt-3 max-w-3xl text-sm text-stone-300 sm:text-base">
            {copy.fitSection.intro}
          </p>
          <div className="mt-8 space-y-5">
            <article className="rounded-2xl border border-[#7fff19]/30 bg-[#151812] p-6">
              <h3 className="flex items-center gap-2 text-lg font-bold text-[#7fff19]">
                <Check className="h-5 w-5" />
                <span>{copy.fitSection.goodFitTitle}</span>
              </h3>
              <ul className="mt-4 grid gap-4 text-sm leading-relaxed text-stone-200 md:grid-cols-2">
                {copy.fitSection.goodFit.map((pt) => (
                  <li key={pt} className="flex gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#7fff19]" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </article>

            <article className="rounded-2xl border border-orange-400/25 bg-[#1b1514] p-6">
              <h3 className="flex items-center gap-2 text-lg font-bold text-orange-300">
                <ShieldAlert className="h-5 w-5" />
                <span>{copy.fitSection.boundaryTitle}</span>
              </h3>
              <ul className="mt-4 grid gap-4 text-sm leading-relaxed text-stone-300 md:grid-cols-3">
                {copy.fitSection.boundaries.map((pt) => (
                  <li key={pt} className="flex gap-2.5">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-orange-400" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </article>
          </div>
        </div>
      </section>

      {/* 6. Featured Spotlight Quote + 2 Side-by-Side Secondary Quotes */}
      <section className="border-t border-white/10 bg-[#0f0e0d] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-2xl font-black text-[#f4efe7] sm:text-3xl">
            {copy.reviewsSection.heading}
          </h2>
          <p className="mt-3 max-w-3xl text-sm text-stone-300 sm:text-base">
            {copy.reviewsSection.intro}
          </p>

          <blockquote className="mt-8 rounded-2xl border border-purple-400/30 bg-gradient-to-r from-[#1d1428] to-[#1b151a] p-7">
            <span className="inline-block rounded-full bg-orange-500/15 px-3 py-1 text-xs font-bold text-orange-300">
              {copy.reviewsSection.featured.tag}
            </span>
            <p className="mt-4 text-base font-medium leading-relaxed text-[#f4efe7] sm:text-lg">
              &ldquo;{copy.reviewsSection.featured.quote}&rdquo;
            </p>
            <footer className="mt-5 flex flex-wrap items-center gap-3 text-sm">
              <strong className="text-purple-200">{copy.reviewsSection.featured.name}</strong>
              <span className="text-stone-400">{copy.reviewsSection.featured.role}</span>
            </footer>
          </blockquote>

          <div className="mt-5 grid gap-5 md:grid-cols-2">
            {copy.reviewsSection.secondary.map((rev) => (
              <blockquote
                key={rev.name}
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#17121e] p-6"
              >
                <p className="text-sm leading-relaxed text-stone-200">
                  <span className="mb-3 inline-block rounded-md bg-purple-500/15 px-2.5 py-1 text-xs font-semibold text-purple-200">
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

      {/* 7. 6-Item Bento Matrix */}
      <section className="border-t border-white/10 bg-[#14101a] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-2xl font-black text-[#f4efe7] sm:text-3xl">
            {copy.checklistSection.heading}
          </h2>
          <p className="mt-3 max-w-3xl text-sm text-stone-300 sm:text-base">
            {copy.checklistSection.intro}
          </p>
          <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {copy.checklistSection.items.map((item, idx) => (
              <li
                key={item.title}
                className={`rounded-xl border p-5 ${
                  idx % 3 === 0
                    ? "border-purple-400/35 bg-[#1d1527]"
                    : "border-white/10 bg-[#191421]"
                }`}
              >
                <h3 className="text-base font-bold text-orange-200">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-300">{item.detail}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 8. 3-Card Creator Archetypes with Footer Outcome Bar */}
      <section className="border-t border-white/10 bg-[#0f0e0d] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-2xl font-black text-[#f4efe7] sm:text-3xl">
            {copy.personasSection.heading}
          </h2>
          <p className="mt-3 max-w-3xl text-sm text-stone-300 sm:text-base">
            {copy.personasSection.intro}
          </p>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {copy.personasSection.items.map((per) => (
              <article
                key={per.role}
                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-purple-400/20 bg-[#191422]"
              >
                <div className="p-6">
                  <h3 className="text-lg font-bold text-[#f4efe7]">{per.role}</h3>
                  <p className="mt-3 text-xs font-bold uppercase tracking-wider text-orange-300">
                    Everyday Friction
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-stone-300">{per.pain}</p>
                </div>
                <footer className="border-t border-white/10 bg-purple-500/[0.08] px-6 py-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#7fff19]">
                    Studio Result
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-stone-100">{per.outcome}</p>
                </footer>
              </article>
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

          <figure className="mt-10 overflow-hidden rounded-2xl border border-purple-400/20 bg-[#17121e]">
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
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#17121e] p-5"
              >
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-orange-300">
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

          <div className="mt-10 flex flex-col gap-4 rounded-2xl border border-dashed border-purple-400/30 bg-[#16111c] p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-bold text-[#f4efe7]">{copy.notice.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-stone-400">{copy.notice.body}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href="#studio-generator"
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-gradient-to-r from-purple-400 to-orange-400 px-5 py-2.5 text-sm font-black text-stone-950 hover:brightness-110"
              >
                <span>Generate Reggaeton Beat ↑</span>
              </a>
              <NextLink
                href={copy.notice.ctaHref}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-stone-200 hover:border-purple-400/60"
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
