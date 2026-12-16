import { Link } from "@/i18n/routing";
import { buildCanonical, buildHreflang, getOpenGraphLocale } from "@/lib/seo";
import { HomeIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about_page" });
  const canonical = buildCanonical(locale, "about");
  const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL || "https://www.producerai.art").replace(/\/+$/, "");

  return {
    title: t("title"),
    description: t("metadata_description"),
    alternates: {
      canonical,
      languages: buildHreflang("about"),
    },
    openGraph: {
      title: t("title"),
      description: t("metadata_description"),
      url: canonical,
      siteName: "Producer AI",
      locale: getOpenGraphLocale(locale),
      type: "website" as const,
      images: [
        {
          url: `${baseUrl}/og-about.jpg`,
          width: 1200,
          height: 630,
          alt: t("title"),
        },
      ],
    },
    twitter: {
      card: "summary_large_image" as const,
      title: t("title"),
      description: t("metadata_description"),
      images: [`${baseUrl}/og-about.jpg`],
    },
  };
}

export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about_page" });

  return (
    <div className="min-h-screen bg-[#0f0e0d] text-stone-100">
      <Link
        href="/"
        className="inline-flex items-center gap-2 px-8 py-8 text-sm text-stone-400 transition-colors hover:text-stone-200"
      >
        <HomeIcon className="h-5 w-5" />
        {t("back_home")}
      </Link>

      <article className="prose prose-invert mx-auto max-w-3xl px-6 pb-16 prose-headings:font-bold prose-headings:text-stone-100 prose-p:leading-relaxed prose-p:text-stone-300 prose-a:text-amber-400 prose-strong:text-stone-100 hover:prose-a:text-amber-300">
        <h1>{t("title")}</h1>

        <h2>{t("mission.title")}</h2>
        <p>{t("mission.paragraph_1")}</p>
        <p>{t("mission.paragraph_2")}</p>

        <h2>{t("what_we_do.title")}</h2>
        <p>{t("what_we_do.intro")}</p>
        <ul>
          <li>
            <strong>{t("what_we_do.generate_title")}</strong>{" "}
            {t("what_we_do.generate_text")}
          </li>
          <li>
            <strong>{t("what_we_do.tags_title")}</strong>{" "}
            {t("what_we_do.tags_text")}
          </li>
          <li>
            <strong>{t("what_we_do.extend_title")}</strong>{" "}
            {t("what_we_do.extend_text")}
          </li>
          <li>
            <strong>{t("what_we_do.stems_title")}</strong>{" "}
            {t("what_we_do.stems_text")}
          </li>
        </ul>
        <p>{t("what_we_do.rights")}</p>

        <h2>{t("why.title")}</h2>
        <p>{t("why.text")}</p>

        <h2>{t("values.title")}</h2>
        <ul>
          <li>
            <strong>{t("values.accessibility_title")}</strong>:{" "}
            {t("values.accessibility_text")}
          </li>
          <li>
            <strong>{t("values.quality_title")}</strong>:{" "}
            {t("values.quality_text")}
          </li>
          <li>
            <strong>{t("values.rights_title")}</strong>:{" "}
            {t("values.rights_text")}
          </li>
          <li>
            <strong>{t("values.improvement_title")}</strong>:{" "}
            {t("values.improvement_text")}
          </li>
        </ul>

        <h2>{t("contact.title")}</h2>
        <p>
          {t("contact.text")}{" "}
          <a href="mailto:support@producerai.art">support@producerai.art</a>.
        </p>
      </article>
    </div>
  );
}
