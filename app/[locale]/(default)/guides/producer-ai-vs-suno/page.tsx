import type { Metadata } from "next";
import NextLink from "next/link";
import { Check, Scale, Sparkles } from "lucide-react";

import copy from "@/data/inner-pages/producer-ai-vs-suno.json";
import Crumb from "@/components/blocks/crumb";
import PricingI18n from "@/components/blocks/pricing-i18n";
import { SunoMatchFinderWidget } from "@/components/inner-pages/suno-match-finder";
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

export default function ProducerAiVsSunoPage() {
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${BASE_URL}/` },
      { "@type": "ListItem", position: 2, name: "Producer AI vs Suno", item: PAGE_URL },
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

      {/* 0. Hero + Interactive Workflow Fit Finder */}
      <section className="relative overflow-hidden bg-[#0f0e0d] px-4 pb-12 pt-6 sm:px-6 sm:pt-8 lg:px-8 lg:pt-10">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(56,189,248,0.12),transparent_32%),linear-gradient(180deg,#0f0e0d_0%,#111317_55%,#141413_100%)]" />
        <div className="relative z-10 mx-auto max-w-6xl">
          <div className="mb-5">
            <Crumb
              items={[
                { title: "Home", url: "/" },
                { title: "Producer AI vs Suno", url: copy.route, is_active: true },
              ]}
            />
          </div>

          <header className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-sky-300">
              <Scale className="h-3.5 w-3.5" />
              <span>{copy.eyebrow}</span>
            </span>
            <h1 className="mt-3 text-balance text-3xl font-black text-[#f4efe7] sm:text-5xl">
              {copy.h1}
            </h1>
            <p className="mt-4 text-balance text-base leading-relaxed text-stone-300 sm:text-lg">
              {copy.heroLead}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {copy.trustBadges.map((b) => (
                <span
                  key={b}
                  className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-semibold text-stone-200"
                >
                  {b}
                </span>
              ))}
            </div>
          </header>

          <div className="mt-8">
            <SunoMatchFinderWidget />
          </div>
        </div>
      </section>

      {/* 1. Side-by-Side Comparison Matrix (Desktop Table + Mobile Cards) */}
      <section className="border-t border-white/10 bg-[#131315] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-2xl font-black text-[#f4efe7] sm:text-3xl">
            {copy.comparisonSection.heading}
          </h2>
          <p className="mt-3 max-w-3xl text-sm text-stone-300 sm:text-base">
            {copy.comparisonSection.intro}
          </p>

          <div className="mt-6 hidden overflow-x-auto rounded-2xl border border-white/10 bg-[#171618] md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 bg-white/5 text-xs uppercase tracking-wide text-stone-300">
                <tr>
                  <th className="w-[22%] px-4 py-3.5">Dimension</th>
                  <th className="w-[39%] px-4 py-3.5 text-[#bef264]">
                    Producer AI (producerai.art)
                  </th>
                  <th className="w-[39%] px-4 py-3.5 text-sky-300">Suno (suno.com)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-stone-200">
                {copy.comparisonSection.rows.map((row) => (
                  <tr key={row.dim}>
                    <td className="px-4 py-3.5 font-semibold text-stone-100">{row.dim}</td>
                    <td className="px-4 py-3.5">{row.producer}</td>
                    <td className="px-4 py-3.5 text-stone-300">{row.suno}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-6 space-y-4 md:hidden">
            {copy.comparisonSection.rows.map((row) => (
              <div
                key={row.dim}
                className="rounded-xl border border-white/10 bg-[#171618] p-4 text-sm"
              >
                <h3 className="font-bold text-[#f4efe7]">{row.dim}</h3>
                <div className="mt-2.5 space-y-2 text-xs leading-relaxed">
                  <p className="rounded-lg bg-[#7fff19]/10 p-2.5 text-stone-100">
                    <strong className="text-[#bef264]">Producer AI:</strong> {row.producer}
                  </p>
                  <p className="rounded-lg bg-sky-500/10 p-2.5 text-stone-200">
                    <strong className="text-sky-300">Suno:</strong> {row.suno}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Reversed Split Intro + 3 Bespoke Visual Cards */}
      <section className="border-t border-white/10 bg-[#0f0e0d] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-8 lg:grid-cols-[0.85fr,1.35fr] lg:items-start">
            <aside className="rounded-2xl border border-sky-400/25 bg-[#12161d] p-6">
              <p className="text-xs font-bold uppercase tracking-widest text-sky-300">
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
              <p className="mt-4 text-lg font-semibold text-sky-200">{copy.splitIntro.lead}</p>
              <div className="mt-4 space-y-4 text-sm leading-relaxed text-stone-300 sm:text-base">
                {copy.splitIntro.paragraphs.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
            </div>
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

      {/* 3. How to Evaluate in 3 Practical Tests */}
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
                className="rounded-2xl border border-white/10 bg-[#19181b] p-6"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-sky-400/15 font-mono text-sm font-black text-sky-300">
                  {step.num}
                </span>
                <h3 className="mt-4 text-lg font-bold text-[#f4efe7]">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-300">{step.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Six Workflow Differences */}
      <section className="border-t border-white/10 bg-[#0f0e0d] px-4 py-14 sm:px-6 lg:px-8">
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
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-500/20 text-sky-300">
                  <Sparkles className="h-3.5 w-3.5" />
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

      {/* 5. Honest Decision Split */}
      <section className="border-t border-white/10 bg-[#13120f] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-2xl font-black text-[#f4efe7] sm:text-3xl">
            {copy.decisionSection.heading}
          </h2>
          <p className="mt-3 max-w-3xl text-sm text-stone-300 sm:text-base">
            {copy.decisionSection.intro}
          </p>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-[#7fff19]/30 bg-[#151812] p-6">
              <h3 className="text-lg font-bold text-[#7fff19]">
                {copy.decisionSection.producerTitle}
              </h3>
              <ul className="mt-4 space-y-3 text-sm leading-relaxed text-stone-200">
                {copy.decisionSection.producerPoints.map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#7fff19]" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-sky-400/30 bg-[#13171d] p-6">
              <h3 className="text-lg font-bold text-sky-300">{copy.decisionSection.sunoTitle}</h3>
              <ul className="mt-4 space-y-3 text-sm leading-relaxed text-stone-200">
                {copy.decisionSection.sunoPoints.map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Personas + Perspectives + Routing Transparency */}
      <section className="border-t border-white/10 bg-[#0f0e0d] px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-2xl font-black text-[#f4efe7] sm:text-3xl">
            {copy.personasSection.heading}
          </h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {copy.personasSection.items.map((p) => (
              <article
                key={p.role}
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#171411] p-6"
              >
                <div>
                  <span className="inline-block rounded-full bg-sky-500/15 px-3 py-1 text-xs font-bold text-sky-300">
                    {p.badge}
                  </span>
                  <h3 className="mt-3 text-lg font-bold text-[#f4efe7]">{p.role}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-stone-300">
                    <strong className="text-stone-100">Workflow:</strong> {p.scenario}
                  </p>
                  <p className="mt-2.5 text-sm leading-relaxed text-stone-300">
                    <strong className="text-stone-100">Decision:</strong> {p.outcome}
                  </p>
                </div>
                <p className="mt-4 rounded-lg border border-white/10 bg-black/30 px-3.5 py-2.5 text-xs font-semibold text-sky-200">
                  Why it worked: {p.takeaway}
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
                  <span className="inline-block rounded-md bg-white/10 px-2.5 py-1 text-xs font-semibold text-sky-300">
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

          <div className="mt-14 rounded-2xl border border-sky-400/25 bg-[#12161d] p-6 sm:p-8">
            <h2 className="text-xl font-black text-[#f4efe7] sm:text-2xl">
              {copy.routingSection.heading}
            </h2>
            <div className="mt-3 space-y-3 text-sm leading-relaxed text-stone-300 sm:text-base">
              {copy.routingSection.paragraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. Shared Single-Source Pricing */}
      <div className="border-t border-white/10">
        <PricingI18n />
      </div>

      {/* 8. FAQ + Overview Card + Related Tools + Notice */}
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
              <NextLink
                href="/"
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#7fff19] px-5 py-2.5 text-sm font-black text-stone-950 hover:bg-[#93ff3b]"
              >
                <span>Try Producer AI Free →</span>
              </NextLink>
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
