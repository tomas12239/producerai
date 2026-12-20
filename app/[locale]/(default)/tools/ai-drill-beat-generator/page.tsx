import type { Metadata } from "next";
import NextLink from "next/link";
import {
  Activity,
  Check,
  Compass,
  Flame,
  Radio,
  ShieldAlert,
  Sparkles,
  Zap,
} from "lucide-react";

import copy from "@/data/inner-pages/ai-drill-beat-generator.json";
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

export default function AiDrillBeatGeneratorPage() {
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
    name: "Producer AI – AI Drill Beat Generator",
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

  const [featuredRecipe, ...otherRecipes] = copy.recipesSection.items;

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
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(244,63,94,0.12),transparent_30%),radial-gradient(circle_at_16%_46%,rgba(101,88,69,0.16),transparent_24%),linear-gradient(180deg,#0f0e0d_0%,#11100e_48%,#151310_100%)]" />
        <div className="relative z-10 mx-auto w-full max-w-[1660px] px-4 sm:px-6 lg:px-8">
          <div className="mb-3">
            <Crumb
              items={[
                { title: "Home", url: "/" },
                { title: "AI Music Tools", url: "/tools" },
                { title: "AI Drill Beat Generator", url: copy.route, is_active: true },
              ]}
            />
          </div>

          <div className="mx-auto mb-4 min-w-0 max-w-[1480px] text-center md:mb-5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/35 bg-rose-500/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-rose-300">
              <Zap className="h-3.5 w-3.5" />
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
                  <Sparkles className="h-3.5 w-3.5 text-[#7fff19]" />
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

      {/* 1. Interactive Featured Spotlight Recipe + 5-Card Grid + Diagrams FIRST */}
      <section className="border-t border-white/10 bg-[#121114] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <header className="max-w-3xl">
            <h2 className="text-2xl font-black text-[#f4efe7] sm:text-3xl">
              {copy.recipesSection.heading}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-stone-300 sm:text-base">
              {copy.recipesSection.intro}
            </p>
          </header>

          {featuredRecipe && (
            <article className="mt-8 grid gap-6 rounded-2xl border border-rose-400/30 bg-gradient-to-br from-[#1b151a] to-[#141316] p-6 lg:grid-cols-[1.35fr,0.65fr] lg:items-center">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 px-3 py-1 text-xs font-bold text-rose-300">
                  <Flame className="h-3.5 w-3.5" />
                  <span>{featuredRecipe.badge}</span>
                </span>
                <h3 className="mt-3 text-xl font-black text-[#f4efe7]">{featuredRecipe.title}</h3>
                <p className="mt-3 rounded-xl border border-white/10 bg-black/40 p-4 font-mono text-xs leading-relaxed text-stone-200 sm:text-sm">
                  {featuredRecipe.prompt}
                </p>
                <p className="mt-3 text-xs text-stone-400">
                  <strong className="text-stone-200">Best for:</strong> {featuredRecipe.bestFor}
                </p>
              </div>
              <PromptUseButton
                prompt={featuredRecipe.prompt}
                style={featuredRecipe.style}
                instrumental={featuredRecipe.instrumental}
                label="Load UK Drill Prompt into Studio"
              />
            </article>
          )}

          <ul className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {otherRecipes.map((recipe) => (
              <li
                key={recipe.title}
                className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#161519] p-5"
              >
                <article>
                  <span className="inline-block rounded-md bg-white/10 px-2.5 py-1 text-xs font-semibold text-rose-300">
                    {recipe.badge}
                  </span>
                  <h3 className="mt-3 text-base font-bold text-[#f4efe7]">{recipe.title}</h3>
                  <p className="mt-2.5 rounded-lg bg-black/35 p-3 font-mono text-xs leading-relaxed text-stone-300">
                    {recipe.prompt}
                  </p>
                  <p className="mt-3 text-xs text-stone-400">
                    <strong className="text-stone-200">Best for:</strong> {recipe.bestFor}
                  </p>
                </article>
                <PromptUseButton
                  prompt={recipe.prompt}
                  style={recipe.style}
                  instrumental={recipe.instrumental}
                  label="Load Drill Prompt"
                />
              </li>
            ))}
          </ul>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {copy.visuals.map((vis) => (
              <figure
                key={vis.src}
                className="overflow-hidden rounded-xl border border-white/10 bg-[#17151a]"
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

      {/* 2. Semantic Table + Mobile Cards for Regional Drill Dialects */}
      <section className="border-t border-white/10 bg-[#0f0e0d] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-300">
            <Compass className="h-4 w-4" />
            <span>Regional Drill Reference</span>
          </p>
          <h2 className="mt-2 text-2xl font-black text-[#f4efe7] sm:text-3xl">
            {copy.regionalSection.heading}
          </h2>
          <p className="mt-3 max-w-3xl text-sm text-stone-300 sm:text-base">
            {copy.regionalSection.intro}
          </p>

          <div className="mt-8 hidden overflow-hidden rounded-2xl border border-white/10 bg-[#161519] md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-white/10 bg-white/[0.03] text-xs uppercase tracking-wider text-stone-400">
                <tr>
                  <th className="px-5 py-4">Dialect</th>
                  <th className="px-5 py-4">Tempo</th>
                  <th className="px-5 py-4">Rhythmic Signature</th>
                  <th className="px-5 py-4">Prompt Cue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {copy.regionalSection.cards.map((card) => (
                  <tr key={card.region} className="align-top">
                    <td className="px-5 py-4 font-bold text-[#f4efe7]">
                      <h3>{card.region}</h3>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 font-mono text-xs font-bold text-[#bef264]">
                      {card.bpm}
                    </td>
                    <td className="px-5 py-4 text-stone-300">{card.signature}</td>
                    <td className="px-5 py-4 font-mono text-xs text-rose-200">{card.cue}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <dl className="mt-6 space-y-4 md:hidden">
            {copy.regionalSection.cards.map((card) => (
              <div key={card.region} className="rounded-xl border border-white/10 bg-[#161519] p-4">
                <dt className="flex items-center justify-between gap-2 font-bold text-[#f4efe7]">
                  <span>{card.region}</span>
                  <span className="font-mono text-xs text-[#bef264]">{card.bpm}</span>
                </dt>
                <dd className="mt-2 text-sm text-stone-300">{card.signature}</dd>
                <dd className="mt-2 font-mono text-xs text-rose-200">{card.cue}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* 3. Left-Rail Workflow Steps */}
      <section className="border-t border-white/10 bg-[#141317] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-2xl font-black text-[#f4efe7] sm:text-3xl">
            {copy.stepsSection.heading}
          </h2>
          <p className="mt-3 max-w-3xl text-sm text-stone-300 sm:text-base">
            {copy.stepsSection.intro}
          </p>
          <ol className="mt-8 space-y-4">
            {copy.stepsSection.steps.map((step) => (
              <li
                key={step.num}
                className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#19171d] p-6 sm:flex-row sm:items-start"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-rose-400/35 bg-rose-500/10 font-mono text-base font-black text-rose-300">
                  {step.num}
                </span>
                <span>
                  <h3 className="text-lg font-bold text-[#f4efe7]">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-stone-300">{step.detail}</p>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 4. Asymmetric Editorial + Telemetry Meter Aside */}
      <section className="border-t border-white/10 bg-[#0f0e0d] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1.25fr,0.95fr] lg:items-center">
          <article>
            <h2 className="text-2xl font-black text-[#f4efe7] sm:text-3xl">
              {copy.splitIntro.heading}
            </h2>
            <p className="mt-4 border-l-2 border-rose-400 pl-4 text-base font-semibold leading-relaxed text-rose-200 sm:text-lg">
              {copy.splitIntro.lead}
            </p>
            <div className="mt-5 space-y-4 text-sm leading-relaxed text-stone-300 sm:text-base">
              {copy.splitIntro.paragraphs.map((para) => (
                <p key={para}>{para}</p>
              ))}
            </div>
          </article>

          <aside className="rounded-2xl border border-rose-500/25 bg-[#18161c] p-6">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-rose-300">
              <Activity className="h-4 w-4" />
              <span>{copy.splitIntro.telemetryTitle}</span>
            </p>
            <dl className="mt-5 space-y-5">
              {copy.splitIntro.telemetry.map((item) => (
                <div key={item.label}>
                  <dt className="flex items-center justify-between gap-3 text-sm text-stone-400">
                    <span>{item.label}</span>
                    <span className="font-mono font-bold text-[#f4efe7]">{item.value}</span>
                  </dt>
                  <dd className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/10">
                    <span
                      className="block h-full rounded-full bg-gradient-to-r from-rose-500 to-[#7fff19]"
                      style={{ width: `${item.fill}%` }}
                    />
                  </dd>
                </div>
              ))}
            </dl>
          </aside>
        </div>
      </section>

      {/* 5. Horizontal Quote Strips + Creator Briefs */}
      <section className="border-t border-white/10 bg-[#141317] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-2xl font-black text-[#f4efe7] sm:text-3xl">
            {copy.reviewsSection.heading}
          </h2>
          <p className="mt-3 max-w-3xl text-sm text-stone-300 sm:text-base">
            {copy.reviewsSection.intro}
          </p>
          <div className="mt-8 space-y-4">
            {copy.reviewsSection.items.map((rev) => (
              <blockquote
                key={rev.name}
                className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#19171e] p-6 md:flex-row md:items-center"
              >
                <footer className="shrink-0 border-b border-white/10 pb-3 md:w-52 md:border-b-0 md:border-r md:pb-0 md:pr-5">
                  <span className="inline-block rounded-md bg-rose-500/15 px-2.5 py-1 text-xs font-semibold text-rose-300">
                    {rev.tag}
                  </span>
                  <p className="mt-3 text-sm font-bold text-[#f4efe7]">{rev.name}</p>
                  <p className="text-xs text-stone-400">{rev.role}</p>
                </footer>
                <p className="text-sm leading-relaxed text-stone-200 sm:text-base">
                  &ldquo;{rev.quote}&rdquo;
                </p>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Numbered Spec-Tile Capabilities */}
      <section className="border-t border-white/10 bg-[#0f0e0d] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-2xl font-black text-[#f4efe7] sm:text-3xl">
            {copy.checklistSection.heading}
          </h2>
          <p className="mt-3 max-w-3xl text-sm text-stone-300 sm:text-base">
            {copy.checklistSection.intro}
          </p>
          <ol className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {copy.checklistSection.items.map((item, idx) => (
              <li
                key={item.title}
                className="rounded-xl border border-white/10 bg-[#161519] p-5"
              >
                <span className="font-mono text-xs font-black text-rose-300">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-2 text-base font-bold text-[#f4efe7]">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-300">{item.detail}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 7. Browser Studio vs DAW Boundaries + Weekly Personas */}
      <section className="border-t border-white/10 bg-[#141317] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-2xl font-black text-[#f4efe7] sm:text-3xl">
            {copy.fitSection.heading}
          </h2>
          <p className="mt-3 max-w-3xl text-sm text-stone-300 sm:text-base">
            {copy.fitSection.intro}
          </p>
          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <article className="rounded-2xl border border-[#7fff19]/30 bg-[#151812] p-6">
              <h3 className="flex items-center gap-2 text-lg font-bold text-[#7fff19]">
                <Check className="h-5 w-5" />
                <span>{copy.fitSection.goodFitTitle}</span>
              </h3>
              <ul className="mt-4 space-y-3 text-sm leading-relaxed text-stone-200">
                {copy.fitSection.goodFit.map((pt) => (
                  <li key={pt} className="flex gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#7fff19]" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </article>

            <article className="rounded-2xl border border-rose-400/25 bg-[#191418] p-6">
              <h3 className="flex items-center gap-2 text-lg font-bold text-rose-300">
                <ShieldAlert className="h-5 w-5" />
                <span>{copy.fitSection.boundaryTitle}</span>
              </h3>
              <ul className="mt-4 space-y-3 text-sm leading-relaxed text-stone-300">
                {copy.fitSection.boundaries.map((pt) => (
                  <li key={pt} className="flex gap-2.5">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </article>
          </div>
        </div>
      </section>

      {/* 8. Creator Case Briefs */}
      <section className="border-t border-white/10 bg-[#0f0e0d] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#7fff19]">
            <Radio className="h-4 w-4" />
            <span>Weekly Studio Routines</span>
          </p>
          <h2 className="mt-2 text-2xl font-black text-[#f4efe7] sm:text-3xl">
            {copy.personasSection.heading}
          </h2>
          <p className="mt-3 max-w-3xl text-sm text-stone-300 sm:text-base">
            {copy.personasSection.intro}
          </p>
          <dl className="mt-8 grid gap-6 md:grid-cols-3">
            {copy.personasSection.items.map((per) => (
              <div
                key={per.role}
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#161519] p-6"
              >
                <dt>
                  <h3 className="text-lg font-bold text-[#f4efe7]">{per.role}</h3>
                </dt>
                <dd className="mt-3 space-y-3 text-sm">
                  <p className="text-stone-200">
                    <strong className="text-stone-400">Goal: </strong>
                    {per.scenario}
                  </p>
                  <p className="text-stone-300">
                    <strong className="text-rose-300">Bottleneck: </strong>
                    {per.friction}
                  </p>
                  <p className="border-t border-white/10 pt-3 text-stone-200">
                    <strong className="text-[#7fff19]">Result: </strong>
                    {per.outcome}
                  </p>
                </dd>
              </div>
            ))}
          </dl>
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

          <figure className="mt-10 overflow-hidden rounded-2xl border border-white/10 bg-[#17151a]">
            <img
              src={copy.ogImage}
              alt={`${copy.h1} studio overview card`}
              width={1200}
              height={630}
              loading="lazy"
              className="h-auto w-full object-cover"
            />
          </figure>

          <nav aria-label="Related beat studios" className="mt-12 grid gap-5 md:grid-cols-3">
            {copy.relatedTools.map((rel) => (
              <article
                key={rel.href}
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#161519] p-5"
              >
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-rose-300">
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
              </article>
            ))}
          </nav>

          <aside className="mt-10 flex flex-col gap-4 rounded-2xl border border-dashed border-white/20 bg-[#151417] p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-bold text-[#f4efe7]">{copy.notice.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-stone-400">{copy.notice.body}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href="#studio-generator"
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#7fff19] px-5 py-2.5 text-sm font-black text-stone-950 hover:bg-[#93ff3b]"
              >
                <span>Generate Drill Beat ↑</span>
              </a>
              <NextLink
                href={copy.notice.ctaHref}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-stone-200 hover:border-rose-400/60"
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
