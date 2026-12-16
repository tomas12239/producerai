import type { ReactNode } from "react";
import Image from "next/image";
import {
  ArrowDown,
  ArrowRight,
  Download,
  FileAudio,
  Headphones,
  Lightbulb,
  Mic2,
  Shield,
  Sparkles,
  Wand2,
  Zap,
} from "lucide-react";
import type { AiCoverSeoCopy } from "./seo-copy";

const workflowImages = [
  "/imgs/tools-og/ai-cover-generator.png",
  "/imgs/case/2.webp",
  "/imgs/case/3.webp",
  "/imgs/case/4.webp",
];
const stepIcons = [FileAudio, Lightbulb, Download];
const featureIcons = [Wand2, Mic2, Download, Zap, Headphones, Shield];
const reasonIcons = [Headphones, Lightbulb, Zap, Shield];

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-stone-700 bg-stone-900 px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-amber-300">
      <Sparkles className="size-4" />
      {children}
    </span>
  );
}

const creatorReviews = [
  { quote: "I changed the vocal character of a full song and kept the melody and phrasing easy to recognize.", name: "Leah Morgan", role: "Vocal Producer" },
  { quote: "Hearing the complete song in another voice helped our team choose the tone, key, and overall mood.", name: "Marcus Lee", role: "Studio Musician" },
  { quote: "The generator gave an older song a fresh vocal interpretation without losing its core structure.", name: "Sofia Lane", role: "Singer-Songwriter" },
  { quote: "I created several vocal styles for a social clip and downloaded the version that felt most natural with the backing track.", name: "Dylan Ross", role: "Content Creator" },
  { quote: "My collaborators could listen to the complete cover and understand the vocal direction immediately.", name: "Tara James", role: "Creative Director" },
  { quote: "Starting with a clean source made it easy to compare the finished covers for tone, clarity, and expression.", name: "Ben Ortiz", role: "Audio Editor" },
];

function UserReviews() {
  const firstRow = creatorReviews.slice(0, Math.ceil(creatorReviews.length / 2));
  const secondRow = creatorReviews.slice(Math.ceil(creatorReviews.length / 2));
  const firstTrack = [...firstRow, ...firstRow, ...firstRow];
  const secondTrack = [...secondRow, ...secondRow, ...secondRow];

  const renderCard = (review: (typeof creatorReviews)[number], index: number, sourceLength: number, row: string) => {
    const isVisualCopy = index >= sourceLength;
    return <article key={`${row}-${review.name}-${index}`} aria-hidden={isVisualCopy || undefined} data-nosnippet={isVisualCopy ? "" : undefined} className="flex min-h-64 w-[320px] shrink-0 flex-col rounded-2xl border border-stone-700 bg-[#1b1814] p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-teal-400 hover:shadow-[0_18px_45px_rgba(20,184,166,0.16)] sm:w-[420px] lg:w-[480px] md:p-8"><div aria-label="5 out of 5 stars" className="text-xl tracking-[0.18em] text-teal-400">★★★★★</div><blockquote className="mt-6 flex-1 text-lg font-medium leading-relaxed text-stone-300">“{review.quote}”</blockquote><div className="mt-8 flex items-center gap-4"><span className="flex size-12 items-center justify-center rounded-full bg-[#071027] text-lg font-black text-teal-300">{review.name.charAt(0)}</span><div><p className="font-black text-stone-100">{review.name}</p><p className="text-sm text-stone-400">{review.role}</p></div></div></article>;
  };

  return <section className="relative overflow-hidden bg-[#11100e] py-14 md:py-20"><div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_10%,rgba(20,184,166,0.08),transparent_24%)]" /><div className="relative z-10 mx-auto w-full max-w-[1600px] px-4 sm:px-6 lg:px-8"><header className="mb-12 text-center md:mb-16"><Eyebrow>Reviews</Eyebrow><h2 className="mt-4 text-3xl font-black text-stone-100 sm:text-5xl lg:text-6xl">How Creators Use the AI Cover Generator</h2><p className="mx-auto mt-4 max-w-3xl text-base font-medium leading-relaxed text-stone-400 md:text-lg">Musicians and content teams create complete song covers with new vocal styles for original music, videos, and collaborations.</p></header><div className="relative -mx-4 mb-6 overflow-hidden"><div className="flex w-max gap-6 px-4 motion-reduce:animate-none animate-infinite-scroll-left hover:[animation-play-state:paused]">{firstTrack.map((review, index) => renderCard(review, index, firstRow.length, "first"))}</div></div><div className="relative -mx-4 overflow-hidden"><div className="flex w-max gap-6 px-4 motion-reduce:animate-none animate-infinite-scroll-right hover:[animation-play-state:paused]">{secondTrack.map((review, index) => renderCard(review, index, secondRow.length, "second"))}</div></div></div></section>;
}


