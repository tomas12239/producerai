import PricingI18n from "@/components/blocks/pricing-i18n";
import { loadToolPageMessages } from "@/i18n/tool-page-messages";
import RelatedMusicTools from "@/components/blocks/related-music-tools";
import { GeneratorForm } from "@/components/music/generator-form";
import { SampleWorks } from "@/components/music/sample-works";
import { buildCanonical, buildHreflang } from "@/lib/seo";
import { NextIntlClientProvider } from "next-intl";
import Transformations from "@/components/blocks/transformations";
import TestimonialsScroll from "@/components/blocks/testimonials-scroll";
import FAQ from "@/components/blocks/faq";
import PowerfulFeatures from "@/components/blocks/powerful-features";
import HowItWorks from "@/components/blocks/how-it-works";
import { MusicGenerationProvider } from "@/contexts/music-generation-context";
import Crumb from "@/components/blocks/crumb";

async function loadMessages(locale: string) {
  return loadToolPageMessages("Soniva-Music-AI", locale);
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const messages = await loadMessages(locale);
  const canonicalUrl = buildCanonical(locale, "/tools/soniva-music-ai");
  return {
    title: messages.metadata.title,
    description: messages.metadata.description,
    alternates: { canonical: canonicalUrl, languages: buildHreflang("/tools/soniva-music-ai") },
    openGraph: { title: messages.metadata.title, description: messages.metadata.description, url: canonicalUrl, siteName: "Producer AI", images: [{ url: `${process.env.NEXT_PUBLIC_BASE_URL || "https://www.producerai.art"}/og-ai-music-generator.jpg`, width: 1200, height: 630, alt: "Soniva Music AI AI Music Generator" }], locale, type: "website" },
    twitter: { card: "summary_large_image", title: messages.metadata.title, description: messages.metadata.description, images: [`${process.env.NEXT_PUBLIC_BASE_URL || "https://www.producerai.art"}/og-ai-music-generator.jpg`] },
  };
}

export default async function SonivaMusicAIPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const messages = await loadMessages(locale);
  const heroTitle = messages.hero.title;
  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <div className="producer-dark-page flex-1 bg-[#0f0e0d] text-stone-100">
        <section style={{ padding: "clamp(1rem, 2.5vw, 2rem) 0 clamp(2rem, 5vw, 4rem)" }} className="bg-background">
          <div className="w-full mx-auto px-3 sm:px-4 md:px-6 lg:px-8 xl:px-12 max-w-[1920px]">
            <div className="-mt-3 mb-4 sm:-mt-4 sm:mb-5">
              <Crumb items={[{ title: messages.header.home, url: "/" }, { title: messages.ai_tools_index.hero.title, url: "/tools" }, { title: heroTitle, url: "/tools/soniva-music-ai", is_active: true }]} />
            </div>
            <div className="text-center flex flex-col gap-[clamp(1rem,3vw,2rem)] mb-4 sm:mb-6 md:mb-8">
              <h1 className="mx-auto max-w-5xl break-words px-1 font-bold leading-tight tracking-normal text-foreground [overflow-wrap:anywhere]" style={{ fontSize: "clamp(1.25rem, 5vw, 3rem)" }}>{heroTitle}</h1>
              <p className="mx-auto break-words px-2 leading-relaxed text-muted-foreground [overflow-wrap:anywhere]" style={{ fontSize: "clamp(0.875rem, 2vw, 1.25rem)", maxWidth: "clamp(20rem, 60vw, 48rem)" }}>{messages.hero.description}</p>
            </div>
            <MusicGenerationProvider>
              <div className="grid min-w-0 w-full grid-cols-1 gap-4 md:gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-8">
                <div className="flex min-w-0 flex-col overflow-hidden rounded-lg border bg-card shadow-sm" style={{ padding: "clamp(0.875rem, 1.5vw, 1.5rem)", height: "clamp(500px, 75vh, 800px)" }}><GeneratorForm /></div>
                <div className="flex min-w-0 overflow-hidden rounded-lg border bg-card shadow-sm" style={{ padding: "clamp(0.875rem, 1.5vw, 1.5rem)", height: "clamp(500px, 75vh, 800px)" }}><SampleWorks /></div>
              </div>
            </MusicGenerationProvider>
          </div>
        </section>

        <TestimonialsScroll />

        <PowerfulFeatures />

        <HowItWorks />

        <RelatedMusicTools currentHref="/tools/soniva-music-ai" />

        <Transformations />

        <PricingI18n />

        <FAQ />
      </div>
    </NextIntlClientProvider>
  );
}
