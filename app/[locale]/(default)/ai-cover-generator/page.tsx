import PricingI18n from "@/components/blocks/pricing-i18n";
import type { Metadata } from "next";
import RelatedMusicTools from "@/components/blocks/related-music-tools";
import { AiCoverForm } from "@/components/ai-cover-generator/cover-form";
import { getAiCoverCopy } from "@/components/ai-cover-generator/copy";
import { AiCoverSeoContent } from "@/components/ai-cover-generator/seo-content";
import { getAiCoverSeoCopy } from "@/components/ai-cover-generator/seo-copy";
import { buildCanonical, buildHreflang, getOpenGraphLocale } from "@/lib/seo";
import { MusicGenerationProvider } from "@/contexts/music-generation-context";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const copy = getAiCoverSeoCopy(locale);
  const canonical = buildCanonical(locale, "/ai-cover-generator");
  const image = `${process.env.NEXT_PUBLIC_BASE_URL || "https://www.producerai.art"}/imgs/tools-og/ai-cover-generator.png`;
  return { title: copy.metadataTitle, description: copy.metadataDescription, alternates: { canonical, languages: buildHreflang("/ai-cover-generator") }, openGraph: { title: copy.metadataTitle, description: copy.metadataDescription, url: canonical, siteName: "Producer AI", locale: getOpenGraphLocale(locale), type: "website", images: [{ url: image, width: 1200, height: 630, alt: copy.heroTitle }] }, twitter: { card: "summary_large_image", title: copy.metadataTitle, description: copy.metadataDescription, images: [image] } };
}

export default async function AiCoverGeneratorPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const formCopy = getAiCoverCopy(locale);
  const seo = getAiCoverSeoCopy(locale);
  const canonical = buildCanonical(locale, "/ai-cover-generator");
  const jsonLd = [{ "@context": "https://schema.org", "@type": "WebApplication", name: seo.heroTitle, description: seo.metadataDescription, url: canonical, applicationCategory: "MultimediaApplication", operatingSystem: "Web" }, { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: seo.faqs.map((item) => ({ "@type": "Question", name: item.question, acceptedAnswer: { "@type": "Answer", text: item.answer } })) }];
  return <main className="producer-dark-page flex-1 bg-[#0f0e0d] text-stone-100"><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} /><section id="cover-workspace" className="px-3 py-10 sm:px-5 lg:px-8 lg:py-16"><div className="mx-auto max-w-[1500px]"><div className="mb-8 text-center"><span className="inline-flex rounded-2xl bg-[#ff9f0a]/15 p-3 text-[#ff9f0a]">♪</span><h1 className="mx-auto mt-5 max-w-5xl text-3xl font-black leading-tight sm:text-5xl lg:text-6xl">{seo.heroTitle}</h1><p className="mx-auto mt-4 max-w-3xl text-base leading-7 text-white/60 sm:text-xl">{seo.heroDescription}</p></div><MusicGenerationProvider><AiCoverForm copy={formCopy} /></MusicGenerationProvider></div></section><AiCoverSeoContent copy={seo} relatedTools={<RelatedMusicTools currentHref="/ai-cover-generator" />} />
      <PricingI18n />
    </main>;
}