function HowItWorks({ copy }: { copy: AiCoverSeoCopy }) {
  return (
    <section className="relative overflow-hidden bg-[#11100e] py-14 md:py-20">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(20,184,166,0.08),transparent_26%)]" />
      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <header className="mx-auto mb-12 max-w-4xl text-center md:mb-20">
          <Eyebrow>{copy.howEyebrow}</Eyebrow>
          <h2 className="mt-4 text-3xl font-black leading-tight text-stone-100 sm:text-5xl lg:text-6xl">{copy.howTitle}</h2>
          <p className="mx-auto mt-4 max-w-3xl text-base font-medium leading-relaxed text-stone-400 md:text-lg">{copy.howDescription}</p>
        </header>
        <div className="relative">
          <div className="absolute left-[calc(16.67%+2rem)] right-[calc(16.67%+2rem)] top-8 hidden h-px bg-gradient-to-r from-teal-300 via-stone-500 to-teal-300 lg:block" />
          <div className="grid gap-10 md:grid-cols-3 md:gap-6 lg:gap-8">
            {copy.steps.map((step, index) => {
              const Icon = stepIcons[index];
              return (
                <article key={step.title} id={`cover-step-${index + 1}`} className="relative min-w-0 text-center">
                  <div className="mb-6 flex flex-col items-center">
                    <div className="mb-3 flex size-16 items-center justify-center rounded-2xl border border-stone-600 bg-stone-800 text-amber-300"><Icon className="size-7" /></div>
                    <span className="text-sm font-black tracking-wider text-slate-400">0{index + 1}</span>
                  </div>
                  {index < 2 && <ArrowRight className="absolute -right-4 top-6 hidden size-5 text-slate-300 lg:block" aria-hidden="true" />}
                  <h3 className="text-xl font-black text-stone-100">{step.title}</h3>
                  <p className="mx-auto mt-3 max-w-sm font-medium leading-relaxed text-stone-400">{step.description}</p>
                </article>
              );
            })}
          </div>
          <div className="mt-12 flex justify-center md:mt-16">
            <a href="#cover-workspace" className="group inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-[#071027] px-8 font-black text-white transition hover:-translate-y-0.5 hover:bg-teal-700">
              <Wand2 className="size-5" />{copy.ctaButton}<ArrowRight className="size-4 transition group-hover:translate-x-1" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

function Features({ copy }: { copy: AiCoverSeoCopy }) {
  return (
    <section className="relative overflow-hidden bg-[#11100e] py-14 md:py-20">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_12%,rgba(120,113,108,0.18),transparent_30%),radial-gradient(circle_at_82%_18%,rgba(245,158,11,0.08),transparent_24%)]" />
      <div className="relative z-10 mx-auto max-w-[1500px] px-4 sm:px-6 lg:px-8">
        <header className="mx-auto mb-12 max-w-4xl text-center md:mb-20">
          <Eyebrow>{copy.featureEyebrow}</Eyebrow>
          <h2 className="mt-4 text-3xl font-black leading-tight text-stone-100 sm:text-5xl lg:text-6xl">{copy.featureTitle}</h2>
          <p className="mx-auto mt-4 max-w-3xl text-base font-medium leading-relaxed text-stone-400 md:text-lg">{copy.featureDescription}</p>
        </header>
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3 md:gap-6">
          {copy.features.map((feature, index) => {
            const Icon = featureIcons[index];
            return <article key={feature.title} className="rounded-2xl border border-stone-700 bg-[#1b1814] p-6 transition hover:-translate-y-1 hover:border-amber-400/70 md:p-8"><div className="mb-5 inline-flex size-12 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300"><Icon className="size-6" /></div><h3 className="text-xl font-black text-stone-100">{feature.title}</h3><p className="mt-3 font-medium leading-relaxed text-stone-400">{feature.description}</p></article>;
          })}
        </div>
      </div>
    </section>
  );
}

