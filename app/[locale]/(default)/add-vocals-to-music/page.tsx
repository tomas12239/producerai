import PricingI18n from "@/components/blocks/pricing-i18n";
import type { Metadata } from "next";
import RelatedMusicTools from "@/components/blocks/related-music-tools";
import { AddVocalsForm } from "@/components/add-vocals-to-music/add-vocals-form";
import { getAddVocalsCopy } from "@/components/add-vocals-to-music/copy";
import { AddVocalsSeoContent } from "@/components/add-vocals-to-music/seo-content";
import { getAddVocalsSeoCopy } from "@/components/add-vocals-to-music/seo-copy";
import { buildCanonical, buildHreflang, getOpenGraphLocale } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const copy = getAddVocalsSeoCopy(locale);
  const canonical = buildCanonical(locale, "/add-vocals-to-music");
  const image = `${process.env.NEXT_PUBLIC_BASE_URL || "https://www.producerai.art"}/imgs/tools-og/add-vocals-to-music.png`;
  return {
    title: copy.metadataTitle,
    description: copy.metadataDescription,
    alternates: { canonical, languages: buildHreflang("/add-vocals-to-music") },
    openGraph: { title: copy.metadataTitle, description: copy.metadataDescription, url: canonical, siteName: "Producer AI", locale: getOpenGraphLocale(locale), type: "website", images: [{ url: image, width: 1200, height: 630, alt: copy.heroTitle }] },
    twitter: { card: "summary_large_image", title: copy.metadataTitle, description: copy.metadataDescription, images: [image] },
  };
}

export default async function AddVocalsToMusicPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const formCopy = getAddVocalsCopy(locale);
  const seo = getAddVocalsSeoCopy(locale);
  const canonical = buildCanonical(locale, "/add-vocals-to-music");
  const jsonLd = [
    { "@context": "https://schema.org", "@type": "WebApplication", name: seo.heroTitle, description: seo.metadataDescription, url: canonical, applicationCategory: "MultimediaApplication", operatingSystem: "Web", offers: { "@type": "Offer", category: "Credit-based access" } },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: seo.faqs.map((item) => ({ "@type": "Question", name: item.question, acceptedAnswer: { "@type": "Answer", text: item.answer } })) },
  ];
  return <main className="producer-dark-page flex-1 bg-[#0f0e0d] text-stone-100">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    <section id="add-vocals-workspace" className="px-3 py-10 sm:px-5 lg:px-8 lg:py-16"><div className="mx-auto max-w-[1500px]">
      <div className="mb-8 text-center"><span className="inline-flex rounded-2xl bg-[#ff9f0a]/15 p-3 text-[#ff9f0a]"><span aria-hidden="true">♪</span></span><h1 className="mx-auto mt-5 max-w-5xl text-3xl font-black leading-tight sm:text-5xl lg:text-6xl">{seo.heroTitle}</h1><p className="mx-auto mt-4 max-w-3xl text-base leading-7 text-white/60 sm:text-xl">{seo.heroDescription}</p></div>
      <AddVocalsForm copy={formCopy} />
    </div></section>
    <AddVocalsSeoContent copy={seo} relatedTools={<RelatedMusicTools currentHref="/add-vocals-to-music" />} />
  
      <PricingI18n />
    </main>;
}
