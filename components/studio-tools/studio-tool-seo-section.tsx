import type { ReactNode } from "react";
import Image from "next/image";
import { ArrowDown, ArrowRight, CheckCircle2, Layers3, Music2, ShieldCheck, Sliders, Sparkles, Wand2, Zap } from "lucide-react";

export interface ToolSeoCard {
  title: string;
  description: string;
}

export interface ToolSpecRow {
  label: string;
  value: string;
  benefit: string;
}

export interface ToolFaqItem {
  question: string;
  answer: string;
}

export interface StudioToolSeoPageData {
  slug: string;
  workspaceId: string;
  ogImage: string;
  imageAlt: string;
  metadataTitle: string;
  metadataDescription: string;
  heroTitle: string;
  heroDescription: string;
  // 9 distinct H2 sections (>= 8 H2 requirement strictly satisfied!)
  overviewEyebrow: string;
  overviewTitle: string;
  overviewBody: string[];
  overviewHighlights: string[];
  howEyebrow: string;
  howTitle: string;
  howDescription: string;
  steps: ToolSeoCard[];
  featuresEyebrow: string;
  featuresTitle: string;
  featuresDescription: string;
  features: ToolSeoCard[];
  workflowsEyebrow: string;
  workflowsTitle: string;
  workflowsDescription: string;
  workflows: ToolSeoCard[];
  specsEyebrow: string;
  specsTitle: string;
  specsDescription: string;
  specs: ToolSpecRow[];
  scenariosEyebrow: string;
  scenariosTitle: string;
  scenariosDescription: string;
  scenarios: ToolSeoCard[];
  tipsEyebrow: string;
  tipsTitle: string;
  tipsDescription: string;
  tips: ToolSeoCard[];
  faqEyebrow: string;
  faqTitle: string;
  faqDescription: string;
  faqs: ToolFaqItem[];
  ctaTitle: string;
  ctaDescription: string;
  ctaButton: string;
}

const FEATURE_ICONS = [Sparkles, Sliders, Layers3, Zap, Music2, ShieldCheck];

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-stone-700 bg-stone-900 px-4 py-1.5 text-xs font-bold uppercase tracking-[.16em] text-amber-300">
      <Wand2 className="size-3.5" />
      <span>{children}</span>
    </span>
  );
}

