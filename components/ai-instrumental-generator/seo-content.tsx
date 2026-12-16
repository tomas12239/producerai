import type { ReactNode } from "react";
import Image from "next/image";
import { ArrowDown, ArrowRight, AudioLines, Download, FileAudio, Headphones, Lightbulb, Shield, Sparkles, Wand2, Zap } from "lucide-react";
import type { InstrumentalSeoCopy, SeoReview } from "./seo-copy";

const workflowImages = ["/imgs/tools-og/ai-instrumental-generator.png", "/imgs/case/2.webp", "/imgs/case/3.webp", "/imgs/case/4.webp"];
const stepIcons = [FileAudio, Lightbulb, Download];
const featureIcons = [Wand2, AudioLines, Headphones, Shield, Zap, Download];

function Eyebrow({ children }: { children: ReactNode }) {
  return <span className="inline-flex items-center gap-2 rounded-full border border-stone-700 bg-stone-900 px-4 py-2 text-xs font-bold uppercase tracking-[.16em] text-amber-300"><Sparkles className="size-4" /><span>{children}</span></span>;
}

const creatorReviews = [
  { quote: "I generated several background-music options for a video and downloaded the complete track that matched the final cut.", name: "Noah Finch", role: "Video Producer" },
  { quote: "A short prompt gave my podcast segment a complete instrumental with the calm mood I wanted.", name: "Grace Kim", role: "Podcast Editor" },
  { quote: "Our game scene needed a cinematic atmosphere, and the generator delivered a full soundtrack in the right style.", name: "Liam Cross", role: "Game Designer" },
  { quote: "The duration and style controls helped me create original backing music for a client presentation.", name: "Maya Stone", role: "Brand Designer" },
  { quote: "I can generate calm, cinematic, or upbeat instrumentals and choose the complete track that fits my visuals.", name: "Theo Ward", role: "Creative Producer" },
  { quote: "I described the structure and mood, then downloaded a complete instrumental that followed both directions.", name: "Amara Lewis", role: "Composer" },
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

  return <section className="relative overflow-hidden bg-[#11100e] py-14 md:py-20"><div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_10%,rgba(20,184,166,0.08),transparent_24%)]" /><div className="relative z-10 mx-auto w-full max-w-[1600px] px-4 sm:px-6 lg:px-8"><header className="mb-12 text-center md:mb-16"><Eyebrow>Reviews</Eyebrow><h2 className="mt-4 text-3xl font-black text-stone-100 sm:text-5xl lg:text-6xl">How Creators Use the Instrumental Generator</h2><p className="mx-auto mt-4 max-w-3xl text-base font-medium leading-relaxed text-stone-400 md:text-lg">Creators generate complete instrumental music for videos, podcasts, games, presentations, and original songs.</p></header><div className="relative -mx-4 mb-6 overflow-hidden"><div className="flex w-max gap-6 px-4 motion-reduce:animate-none animate-infinite-scroll-left hover:[animation-play-state:paused]">{firstTrack.map((review, index) => renderCard(review, index, firstRow.length, "first"))}</div></div><div className="relative -mx-4 overflow-hidden"><div className="flex w-max gap-6 px-4 motion-reduce:animate-none animate-infinite-scroll-right hover:[animation-play-state:paused]">{secondTrack.map((review, index) => renderCard(review, index, secondRow.length, "second"))}</div></div></div></section>;
}


function ReviewCard({ item, accent }: { item: SeoReview; accent?: boolean }) {
  return <article className={`h-full rounded-2xl border bg-[#1b1814] p-6 transition duration-300 hover:-translate-y-1 hover:border-amber-400 hover:shadow-[0_0_35px_rgba(245,158,11,.16)] ${accent ? "border-amber-400/60" : "border-stone-700"}`}>
    <span className="mb-5 inline-flex size-10 items-center justify-center rounded-xl bg-teal-500/15 text-teal-400"><Sparkles className="size-5" /></span>
    <h3 className="text-lg font-black text-stone-100">{item.title}</h3><p className="mt-4 min-h-[4.5rem] leading-relaxed text-stone-300">{item.description}</p>
  </article>;
}

