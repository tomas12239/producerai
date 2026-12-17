import PricingI18n from "@/components/blocks/pricing-i18n";
import PricingOfferBanner from "@/components/blocks/pricing-offer-banner";
import PricingPaymentMethods from "@/components/blocks/pricing-payment-methods";
import PricingFAQ from "@/components/blocks/pricing-faq";
import { getTranslations } from "next-intl/server";
import { buildCanonical, buildHreflang, getOpenGraphLocale } from "@/lib/seo";


export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "pricing" });
  
  // Construct canonical URL for pricing page
  const canonicalUrl = buildCanonical(locale, 'pricing');
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://www.producerai.art';
  const metadataTitle = locale === "en" ? `${t("title")} - Producer AI` : t("title");
  
  return {
    title: metadataTitle,
    description: t('description'),
    metadataBase: new URL(process.env.NEXT_PUBLIC_BASE_URL || 'https://www.producerai.art'),
    alternates: {
      canonical: canonicalUrl,
      languages: buildHreflang('pricing'),
    },
    openGraph: {
      title: metadataTitle,
      description: t('description'),
      url: canonicalUrl,
      siteName: 'Producer AI',
      locale: getOpenGraphLocale(locale),
      type: 'website',
      images: [
        {
          url: `${baseUrl}/og-pricing.jpg`,
          width: 1200,
          height: 630,
          alt: metadataTitle,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: metadataTitle,
      description: t('description'),
      images: [`${baseUrl}/og-pricing.jpg`],
    },
  };
}

export default async function PricingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "pricing" });
  const allT = await getTranslations({ locale });
  const canonicalUrl = buildCanonical(locale, "pricing");

  // Structured data for pricing plans (SoftwareApplication avoids false Product review/aggregateRating warnings)
  const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL || 'https://www.producerai.art').replace(/\/+$/, "");
  const pricingStructuredData = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Producer AI",
    "applicationCategory": "MultimediaApplication",
    "operatingSystem": "Web",
    "description": t("description"),
    "url": canonicalUrl,
    "inLanguage": locale,
    "image": `${baseUrl}/og-pricing.jpg`,
    "offers": {
      "@type": "AggregateOffer",
      "url": canonicalUrl,
      "priceCurrency": "USD",
      "lowPrice": "0",
      "highPrice": "800",
      "offerCount": "10"
    }
  };

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": allT("sidebar.home"),
        "item": buildCanonical(locale)
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": t("eyebrow"),
        "item": buildCanonical(locale, 'pricing')
      }
    ]
  };

  // FAQ Structured Data for SEO
  const faqQuestions = allT.raw("pricing_faq.questions") as Array<{
    question: string;
    answer: string;
  }>;
  const faqStructuredData = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": faqQuestions.map((item) => ({
        "@type": "Question",
        "name": item.question,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": item.answer
        }
      }))
  };

  return (
    <div className="relative min-h-screen bg-background overflow-hidden">
      <div className="absolute inset-0 hero-gradient opacity-90"></div>
      <div className="absolute inset-0 bg-gradient-to-b from-lime-200/5 via-transparent to-yellow-200/5"></div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(pricingStructuredData)
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqStructuredData) }}
      />
      <div className="relative z-10 pt-2 md:pt-3">
        <PricingI18n headingAs="h1" />
        <PricingOfferBanner />
        <PricingPaymentMethods />
        <PricingFAQ />
      </div>
    </div>
  );
}
