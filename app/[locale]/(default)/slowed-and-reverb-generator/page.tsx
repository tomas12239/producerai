import type { Metadata } from "next";
import Crumb from "@/components/blocks/crumb";
import RelatedMusicTools from "@/components/blocks/related-music-tools";
import { SlowedReverbWorkspace } from "@/components/studio-tools/slowed-reverb-workspace";
import { StudioToolSeoSection } from "@/components/studio-tools/studio-tool-seo-section";
import { DEFAULT_SLOWED_COPY, getProducerStudioSeo } from "@/components/studio-tools/seo-data";
import { loadGlobalMessages } from "@/i18n/tool-page-messages";
import { buildCanonical, buildHreflang, getOpenGraphLocale } from "@/lib/seo";

const path = "/slowed-and-reverb-generator";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const seo = getProducerStudioSeo("slowed-and-reverb-generator", locale);
  const canonical = buildCanonical(locale, path);
  const image = `${process.env.NEXT_PUBLIC_BASE_URL || "https://www.producerai.art"}${seo.ogImage}`;
  return {
    title: seo.metadataTitle,
    description: seo.metadataDescription,
    alternates: { canonical, languages: buildHreflang(path) },
    openGraph: {
      title: seo.metadataTitle,
      description: seo.metadataDescription,
      url: canonical,
      siteName: "Producer AI",
      locale: getOpenGraphLocale(locale),
      type: "website",
      images: [{ url: image, width: 1200, height: 630, alt: seo.imageAlt }],
    },
    twitter: { card: "summary_large_image", title: seo.metadataTitle, description: seo.metadataDescription, images: [image] },
  };
}

export default async function SlowedAndReverbPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const seo = getProducerStudioSeo("slowed-and-reverb-generator", locale);
  const messages = await loadGlobalMessages(locale);
  const canonical = buildCanonical(locale, path);
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: seo.heroTitle,
      description: seo.metadataDescription,
      url: canonical,
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Web",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: seo.faqs.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: { "@type": "Answer", text: item.answer },
      })),
    },
  ];

  return (
    <main className="producer-dark-page flex-1 bg-[#0f0e0d] text-stone-100">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <section className="bg-background" style={{ padding: "clamp(1rem,2.5vw,2rem) 0 clamp(2rem,5vw,4rem)" }}>
        <div className="mx-auto w-full max-w-[1500px] px-3 sm:px-4 md:px-6 lg:px-8">
          <div className="-mt-3 mb-4 sm:-mt-4 sm:mb-5">
            <Crumb items={[{ title: messages.header.home, url: "/" }, { title: messages.ai_tools_index.hero.title, url: "/tools" }, { title: seo.heroTitle, url: path, is_active: true }]} />
          </div>
          <header className="mb-4 flex flex-col gap-[clamp(.75rem,2vw,1.5rem)] text-center sm:mb-6 md:mb-8">
            <h1 className="mx-auto max-w-5xl break-words px-1 font-bold leading-tight tracking-normal text-foreground [overflow-wrap:anywhere]" style={{ fontSize: "clamp(1.75rem,5vw,3.75rem)" }}>
              <span>{seo.heroTitle}</span>
            </h1>
            <p className="mx-auto max-w-3xl break-words px-2 text-base leading-relaxed text-muted-foreground [overflow-wrap:anywhere] sm:text-xl">
              <span>{seo.heroDescription}</span>
            </p>
          </header>
          <SlowedReverbWorkspace copy={DEFAULT_SLOWED_COPY} />
        </div>
      </section>
      <StudioToolSeoSection data={seo} layoutVariant="bento" relatedTools={<RelatedMusicTools currentHref={path} />} />
    </main>
  );
}