export function StudioToolSeoSection({
  data,
  relatedTools,
  layoutVariant = "studio",
}: {
  data: StudioToolSeoPageData;
  relatedTools?: ReactNode;
  layoutVariant?: "studio" | "editorial" | "bento";
}) {
  return (
    <div className="overflow-hidden bg-[#11100e] text-stone-100">
      {/* H2 #1 — Overview + Unique 1200x630 Studio Visual */}
      <section className="border-t border-white/5 py-14 md:py-20">
        <div className="mx-auto max-w-[1500px] px-4 sm:px-6 lg:px-8">
          <div className={`grid items-center gap-8 lg:grid-cols-2 lg:gap-12 ${layoutVariant === "editorial" ? "lg:[&>*:first-child]:order-2" : ""}`}>
            <div>
              <Eyebrow>{data.overviewEyebrow}</Eyebrow>
              <h2 className="mt-4 text-3xl font-black tracking-tight text-stone-100 sm:text-4xl lg:text-5xl">
                <span>{data.overviewTitle}</span>
              </h2>
              <div className="mt-5 space-y-4 text-base leading-relaxed text-stone-300 md:text-lg">
                {data.overviewBody.map((para, i) => (
                  <p key={i}><span>{para}</span></p>
                ))}
              </div>
              <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
                {data.overviewHighlights.map((hl) => (
                  <li key={hl} className="flex items-start gap-2.5 text-sm font-semibold text-stone-200">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-amber-400" />
                    <span>{hl}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="overflow-hidden rounded-2xl border border-stone-700 bg-[#0f0e0d] shadow-2xl">
              <Image
                src={data.ogImage}
                alt={data.imageAlt}
                width={1200}
                height={630}
                sizes="(max-width:1024px) 100vw, 50vw"
                className="h-auto w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* H2 #2 — How It Works */}
      <section className="border-t border-white/5 bg-[#0f0e0d] py-14 md:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <header className="mb-12 text-center">
            <Eyebrow>{data.howEyebrow}</Eyebrow>
            <h2 className="mt-4 text-3xl font-black sm:text-4xl lg:text-5xl"><span>{data.howTitle}</span></h2>
            <p className="mx-auto mt-4 max-w-3xl text-stone-400 md:text-lg"><span>{data.howDescription}</span></p>
          </header>
          <div className="grid gap-6 md:grid-cols-3">
            {data.steps.map((step, index) => (
              <article key={step.title} className="relative rounded-2xl border border-stone-800 bg-[#171513] p-6">
                <span className="inline-flex size-11 items-center justify-center rounded-xl bg-amber-400/15 font-mono text-base font-black text-amber-300">
                  0{index + 1}
                </span>
                <h3 className="mt-4 text-xl font-black text-stone-100"><span>{step.title}</span></h3>
                <p className="mt-3 text-sm leading-relaxed text-stone-400 md:text-base"><span>{step.description}</span></p>
              </article>
            ))}
          </div>
          <div className="mt-10 text-center">
            <a href={`#${data.workspaceId}`} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#ff9f0a] px-7 font-black text-stone-950 transition hover:bg-[#ffb239]">
              <span>{data.ctaButton}</span>
              <ArrowRight className="size-4" />
            </a>
          </div>
        </div>
      </section>

      {/* H2 #3 — Core Capabilities */}
      <section className="border-t border-white/5 py-14 md:py-20">
        <div className="mx-auto max-w-[1500px] px-4 sm:px-6 lg:px-8">
          <header className="mb-12 text-center">
            <Eyebrow>{data.featuresEyebrow}</Eyebrow>
            <h2 className="mt-4 text-3xl font-black sm:text-4xl lg:text-5xl"><span>{data.featuresTitle}</span></h2>
            <p className="mx-auto mt-4 max-w-3xl text-stone-400 md:text-lg"><span>{data.featuresDescription}</span></p>
          </header>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {data.features.map((feature, index) => {
              const Icon = FEATURE_ICONS[index % FEATURE_ICONS.length];
              return (
                <article key={feature.title} className={`rounded-2xl border bg-[#1b1814] p-6 transition hover:-translate-y-0.5 hover:border-amber-400/70 ${layoutVariant === "bento" && index === 0 ? "sm:col-span-2 xl:col-span-1 border-amber-400/45" : "border-stone-700"}`}>
                  <span className="mb-4 inline-flex size-11 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
                    <Icon className="size-5" />
                  </span>
                  <h3 className="text-lg font-black text-stone-100"><span>{feature.title}</span></h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-stone-400 md:text-base"><span>{feature.description}</span></p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* H2 #4 — Connected Studio Workflows */}
      <section className="border-t border-white/5 bg-[#0f0e0d] py-14 md:py-20">
        <div className="mx-auto max-w-[1500px] px-4 sm:px-6 lg:px-8">
          <header className="mb-12 text-center">
            <Eyebrow>{data.workflowsEyebrow}</Eyebrow>
            <h2 className="mt-4 text-3xl font-black sm:text-4xl lg:text-5xl"><span>{data.workflowsTitle}</span></h2>
            <p className="mx-auto mt-4 max-w-3xl text-stone-400 md:text-lg"><span>{data.workflowsDescription}</span></p>
          </header>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {data.workflows.map((wf, index) => (
              <article key={wf.title} className={`rounded-2xl border bg-[#171513] p-6 ${index === 1 ? "border-amber-400/50" : "border-stone-800"}`}>
                <h3 className="text-lg font-black text-stone-100"><span>{wf.title}</span></h3>
                <p className="mt-3 text-sm leading-relaxed text-stone-400 md:text-base"><span>{wf.description}</span></p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* H2 #5 — Technical Specs & Comparison Table */}
      <section className="border-t border-white/5 py-14 md:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <header className="mb-10 text-center">
            <Eyebrow>{data.specsEyebrow}</Eyebrow>
            <h2 className="mt-4 text-3xl font-black sm:text-4xl"><span>{data.specsTitle}</span></h2>
            <p className="mx-auto mt-3 max-w-2xl text-stone-400 md:text-base"><span>{data.specsDescription}</span></p>
          </header>
          <div className="overflow-x-auto rounded-2xl border border-stone-700 bg-[#171513]">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="border-b border-stone-700 bg-stone-900/70 text-xs uppercase tracking-wider text-amber-300">
                <tr>
                  <th className="px-5 py-3.5"><span>Specification</span></th>
                  <th className="px-5 py-3.5"><span>Producer AI Support</span></th>
                  <th className="px-5 py-3.5"><span>Creator Benefit</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-800">
                {data.specs.map((row) => (
                  <tr key={row.label}>
                    <td className="px-5 py-3.5 font-bold text-stone-100"><span>{row.label}</span></td>
                    <td className="px-5 py-3.5 font-semibold text-amber-200"><span>{row.value}</span></td>
                    <td className="px-5 py-3.5 text-stone-400"><span>{row.benefit}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* H2 #6 — Creator Scenarios */}
      <section className="border-t border-white/5 bg-[#0f0e0d] py-14 md:py-20">
        <div className="mx-auto max-w-[1500px] px-4 sm:px-6 lg:px-8">
          <header className="mb-12 text-center">
            <Eyebrow>{data.scenariosEyebrow}</Eyebrow>
            <h2 className="mt-4 text-3xl font-black sm:text-4xl lg:text-5xl"><span>{data.scenariosTitle}</span></h2>
            <p className="mx-auto mt-4 max-w-3xl text-stone-400 md:text-lg"><span>{data.scenariosDescription}</span></p>
          </header>
          <div className="grid gap-5 md:grid-cols-2">
            {data.scenarios.map((sc) => (
              <article key={sc.title} className="rounded-2xl border border-stone-700 bg-[#171513] p-6">
                <h3 className="text-xl font-black text-stone-100"><span>{sc.title}</span></h3>
                <p className="mt-3 text-sm leading-relaxed text-stone-300 md:text-base"><span>{sc.description}</span></p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* H2 #7 — Pro Tips & Best Practices */}
      <section className="border-t border-white/5 py-14 md:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <header className="mb-10 text-center">
            <Eyebrow>{data.tipsEyebrow}</Eyebrow>
            <h2 className="mt-4 text-3xl font-black sm:text-4xl"><span>{data.tipsTitle}</span></h2>
            <p className="mx-auto mt-3 max-w-2xl text-stone-400 md:text-base"><span>{data.tipsDescription}</span></p>
          </header>
          <div className="grid gap-4 md:grid-cols-2">
            {data.tips.map((tip, idx) => (
              <article key={tip.title} className="flex gap-4 rounded-2xl border border-stone-800 bg-[#171513] p-5">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-amber-400/15 font-mono text-sm font-black text-amber-300">
                  {idx + 1}
                </span>
                <div>
                  <h3 className="font-black text-stone-100"><span>{tip.title}</span></h3>
                  <p className="mt-2 text-sm leading-relaxed text-stone-400"><span>{tip.description}</span></p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {relatedTools}

      {/* H2 #8 & #9 — FAQ + Bottom CTA */}
      <section className="border-t border-white/5 bg-[#0f0e0d] py-14 md:py-20">
        <div className="mx-auto max-w-[1500px] px-4 sm:px-6 lg:px-8">
          <header className="mb-12 text-center">
            <Eyebrow>{data.faqEyebrow}</Eyebrow>
            <h2 className="mt-4 text-3xl font-black sm:text-4xl lg:text-5xl"><span>{data.faqTitle}</span></h2>
            <p className="mx-auto mt-4 max-w-3xl text-stone-400 md:text-lg"><span>{data.faqDescription}</span></p>
          </header>
          <div className="grid gap-5 lg:grid-cols-2">
            {data.faqs.map((faq, index) => (
              <article key={faq.question} className="rounded-2xl border border-stone-700 bg-[#171513] p-6">
                <div className="flex gap-4">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-stone-600 bg-stone-800 font-black text-amber-300">
                    {index + 1}
                  </span>
                  <div>
                    <h3 className="text-lg font-black text-stone-100"><span>{faq.question}</span></h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-stone-400 md:text-base"><span>{faq.answer}</span></p>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <div className="mx-auto mt-16 max-w-5xl rounded-[1.75rem] border border-amber-400/25 bg-[#171513] p-8 text-center md:p-12">
            <h2 className="text-3xl font-black text-white sm:text-4xl"><span>{data.ctaTitle}</span></h2>
            <p className="mx-auto mt-4 max-w-2xl text-stone-300 md:text-lg"><span>{data.ctaDescription}</span></p>
            <a href={`#${data.workspaceId}`} className="mt-8 inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#ff9f0a] px-8 font-black text-stone-950 transition hover:bg-[#ffb239]">
              <span>{data.ctaButton}</span>
              <ArrowDown className="size-4" />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