function WhyUseAiCover({ copy }: { copy: AiCoverSeoCopy }) {
  return (
    <section className="relative overflow-hidden bg-[#11100e] py-14 md:py-20">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_10%,rgba(20,184,166,0.08),transparent_24%)]" />
      <div className="relative z-10 mx-auto max-w-[1500px] px-4 sm:px-6 lg:px-8">
        <header className="mx-auto mb-12 max-w-4xl text-center md:mb-16">
          <Eyebrow>{copy.whyEyebrow}</Eyebrow>
          <h2 className="mt-4 text-3xl font-black leading-tight text-stone-100 sm:text-5xl lg:text-6xl">{copy.whyTitle}</h2>
          <p className="mx-auto mt-4 max-w-3xl text-base font-medium leading-relaxed text-stone-400 md:text-lg">{copy.whyDescription}</p>
        </header>
        <div className="grid gap-5 md:grid-cols-2 md:gap-6">
          {copy.reasons.map((reason, index) => {
            const Icon = reasonIcons[index];
            return (
              <article key={reason.title} className="rounded-2xl border border-stone-700 bg-[#1b1814] p-6 transition hover:-translate-y-1 hover:border-teal-500/60 md:p-8">
                <div className="mb-5 flex size-12 items-center justify-center rounded-xl bg-teal-500/10 text-teal-300"><Icon className="size-6" /></div>
                <h3 className="text-xl font-black text-stone-100">{reason.title}</h3>
                <p className="mt-3 font-medium leading-relaxed text-stone-400">{reason.description}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function CoverWorkflows({ copy }: { copy: AiCoverSeoCopy }) {
  return (
    <section className="relative overflow-hidden bg-[#11100e] py-14 md:py-20">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_10%,rgba(120,113,108,0.20),transparent_28%),radial-gradient(circle_at_85%_30%,rgba(245,158,11,0.08),transparent_22%)]" />
      <div className="relative z-10 mx-auto max-w-[1500px] px-4 sm:px-6 lg:px-8">
        <header className="mb-12 text-center md:mb-20">
          <Eyebrow>{copy.usesEyebrow}</Eyebrow>
          <h2 className="mx-auto mt-4 max-w-5xl text-3xl font-black text-stone-100 sm:text-5xl lg:text-6xl">{copy.usesTitle}</h2>
          <p className="mx-auto mt-4 max-w-3xl text-base font-medium leading-relaxed text-stone-400 md:text-lg">{copy.usesDescription}</p>
        </header>
        <div className="space-y-8 md:space-y-10">
          {copy.uses.map((item, index) => (
            <article key={item.title} className="grid items-center gap-8 rounded-[1.75rem] border border-stone-700/80 bg-[#1b1814] p-5 md:p-8 lg:grid-cols-2 lg:gap-12">
              <div className={`order-2 ${index % 2 === 0 ? "lg:order-1" : "lg:order-2"}`}>
                <h3 className="text-2xl font-black leading-tight text-stone-100 md:text-4xl">{item.title}</h3>
                <p className="mt-4 text-base font-medium leading-relaxed text-stone-400 md:text-lg">{item.description}</p>
                <a href="#cover-workspace" aria-label={`${copy.ctaButton}: ${item.title}`} className="mt-6 inline-flex size-12 items-center justify-center rounded-2xl bg-amber-400 text-stone-950 transition hover:bg-amber-300"><ArrowRight className="size-5" /></a>
              </div>
              <div className={`order-1 ${index % 2 === 0 ? "lg:order-2" : "lg:order-1"}`}>
                <div className="mx-auto max-w-2xl overflow-hidden rounded-2xl border border-stone-700 bg-stone-950">
                  <Image src={workflowImages[index]} alt={copy.imageAlts[index]} width={800} height={600} sizes="(max-width: 1024px) 100vw, 50vw" className="h-auto w-full object-contain transition duration-700 hover:scale-105" />
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function PromptTips({ copy }: { copy: AiCoverSeoCopy }) {
  return (
    <section className="relative overflow-hidden bg-[#11100e] py-14 md:py-20">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_15%,rgba(245,158,11,0.09),transparent_25%)]" />
      <div className="relative z-10 mx-auto max-w-[1500px] px-4 sm:px-6 lg:px-8">
        <header className="mx-auto mb-12 max-w-4xl text-center md:mb-16">
          <Eyebrow>{copy.tipsEyebrow}</Eyebrow>
          <h2 className="mt-4 text-3xl font-black leading-tight text-stone-100 sm:text-5xl lg:text-6xl">{copy.tipsTitle}</h2>
          <p className="mx-auto mt-4 max-w-3xl text-base font-medium leading-relaxed text-stone-400 md:text-lg">{copy.tipsDescription}</p>
        </header>
        <div className="grid gap-5 md:grid-cols-2 md:gap-6">
          {copy.tips.map((tip, index) => (
            <article key={tip.title} className="flex gap-5 rounded-2xl border border-stone-700 bg-[#1b1814] p-6 md:p-8">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 font-black text-amber-300">{index + 1}</span>
              <div>
                <h3 className="text-xl font-black text-stone-100">{tip.title}</h3>
                <p className="mt-3 font-medium leading-relaxed text-stone-400">{tip.description}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function FaqAndCta({ copy }: { copy: AiCoverSeoCopy }) {
  return (
    <section className="relative overflow-hidden bg-[#11100e] py-14 md:py-20">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(20,184,166,0.10),transparent_28%)]" />
      <div className="relative z-10 mx-auto max-w-[1500px] px-4 sm:px-6 lg:px-8">
        <header className="mb-12 text-center md:mb-16">
          <Eyebrow>{copy.faqEyebrow}</Eyebrow>
          <h2 className="mt-4 text-3xl font-black text-stone-100 sm:text-5xl lg:text-6xl">{copy.faqTitle}</h2>
          <p className="mx-auto mt-4 max-w-3xl text-base font-medium leading-relaxed text-stone-400 md:text-lg">{copy.faqDescription}</p>
        </header>
        <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
          {copy.faqs.map((faq, index) => <article key={faq.question} className={`rounded-2xl border bg-[#1b1814] p-5 sm:p-6 ${index === 1 || index === 5 ? "border-amber-400/60" : "border-stone-700"}`}><div className="flex items-start gap-4"><span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-stone-600 bg-stone-800 font-black text-amber-300">{index + 1}</span><div><h3 className="text-lg font-black text-stone-100">{faq.question}</h3><p className="mt-3 font-medium leading-relaxed text-stone-400">{faq.answer}</p></div></div></article>)}
        </div>
        <div className="relative mx-auto mt-20 max-w-5xl">
          <div className="absolute -inset-10 rounded-3xl bg-gradient-to-br from-teal-500/20 via-white/10 to-transparent blur-3xl" />
          <div className="relative overflow-hidden rounded-[1.75rem] border border-white/10 bg-[#050b20] p-8 text-center shadow-[0_24px_80px_rgba(15,23,42,0.28)] md:p-12">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_0%,rgba(45,212,191,0.20),transparent_30%)]" />
            <div className="relative"><h2 className="text-3xl font-black text-white sm:text-5xl">{copy.ctaTitle}</h2><p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-white/70 md:text-lg">{copy.ctaDescription}</p><a href="#cover-workspace" className="mt-8 inline-flex min-h-14 items-center gap-2 rounded-2xl bg-white px-8 font-black text-slate-950 transition hover:-translate-y-0.5 hover:bg-teal-200">{copy.ctaButton}<ArrowDown className="size-5" /></a></div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function AiCoverSeoContent({ copy, relatedTools }: { copy: AiCoverSeoCopy; relatedTools: ReactNode }) {
  return <div className="overflow-hidden bg-[#11100e] text-stone-100"><HowItWorks copy={copy} /><Features copy={copy} /><WhyUseAiCover copy={copy} /><CoverWorkflows copy={copy} /><PromptTips copy={copy} />{copy.heroTitle === "AI Cover Generator Online" && <UserReviews />}{relatedTools}<FaqAndCta copy={copy} /></div>;
}
