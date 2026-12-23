import PricingI18n from "@/components/blocks/pricing-i18n";
import type { Metadata } from "next";

import RelatedMusicTools from "@/components/blocks/related-music-tools";
import Crumb from "@/components/blocks/crumb";
import { getInstrumentalCopy } from "@/components/ai-instrumental-generator/copy";
import { InstrumentalSeoContent } from "@/components/ai-instrumental-generator/seo-content";
import { getInstrumentalSeoCopy } from "@/components/ai-instrumental-generator/seo-copy";
import { InstrumentalWorkspace } from "@/components/ai-instrumental-generator/instrumental-workspace";
import { buildCanonical, buildHreflang, getOpenGraphLocale } from "@/lib/seo";
import { loadGlobalMessages } from "@/i18n/tool-page-messages";

const path = "/ai-instrumental-generator";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const copy = getInstrumentalSeoCopy(locale);
  const canonical = buildCanonical(locale, path);
  const image = `${process.env.NEXT_PUBLIC_BASE_URL || "https://www.producerai.art"}/imgs/tools-og/ai-instrumental-generator.png`;
  return {
    title: copy.metadataTitle,
    description: copy.metadataDescription,
    alternates: { canonical, languages: buildHreflang(path) },
    openGraph: { title: copy.metadataTitle, description: copy.metadataDescription, url: canonical, siteName: "Producer AI", locale: getOpenGraphLocale(locale), type: "website", images: [{ url: image, width: 1200, height: 630, alt: copy.heroTitle }] },
    twitter: { card: "summary_large_image", title: copy.metadataTitle, description: copy.metadataDescription, images: [image] },
  };
}

export default async function AiInstrumentalGeneratorPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const formCopy = getInstrumentalCopy(locale);
  const seo = getInstrumentalSeoCopy(locale);
  const messages = await loadGlobalMessages(locale);
  const canonical = buildCanonical(locale, path);
  const jsonLd = [
    { "@context": "https://schema.org", "@type": "WebApplication", name: seo.heroTitle, description: seo.metadataDescription, url: canonical, applicationCategory: "MultimediaApplication", operatingSystem: "Web" },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: seo.faqs.map((item) => ({ "@type": "Question", name: item.question, acceptedAnswer: { "@type": "Answer", text: item.answer } })) },
  ];

  return <main className="producer-dark-page flex-1 bg-[#0f0e0d] text-stone-100">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    <section id="instrumental-workspace" className="bg-background" style={{ padding: "clamp(1rem, 2.5vw, 2rem) 0 clamp(2rem, 5vw, 4rem)" }}>
      <div className="mx-auto w-full max-w-[1500px] px-3 sm:px-4 md:px-6 lg:px-8">
        <div className="-mt-3 mb-4 sm:-mt-4 sm:mb-5">
          <Crumb items={[{ title: messages.header.home, url: "/" }, { title: messages.ai_tools_index.hero.title, url: "/tools" }, { title: seo.heroTitle, url: path, is_active: true }]} />
        </div>
        <header className="mb-4 flex flex-col gap-[clamp(0.75rem,2vw,1.5rem)] text-center sm:mb-6 md:mb-8">
          <h1 className="mx-auto max-w-5xl break-words px-1 font-bold leading-tight tracking-normal text-foreground [overflow-wrap:anywhere]" style={{ fontSize: "clamp(1.75rem, 5vw, 3.75rem)" }}>{seo.heroTitle}</h1>
          <p className="mx-auto max-w-3xl break-words px-2 text-base leading-relaxed text-muted-foreground [overflow-wrap:anywhere] sm:text-xl">{seo.heroDescription}</p>
        </header>
        <InstrumentalWorkspace copy={formCopy} />
      </div>
    </section>
    <InstrumentalSeoContent copy={seo} relatedTools={<RelatedMusicTools currentHref={path} />} />
  
      <PricingI18n />
    </main>;
}
