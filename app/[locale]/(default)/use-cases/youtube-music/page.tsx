import type { Metadata } from "next";
import NextLink from "next/link";
import { Check, ShieldAlert, Youtube } from "lucide-react";

import copy from "@/data/inner-pages/youtube-music.json";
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

export default function YouTubeMusicUseCasePage() {
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${BASE_URL}/` },
      { "@type": "ListItem", position: 2, name: "AI Music for YouTube", item: PAGE_URL },
    ],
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
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
      />

      {/* 0. Hero + 1:1 Full-Width Homepage Studio */}
      <section
        id="studio-generator"
        className="relative overflow-hidden bg-[#0f0e0d] px-0 pb-10 pt-6 sm:pt-8 lg:pt-10"
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(251,146,60,0.12),transparent_30%),linear-gradient(180deg,#0f0e0d_0%,#12100e_52%,#161310_100%)]" />
        <div className="relative z-10 mx-auto w-full max-w-[1660px] px-4 sm:px-6 lg:px-8">
          <div className="mb-4">
            <Crumb
              items={[
                { title: "Home", url: "/" },
                { title: "AI Music for YouTube", url: copy.route, is_active: true },
              ]}
            />
          </div>

          <div className="mx-auto mb-6 min-w-0 max-w-[1480px] text-center md:mb-8">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-400/30 bg-orange-500/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-orange-300">
              <Youtube className="h-3.5 w-3.5" />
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
                  className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-semibold text-stone-200"
                >
                  {badge}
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

      {/* 1. Playable MP3 Samples + 3 Bespoke Visual Cards (Layout Variant B: Samples First) */}
      <section className="border-t border-white/10 bg-[#141210] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-2xl font-black text-[#f4efe7] sm:text-3xl">
            {copy.samplesSection.heading}
          </h2>
          <p className="mt-2 max-w-3xl text-sm text-stone-300 sm:text-base">
            {copy.samplesSection.intro}
          </p>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {copy.samplesSection.tracks.map((track) => (
              <div
                key={track.src}
                className="rounded-xl border border-white/10 bg-[#1a1714] p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-stone-100">{track.title}</h3>
                  <span className="rounded-md bg-orange-500/15 px-2.5 py-0.5 text-xs font-semibold text-orange-300">
                    {track.genre}
                  </span>
                </div>
                <p className="mt-1 text-xs text-stone-400">{track.useCase}</p>
                <audio controls preload="none" src={track.src} className="mt-3 w-full" />
              </div>
            ))}
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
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

      {/* 2. Reversed Split Intro (Metrics Left, Narrative Right) */}
      <section className="border-t border-white/10 bg-[#0f0e0d] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[0.85fr,1.35fr] lg:items-start">
          <aside className="rounded-2xl border border-orange-400/25 bg-[#191512] p-6">
            <p className="text-xs font-bold uppercase tracking-widest text-orange-300">
              {copy.splitIntro.statsTitle}
            </p>
            <dl className="mt-4 divide-y divide-white/10">
              {copy.splitIntro.stats.map((st) => (
                <div key={st.label} className="flex items-center justify-between gap-4 py-3.5">
                  <dt className="text-sm text-stone-400">{st.label}</dt>
                  <dd className="text-right text-sm font-bold text-[#f4efe7]">{st.value}</dd>
                </div>
              ))}
            </dl>
          </aside>

          <div>
            <h2 className="text-2xl font-black text-[#f4efe7] sm:text-3xl">
              {copy.splitIntro.heading}
            </h2>
            <p className="mt-4 text-lg font-semibold text-orange-200">{copy.splitIntro.lead}</p>
            <div className="mt-4 space-y-4 text-sm leading-relaxed text-stone-300 sm:text-base">
              {copy.splitIntro.paragraphs.map((para) => (
                <p key={para}>{para}</p>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Six YouTube Prompt Blueprints (Interactive Prefill) */}
      <section className="border-t border-white/10 bg-[#13120f] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-2xl font-black text-[#f4efe7] sm:text-3xl">
            {copy.blueprintsSection.heading}
          </h2>
          <p className="mt-3 max-w-3xl text-sm text-stone-300 sm:text-base">
            {copy.blueprintsSection.intro}
          </p>
          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {copy.blueprintsSection.items.map((bp) => (
              <div
                key={bp.format}
                className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#191613] p-5"
              >
                <div>
                  <span className="text-xs font-bold uppercase tracking-wide text-amber-300">
                    {bp.bpm}
                  </span>
                  <h3 className="mt-2 text-lg font-bold text-stone-100">{bp.format}</h3>
                  <p className="mt-2 rounded-lg bg-black/35 p-3 font-mono text-xs leading-relaxed text-stone-300">
                    {bp.prompt}
                  </p>
                </div>
                <PromptUseButton
                  prompt={bp.prompt}
                  instrumental={bp.instrumental}
                  style={bp.style}
                  label="Load Blueprint into Studio"
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Three Fast Steps */}
      <section className="border-t border-white/10 bg-[#0f0e0d] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-2xl font-black text-[#f4efe7] sm:text-3xl">
            {copy.stepsSection.heading}
          </h2>
          <p className="mt-3 max-w-3xl text-sm text-stone-300 sm:text-base">
            {copy.stepsSection.intro}
          </p>
          <ol className="mt-8 grid gap-6 md:grid-cols-3">
            {copy.stepsSection.steps.map((step) => (
              <li
                key={step.num}
                className="rounded-2xl border border-white/10 bg-[#171411] p-6"
              >
                <div className="font-mono text-2xl font-black text-orange-400">{step.num}</div>
                <h3 className="mt-3 text-lg font-bold text-[#f4efe7]">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-300">{step.detail}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 5. 2x3 Borderless Scoring Checklist */}
      <section className="border-t border-white/10 bg-[#141310] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-2xl font-black text-[#f4efe7] sm:text-3xl">
            {copy.checklistSection.heading}
          </h2>
          <p className="mt-3 max-w-3xl text-sm text-stone-300 sm:text-base">
            {copy.checklistSection.intro}
          </p>
          <div className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
            {copy.checklistSection.items.map((item) => (
              <div key={item.title} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
                  <Check className="h-3.5 w-3.5" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-stone-100">{item.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-stone-300">{item.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Rights vs Monetization Limits */}
      <section className="border-t border-white/10 bg-[#0f0e0d] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-2xl font-black text-[#f4efe7] sm:text-3xl">
            {copy.scopeSection.heading}
          </h2>
          <p className="mt-3 max-w-3xl text-sm text-stone-300 sm:text-base">
            {copy.scopeSection.intro}
          </p>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-emerald-400/30 bg-[#131915] p-6">
              <h3 className="text-lg font-bold text-emerald-300">
                {copy.scopeSection.inScopeTitle}
              </h3>
              <ul className="mt-4 space-y-3 text-sm leading-relaxed text-stone-200">
                {copy.scopeSection.inScope.map((line) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-amber-400/30 bg-[#1b1612] p-6">
              <h3 className="text-lg font-bold text-amber-300">
                {copy.scopeSection.outScopeTitle}
              </h3>
              <ul className="mt-4 space-y-3 text-sm leading-relaxed text-stone-300">
                {copy.scopeSection.outScope.map((line) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Channel Personas + Creator Feedback */}
      <section className="border-t border-white/10 bg-[#141210] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-2xl font-black text-[#f4efe7] sm:text-3xl">
            {copy.personasSection.heading}
          </h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {copy.personasSection.items.map((p) => (
              <article
                key={p.role}
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#1a1714] p-6"
              >
                <div>
                  <span className="inline-block rounded-full bg-orange-500/15 px-3 py-1 text-xs font-bold text-orange-300">
                    {p.badge}
                  </span>
                  <h3 className="mt-3 text-lg font-bold text-[#f4efe7]">{p.role}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-stone-300">
                    <strong className="text-stone-100">Challenge:</strong> {p.scenario}
                  </p>
                  <p className="mt-2.5 text-sm leading-relaxed text-stone-300">
                    <strong className="text-stone-100">Workflow:</strong> {p.outcome}
                  </p>
                </div>
                <p className="mt-4 rounded-lg border border-white/10 bg-black/30 px-3.5 py-2.5 text-xs font-semibold text-emerald-300">
                  Result: {p.takeaway}
                </p>
              </article>
            ))}
          </div>

          <h2 className="mt-14 text-2xl font-black text-[#f4efe7] sm:text-3xl">
            {copy.reviewsSection.heading}
          </h2>
          <p className="mt-2 max-w-3xl text-sm text-stone-300 sm:text-base">
            {copy.reviewsSection.intro}
          </p>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {copy.reviewsSection.items.map((rev) => (
              <blockquote
                key={rev.name}
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#171411] p-6"
              >
                <div>
                  <span className="inline-block rounded-md bg-white/10 px-2.5 py-1 text-xs font-semibold text-orange-300">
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

      {/* 9. FAQ + Visual Card + Related Tools + Notice */}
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
              alt={`${copy.h1} overview card`}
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
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#171411] p-5"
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
                <span>Generate Track Now ↑</span>
              </a>
              <NextLink
                href={copy.notice.ctaHref}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-stone-200 hover:border-orange-400/60"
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