function Reviews({ copy }: { copy: InstrumentalSeoCopy }) {
  return <section className="relative overflow-hidden bg-[#11100e] py-14 md:py-20"><div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-8"><header className="mb-12 text-center"><Eyebrow>{copy.reviewsEyebrow}</Eyebrow><h2 className="mx-auto mt-4 max-w-5xl text-3xl font-black text-stone-100 sm:text-5xl lg:text-6xl">{copy.reviewsTitle}</h2><p className="mx-auto mt-4 max-w-3xl text-stone-400 md:text-lg">{copy.reviewsDescription}</p></header>
    <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">{copy.reviews.map((item,i)=><ReviewCard key={item.title} item={item} accent={i===1||i===4}/>)}</div></div></section>;
}

function How({ copy }: { copy: InstrumentalSeoCopy }) { return <section className="bg-[#11100e] py-14 md:py-20"><div className="mx-auto max-w-6xl px-4"><header className="mb-14 text-center"><Eyebrow>{copy.howEyebrow}</Eyebrow><h2 className="mt-4 text-3xl font-black text-stone-100 sm:text-5xl lg:text-6xl">{copy.howTitle}</h2><p className="mx-auto mt-4 max-w-3xl text-stone-400 md:text-lg">{copy.howDescription}</p></header><div className="grid gap-10 md:grid-cols-3">{copy.steps.map((step,index)=>{const Icon=stepIcons[index];return <article key={step.title} className="relative text-center"><div className="mx-auto mb-3 flex size-16 items-center justify-center rounded-2xl border border-stone-600 bg-stone-800 text-amber-300"><Icon className="size-7" /></div><span className="text-sm font-black text-slate-400">0{index+1}</span>{index<2&&<ArrowRight className="absolute -right-4 top-6 hidden text-slate-300 lg:block"/>}<h3 className="mt-5 text-xl font-black text-stone-100">{step.title}</h3><p className="mt-3 leading-relaxed text-stone-400">{step.description}</p></article>})}</div><div className="mt-14 text-center"><a href="#instrumental-workspace" className="inline-flex min-h-14 items-center gap-2 rounded-2xl bg-[#071027] px-8 font-black text-white transition hover:bg-teal-700"><span>{copy.ctaButton}</span><ArrowRight className="size-4"/></a></div></div></section>; }

function Features({ copy }: { copy: InstrumentalSeoCopy }) { return <section className="bg-[#11100e] py-14 md:py-20"><div className="mx-auto max-w-[1500px] px-4"><header className="mb-14 text-center"><Eyebrow>{copy.featureEyebrow}</Eyebrow><h2 className="mt-4 text-3xl font-black text-stone-100 sm:text-5xl lg:text-6xl">{copy.featureTitle}</h2><p className="mx-auto mt-4 max-w-3xl text-stone-400 md:text-lg">{copy.featureDescription}</p></header><div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{copy.features.map((feature,index)=>{const Icon=featureIcons[index];return <article key={feature.title} className="rounded-2xl border border-stone-700 bg-[#1b1814] p-6 transition hover:-translate-y-1 hover:border-amber-400/70 md:p-8"><span className="mb-5 inline-flex size-12 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300"><Icon className="size-6"/></span><h3 className="text-xl font-black text-stone-100">{feature.title}</h3><p className="mt-3 leading-relaxed text-stone-400">{feature.description}</p></article>})}</div></div></section>; }

