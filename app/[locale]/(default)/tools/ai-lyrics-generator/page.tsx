import Crumb from "@/components/blocks/crumb";
import FAQ from "@/components/blocks/faq";
import HowItWorks from "@/components/blocks/how-it-works";
import PowerfulFeatures from "@/components/blocks/powerful-features";
import RelatedMusicTools from "@/components/blocks/related-music-tools";
import { LyricsGeneratorForm } from "@/components/lyrics/generator-form";
import { buildCanonical, buildHreflang } from "@/lib/seo";
import { NextIntlClientProvider } from "next-intl";
import { loadToolPageMessages } from "@/i18n/tool-page-messages";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const messages = await loadToolPageMessages("ai-lyrics-generator", locale);
  const canonicalUrl = buildCanonical(locale, "/tools/ai-lyrics-generator");

  return {
    title: messages.metadata.title,
    description: messages.metadata.description,
    alternates: {
      canonical: canonicalUrl,
      languages: buildHreflang("/tools/ai-lyrics-generator"),
    },
    openGraph: {
      title: messages.metadata.title,
      description: messages.metadata.description,
      url: canonicalUrl,
      siteName: "Producer AI",
      images: [
        {
          url: `${process.env.NEXT_PUBLIC_BASE_URL || "https://www.producerai.art"}/og-ai-lyrics-generator.jpg`,
          width: 1200,
          height: 630,
          alt: "AI Lyrics Generator",
        },
      ],
      locale,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: messages.metadata.title,
      description: messages.metadata.description,
      images: [
        `${process.env.NEXT_PUBLIC_BASE_URL || "https://www.producerai.art"}/og-ai-lyrics-generator.jpg`,
      ],
    },
  };
}

export default async function AiLyricsGeneratorPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const toolMessages = await loadToolPageMessages("ai-lyrics-generator", locale);
  const heroTitle = toolMessages.hero.title;
  const sectionMessages = {
    ...toolMessages,
    powerful_features: toolMessages.features,
  };

  return (
    <div className="producer-dark-page flex-1 bg-[#0f0e0d] text-stone-100">
      <section
        className="bg-background"
        style={{ padding: "clamp(1rem, 2.5vw, 2rem) 0 clamp(2rem, 5vw, 4rem)" }}
      >
        <div className="mx-auto w-full max-w-[1920px] px-3 sm:px-4 md:px-6 lg:px-8 xl:px-12">
          <div className="-mt-3 mb-4 sm:-mt-4 sm:mb-5">
            <Crumb
              items={[
                { title: toolMessages.header.home, url: "/" },
                { title: toolMessages.ai_tools_index.hero.title, url: "/tools" },
                {
                  title: heroTitle,
                  url: "/tools/ai-lyrics-generator",
                  is_active: true,
                },
              ]}
            />
          </div>

          <div className="mb-6 flex flex-col gap-[clamp(1rem,3vw,2rem)] text-center">
            <h1
              className="break-words px-1 font-bold leading-tight tracking-normal text-foreground [overflow-wrap:anywhere]"
              style={{ fontSize: "clamp(1.25rem, 5vw, 3rem)" }}
            >
              {heroTitle}
            </h1>
            <p
              className="mx-auto break-words px-2 leading-relaxed text-muted-foreground [overflow-wrap:anywhere]"
              style={{
                fontSize: "clamp(0.875rem, 2vw, 1.25rem)",
                maxWidth: "clamp(20rem, 60vw, 48rem)",
              }}
            >
              {toolMessages.hero.description}
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4 shadow-sm md:p-6">
            <NextIntlClientProvider locale={locale} messages={toolMessages}>
              <LyricsGeneratorForm />
            </NextIntlClientProvider>
          </div>
        </div>
      </section>

      <RelatedMusicTools currentHref="/tools/ai-lyrics-generator" />

      <NextIntlClientProvider locale={locale} messages={sectionMessages}>
        <HowItWorks />
        <PowerfulFeatures />
        <FAQ />
      </NextIntlClientProvider>
    </div>
  );
}
