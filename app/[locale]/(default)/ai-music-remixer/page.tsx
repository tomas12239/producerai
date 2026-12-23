import PricingI18n from "@/components/blocks/pricing-i18n";
import type { Metadata } from "next";

import RelatedMusicTools from "@/components/blocks/related-music-tools";
import { RemixerForm } from "@/components/music-remixer/remixer-form";
import { getMusicRemixerCopy } from "@/components/music-remixer/copy";
import { getMusicRemixerSeoCopy } from "@/components/music-remixer/seo-copy";
import { MusicRemixerSeoContent } from "@/components/music-remixer/seo-content";
import { MusicGenerationProvider } from "@/contexts/music-generation-context";
import { buildCanonical, buildHreflang, getOpenGraphLocale } from "@/lib/seo";

const REMIXER_PATH = "/ai-music-remixer";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const copy = getMusicRemixerSeoCopy(locale);
  const canonicalUrl = buildCanonical(locale, REMIXER_PATH);
  const image = `${process.env.NEXT_PUBLIC_BASE_URL || "https://www.producerai.art"}/imgs/tools-og/ai-music-remixer.png`;

  return {
    title: copy.metadataTitle,
    description: copy.metadataDescription,
    alternates: {
      canonical: canonicalUrl,
      languages: buildHreflang(REMIXER_PATH),
    },
    openGraph: {
      title: copy.metadataTitle,
      description: copy.metadataDescription,
      url: canonicalUrl,
      siteName: "Producer AI",
      locale: getOpenGraphLocale(locale),
      type: "website",
      images: [{ url: image, width: 1200, height: 630, alt: copy.heroTitle }],
    },
    twitter: {
      card: "summary_large_image",
      title: copy.metadataTitle,
      description: copy.metadataDescription,
      images: [image],
    },
  };
}

export default async function AiMusicRemixerPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const copy = getMusicRemixerCopy(locale);
  const seoCopy = getMusicRemixerSeoCopy(locale);
  const canonicalUrl = buildCanonical(locale, REMIXER_PATH);
  const applicationSchema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "AI Music Remixer",
    applicationCategory: "MultimediaApplication",
    operatingSystem: "Web",
    url: canonicalUrl,
    description: seoCopy.metadataDescription,
    inLanguage: locale,
    featureList: seoCopy.features.map((feature) => feature.title),
  };
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: seoCopy.faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };

  return (
    <main className="producer-dark-page flex-1 bg-[#0f0e0d] text-stone-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(applicationSchema).replace(/</g, "\\u003c") }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema).replace(/</g, "\\u003c") }}
      />
      <section className="bg-background" style={{ padding: "clamp(1rem, 2.5vw, 2rem) 0 clamp(2rem, 5vw, 4rem)" }}>
        <div className="mx-auto w-full max-w-[1920px] px-3 sm:px-4 md:px-6 lg:px-8 xl:px-12">
          <header className="mb-4 flex flex-col gap-[clamp(1rem,3vw,2rem)] text-center sm:mb-6 md:mb-8">
            <h1 className="font-black tracking-tight text-[#f4efe7]" style={{ fontSize: "clamp(1.75rem, 5vw, 3rem)", lineHeight: 1.15 }}>{seoCopy.heroTitle}</h1>
            <p className="mx-auto max-w-4xl text-[#a9a39a]" style={{ fontSize: "clamp(0.95rem, 2vw, 1.25rem)", lineHeight: 1.5 }}>{seoCopy.heroDescription}</p>
          </header>
          <div id="remixer-workspace" className="scroll-mt-24">
            <MusicGenerationProvider>
              <RemixerForm copy={copy} />
            </MusicGenerationProvider>
          </div>
        </div>
      </section>
      <MusicRemixerSeoContent
        copy={seoCopy}
        relatedTools={<RelatedMusicTools currentHref={REMIXER_PATH} />}
      />
    
      <PricingI18n />
    </main>
  );
}
