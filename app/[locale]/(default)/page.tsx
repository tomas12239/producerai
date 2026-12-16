import { GeneratorForm } from "@/components/music/generator-form";
import { SampleWorks } from "@/components/music/sample-works";
import { buildCanonical, buildHreflang } from "@/lib/seo";
import { getTranslations } from "next-intl/server";
import Transformations from "@/components/blocks/transformations";
import TestimonialsScroll from "@/components/blocks/testimonials-scroll";
import FAQ from "@/components/blocks/faq";
import FeaturedMusicHub from "@/components/blocks/featured-music-hub";
import AIFeatures from "@/components/blocks/ai-features";
import PowerfulFeatures from "@/components/blocks/powerful-features";
import MusicGallery from "@/components/blocks/music-gallery";
import HowItWorks from "@/components/blocks/how-it-works";
import PricingI18n from "@/components/blocks/pricing-i18n";
import LandingPricingModalTrigger from "@/components/blocks/landing-pricing-modal-trigger";
import { MusicGenerationProvider } from "@/contexts/music-generation-context";


export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'metadata' });
  const canonicalUrl = buildCanonical(locale);

  return {
    title: t('title'),
    description: t('description'),
    alternates: {
      canonical: canonicalUrl,
      languages: buildHreflang(""),
    },
    openGraph: {
      title: t('title'),
      description: t('description'),
      url: canonicalUrl,
      siteName: "Producer AI",
      images: [
        {
          url: `${process.env.NEXT_PUBLIC_BASE_URL || "https://www.producerai.art"}/og-home.jpg`,
          width: 1200,
          height: 630,
          alt: "Producer AI",
        },
      ],
      locale,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: t('title'),
      description: t('description'),
      images: [
        `${process.env.NEXT_PUBLIC_BASE_URL || "https://www.producerai.art"}/og-home.jpg`,
      ],
    },
  };
}

export default async function MusicHomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const hero = await getTranslations({ locale, namespace: "hero" });

  return (
    <div className="producer-dark-page flex-1 bg-[#0f0e0d] text-stone-100">
      <LandingPricingModalTrigger />
      <section id="upload-section" className="relative overflow-hidden bg-[#0f0e0d] px-0 pb-6 pt-4 sm:pt-5 lg:pt-5">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(245,158,11,0.11),transparent_28%),radial-gradient(circle_at_16%_46%,rgba(101,88,69,0.18),transparent_24%),linear-gradient(180deg,#0f0e0d_0%,#11100e_48%,#151310_100%)]" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-white/5" />
        <div className="pointer-events-none absolute left-1/2 top-24 h-56 w-[72vw] -translate-x-1/2 rounded-full bg-amber-500/5 blur-3xl" />
        <div className="relative z-10 mx-auto w-full max-w-[1660px] px-4 sm:px-6 lg:px-8">
          <MusicGenerationProvider>
            <div className="mx-auto mb-3 min-w-0 max-w-[1480px] text-center md:mb-4">
              <h1 className="mx-auto max-w-[72rem] break-words px-1 text-balance text-[clamp(1.78rem,2.85vw,2.75rem)] font-black leading-[1.08] tracking-normal text-[#f4efe7] [overflow-wrap:anywhere]">
                {hero("title")}
              </h1>
              <p className="mx-auto mt-1.5 max-w-2xl break-words px-1 text-[clamp(0.95rem,1.02vw,1.08rem)] font-medium leading-snug text-[#aebb9e] [overflow-wrap:anywhere]">
                {hero("description")}
              </p>
            </div>
            <div className="grid w-full grid-cols-1 gap-5 xl:grid-cols-[1.08fr,0.92fr]">
              <div className="flex min-h-[540px] flex-col overflow-hidden rounded-[14px] border border-[#334128] bg-[#151411] p-4 shadow-[0_28px_90px_rgba(0,0,0,0.45)] sm:p-5 lg:min-h-[560px]">
                <GeneratorForm />
              </div>
              <div className="flex min-h-[540px] overflow-hidden rounded-[14px] border border-[#334128] bg-[#171411] p-4 shadow-[0_28px_90px_rgba(0,0,0,0.45)] sm:p-5 lg:min-h-[560px]">
                <SampleWorks />
              </div>
            </div>
          </MusicGenerationProvider>
        </div>
      </section>

      <FeaturedMusicHub />

      {/* How It Works Section */}
      <HowItWorks />

      {/* Powerful Producer AI Features */}
      <PowerfulFeatures />

      {/* Producer AI Features */}
      <AIFeatures />

      {/* Transformations Section */}
      <Transformations />

      {/* Discover AI-Generated Music - Music Gallery Section */}
      <MusicGallery />

      {/* Testimonials Section - Dual Direction Scroll */}
      <TestimonialsScroll />
      {/* Old version: <Testimonials /> */}

      {/* Pricing Section */}
      <PricingI18n />

      {/* FAQ Section */}
      <FAQ />
    </div>
  );
}
