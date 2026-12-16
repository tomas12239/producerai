import AIToolsIndex from "@/components/blocks/ai-tools-index";
import { AI_MUSIC_TOOL_CARDS, AI_MUSIC_TOOL_CATEGORIES } from "@/components/blocks/ai-music-tool-links/data";
import { buildCanonical, buildHreflang } from "@/lib/seo";
import { getTranslations } from "next-intl/server";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "ai_tools_index" });
  const canonicalUrl = buildCanonical(locale, "/ai-tools");
  return {
    title: t("metadata.title"),
    description: t("metadata.description"),
    alternates: { canonical: canonicalUrl, languages: buildHreflang("/ai-tools") },
    openGraph: { title: t("metadata.title"), description: t("metadata.description"), url: canonicalUrl, type: "website" },
  };
}

export default async function ToolsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "ai_tools_index" });
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "";
  const pageUrl = buildCanonical(locale, "/ai-tools");
  const itemList = AI_MUSIC_TOOL_CARDS.map((card, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: card.title,
    url: `${baseUrl}${locale === "en" ? "" : `/${locale}`}${card.href}`,
  }));
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "CollectionPage", name: t("metadata.title"), description: t("metadata.description"), url: pageUrl, mainEntity: { "@type": "ItemList", itemListElement: itemList } },
      { "@type": "ItemList", name: t("hero.title"), itemListElement: AI_MUSIC_TOOL_CATEGORIES.map((category, index) => ({ "@type": "ListItem", position: index + 1, name: t(`categories.${category}.title`) })) },
    ],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <AIToolsIndex />
    </>
  );
}
