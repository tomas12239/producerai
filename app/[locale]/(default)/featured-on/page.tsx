import { featuredItems } from "@/components/blocks/featured-in/items";
import {
  buildCanonical,
  buildHreflang,
  getOpenGraphLocale,
} from "@/lib/seo";
import { getTranslations } from "next-intl/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "featured_on_page" });
  const canonicalUrl = buildCanonical(locale, "featured-on");
  const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL || "https://www.producerai.art").replace(/\/+$/, "");

  return {
    title: t("title"),
    description: t("description"),
    alternates: {
      canonical: canonicalUrl,
      languages: buildHreflang("featured-on"),
    },
    openGraph: {
      title: t("title"),
      description: t("description"),
      url: canonicalUrl,
      siteName: "Producer AI",
      locale: getOpenGraphLocale(locale),
      type: "website",
      images: [
        {
          url: `${baseUrl}/og-featured-on.jpg`,
          width: 1200,
          height: 630,
          alt: t("title"),
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: t("title"),
      description: t("description"),
      images: [`${baseUrl}/og-featured-on.jpg`],
    },
  };
}

export default async function FeaturedOnPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "featured_on_page" });
  const canonicalUrl = buildCanonical(locale, "featured-on");
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://www.producerai.art";

  const collectionLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: t("schema_name"),
    description: t("schema_description"),
    url: canonicalUrl,
    inLanguage: locale,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: featuredItems.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: item.label,
        url: item.href,
      })),
    },
    publisher: {
      "@type": "Organization",
      name: "Producer AI",
      url: baseUrl,
      logo: `${baseUrl}/logo.svg`,
    },
  };

  return (
    <div className="min-h-screen bg-[#0f0e0d] text-stone-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionLd) }}
      />

      <section className="relative overflow-hidden px-4 py-16 sm:px-6 lg:px-8">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(127,255,25,0.1),transparent_30%),linear-gradient(180deg,#0f0e0d_0%,#14130f_100%)]" />
        <div className="relative z-10 mx-auto max-w-6xl">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-wide text-[#7fff19]">
              {t("eyebrow")}
            </p>
            <h1 className="mt-3 break-words text-balance text-4xl font-black tracking-normal text-[#f4efe7] [overflow-wrap:anywhere] sm:text-5xl">
              {t("heading")}
            </h1>
            <p className="mt-5 break-words text-base leading-7 text-stone-300 [overflow-wrap:anywhere] sm:text-lg">
              {t("intro")}
            </p>
          </div>

          <h2 className="sr-only">{t("schema_name")}</h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {featuredItems.map((item) => (
              <a
                key={`${item.label}-${item.href}`}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                title={item.title || item.label}
                className="group flex min-h-[92px] flex-col justify-between rounded-lg border border-white/10 bg-[#171411] p-4 transition-colors hover:border-[#7fff19]/50 hover:bg-[#1d1a14]"
              >
                <div className="flex min-h-7 items-center">
                  {item.imageSrc ? (
                    <img
                      src={item.imageSrc}
                      alt={item.imageAlt || item.label}
                      className={item.imageClassName || "h-[18px] w-auto"}
                      loading="lazy"
                    />
                  ) : (
                    <span className="text-sm font-semibold text-stone-100">{item.label}</span>
                  )}
                </div>
                <div className="mt-4 flex items-center justify-between gap-3">
                  <span className="truncate text-sm font-medium text-stone-200">{item.label}</span>
                  <span className="shrink-0 text-xs text-stone-500 group-hover:text-[#7fff19]">
                    {t("visit")}
                  </span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