function Uses({ copy }: { copy: InstrumentalSeoCopy }) { return <section className="bg-[#11100e] py-14 md:py-20"><div className="mx-auto max-w-[1500px] px-4"><header className="mb-14 text-center"><Eyebrow>{copy.usesEyebrow}</Eyebrow><h2 className="mt-4 text-3xl font-black text-stone-100 sm:text-5xl lg:text-6xl">{copy.usesTitle}</h2><p className="mx-auto mt-4 max-w-3xl text-stone-400 md:text-lg">{copy.usesDescription}</p></header><div className="space-y-8">{copy.uses.map((item,index)=><article key={item.title} className="grid items-center gap-8 rounded-[1.75rem] border border-stone-700 bg-[#1b1814] p-5 lg:grid-cols-2 lg:p-8"><div className={`order-2 ${index%2===0?"lg:order-1":"lg:order-2"}`}><Eyebrow>{copy.usesEyebrow}</Eyebrow><h3 className="mt-5 text-2xl font-black text-stone-100 md:text-4xl">{item.title}</h3><p className="mt-4 text-lg leading-relaxed text-stone-400">{item.description}</p><a href="#instrumental-workspace" aria-label={`${copy.ctaButton}: ${item.title}`} className="mt-6 inline-flex size-12 items-center justify-center rounded-2xl bg-amber-400 text-stone-950"><ArrowRight className="size-5"/></a></div><div className={`order-1 ${index%2===0?"lg:order-2":"lg:order-1"}`}><div className="overflow-hidden rounded-2xl border border-stone-700 bg-stone-950"><Image src={workflowImages[index]} alt={copy.imageAlts[index]} width={800} height={600} sizes="(max-width:1024px) 100vw,50vw" className="h-auto w-full object-contain transition duration-700 hover:scale-105"/></div></div></article>)}</div></div></section>; }

function Faq({ copy }: { copy: InstrumentalSeoCopy }) { return <section className="bg-[#11100e] py-14 md:py-20"><div className="mx-auto max-w-[1500px] px-4"><header className="mb-14 text-center"><Eyebrow>{copy.faqEyebrow}</Eyebrow><h2 className="mt-4 text-3xl font-black text-stone-100 sm:text-5xl lg:text-6xl">{copy.faqTitle}</h2><p className="mx-auto mt-4 max-w-3xl text-stone-400 md:text-lg">{copy.faqDescription}</p></header><div className="grid gap-5 lg:grid-cols-2">{copy.faqs.map((faq,index)=><article key={faq.question} className={`rounded-2xl border bg-[#1b1814] p-6 ${index===1||index===5?"border-amber-400/60":"border-stone-700"}`}><div className="flex gap-4"><span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-stone-600 bg-stone-800 font-black text-amber-300">{index+1}</span><div><h3 className="text-lg font-black text-stone-100">{faq.question}</h3><p className="mt-3 leading-relaxed text-stone-400">{faq.answer}</p></div></div></article>)}</div><div className="relative mx-auto mt-20 max-w-5xl overflow-hidden rounded-[1.75rem] border border-white/10 bg-[#050b20] p-8 text-center md:p-12"><h2 className="text-3xl font-black text-white sm:text-5xl">{copy.ctaTitle}</h2><p className="mx-auto mt-4 max-w-2xl text-white/70 md:text-lg">{copy.ctaDescription}</p><a href="#instrumental-workspace" className="mt-8 inline-flex min-h-14 items-center gap-2 rounded-2xl bg-white px-8 font-black text-slate-950"><span>{copy.ctaButton}</span><ArrowDown className="size-5"/></a></div></div></section>; }

export function InstrumentalSeoContent({ copy, relatedTools }: { copy: InstrumentalSeoCopy; relatedTools: ReactNode }) {
  return <div className="overflow-hidden bg-[#11100e] text-stone-100"><How copy={copy}/><Features copy={copy}/><Reviews copy={copy}/><Uses copy={copy}/>{copy.heroTitle === "AI Instrumental Music Generator" && <UserReviews />}{relatedTools}<Faq copy={copy}/></div>;
}
