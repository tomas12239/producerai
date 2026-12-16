import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link } from "@/i18n/routing";
import { getTranslations } from "next-intl/server";
import { buildCanonical, buildHreflang, getOpenGraphLocale } from "@/lib/seo";
import { getLandingPage } from "@/services/page";
import ShowcaseGallery from "@/components/blocks/showcase-gallery";
import { resolveShowcaseArtwork } from "@/lib/showcase-media";


export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "showcase" });
  
  const canonicalUrl = buildCanonical(locale, 'showcase');
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://www.producerai.art';
  
  return {
    title: t('title'),
    description: t('description'),
    metadataBase: new URL(baseUrl),
    alternates: {
      canonical: canonicalUrl,
      languages: buildHreflang('showcase'),
    },
    openGraph: {
      title: t('title'),
      description: t('description'),
      url: canonicalUrl,
      siteName: 'Producer AI',
      locale: getOpenGraphLocale(locale),
      type: 'website',
      images: [
        {
          url: `${baseUrl}/imgs/music/1.jpeg`,
          width: 1024,
          height: 1024,
          alt: `${t('gallery_title')} - Producer AI`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: t('title'),
      description: t('description'),
      images: [`${baseUrl}/imgs/music/1.jpeg`],
    },
  };
}

export default async function ShowcasePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "showcase" });
  const allT = await getTranslations({ locale });
  
  // Get landing page data which contains showcase_page (like how tools pages work)
  const landingPage = await getLandingPage(locale);
  const showcasePageData = (landingPage as any).showcase_page;
  
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://www.producerai.art';

  // Structured data for the showcase gallery
  const showcaseStructuredData = {
    "@context": "https://schema.org",
    "@type": "ImageGallery",
    "name": t('gallery_title'),
    "description": t('gallery_description'),
    "url": buildCanonical(locale, 'showcase'),
    "image": (showcasePageData?.examples || []).map((item: any, idx: number) => ({
      "@type": "ImageObject",
      "name": item.title,
      "description": item.description,
      "url": `${baseUrl}${resolveShowcaseArtwork(item.image, idx)}`,
      "caption": item.prompt,
      "keywords": [item.category, t("gallery_title"), "Producer AI"],
      "creator": {
        "@type": "Organization",
        "name": "Producer AI"
      },
      "creditText": "Producer AI",
      "copyrightNotice": "Generated with Producer AI",
      "license": `${baseUrl}/commercial-license`,
      "acquireLicensePage": `${baseUrl}/commercial-license`
    })),
    "publisher": {
      "@type": "Organization",
      "name": "Producer AI",
      "url": baseUrl,
      "logo": {
        "@type": "ImageObject",
        "url": `${baseUrl}/logo.svg`
      }
    }
  };

  // Breadcrumb structured data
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
        "name": t("subtitle"),
        "item": buildCanonical(locale, 'showcase')
      }
    ]
  };

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* 美丽的渐变背景层 */}
      <div className="absolute inset-0 hero-gradient opacity-90"></div>
      <div className="absolute inset-0 bg-gradient-to-br from-lime-200/5 via-transparent to-yellow-200/5"></div>
      
      {/* 动态背景装饰 - 暖黑风格 */}
      <div className="absolute top-0 left-1/4 w-72 h-72 bg-gradient-to-r from-lime-200/10 to-yellow-100/10 rounded-full blur-3xl animate-pulse"></div>
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-gradient-to-r from-lime-100/8 to-yellow-100/8 rounded-full blur-3xl animate-pulse delay-1000"></div>
      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-gradient-to-r from-yellow-100/6 to-lime-100/6 rounded-full blur-2xl animate-bounce"></div>
      
      {/* Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(showcaseStructuredData)
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />

      {/* Header Section */}
      <section className="relative py-20 px-4 z-10">
        <div className="max-w-6xl mx-auto text-center">
          <Badge variant="outline" className="mb-4 bg-card/80 border-lime-400/30 text-lime-200 backdrop-blur-sm">
            {t('subtitle')}
          </Badge>
          <h1 className="mb-6 break-words bg-gradient-to-r from-lime-400 via-yellow-400 to-lime-400 bg-clip-text text-4xl font-bold text-balance text-transparent drop-shadow-sm [overflow-wrap:anywhere] md:text-6xl">
            {t('gallery_title')}
          </h1>
          <p className="mx-auto mb-8 max-w-3xl break-words text-xl text-muted-foreground [overflow-wrap:anywhere]">
            {t('gallery_description')}
          </p>
          <div className="flex justify-center">
            <Link href={"/" as any} className="flex items-center gap-2">
              <Button size="lg" className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg hover:shadow-xl transition-all duration-300">
                <span>{t('cta.try_now')}</span>
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Interactive Gallery Component */}
      <ShowcaseGallery showcaseData={showcasePageData} />

      {/* CTA Section */}
      <section className="py-20 px-4 relative z-10">
        <div className="max-w-4xl mx-auto text-center">
          <div className="bg-gradient-to-r from-lime-500/20 to-yellow-500/20 border border-lime-400/30 rounded-3xl p-12 backdrop-blur-sm shadow-xl">
            <h2 className="mb-4 break-words text-3xl font-bold text-balance text-foreground [overflow-wrap:anywhere] md:text-4xl">
              {t('ready_section.title')}
            </h2>
            <p className="mb-8 break-words text-xl text-muted-foreground [overflow-wrap:anywhere]">
              {t('ready_section.description')}
            </p>
            <Link href={"/" as any}>
              <Button 
                size="lg" 
                className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold px-8 py-3 shadow-lg hover:shadow-xl transition-all duration-300"
              >
                <span>{t('ready_section.button')}</span>
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
