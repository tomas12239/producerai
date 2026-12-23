import { Link } from "@/i18n/routing";
import PricingI18n from "@/components/blocks/pricing-i18n";
import { buildCanonical, buildHreflang, getOpenGraphLocale } from "@/lib/seo";
import { ArrowRight, CreditCard, HomeIcon, Sparkles } from "lucide-react";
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
  const footerT = await getTranslations({ locale, namespace: "footer" });

  return (
    <div className="producer-dark-page min-h-screen bg-[#0f0e0d] text-stone-100">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-6 pt-8 pb-4">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-stone-400 transition-colors hover:text-stone-200"
        >
          <HomeIcon className="h-4 w-4" />
          <span>{t("back_home")}</span>
        </Link>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-400 px-4 text-sm font-black text-slate-950 transition hover:brightness-110"
          >
            <Sparkles className="h-4 w-4" />
            <span>Create Song</span>
          </Link>
          <Link
            href="/pricing"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-400/10 px-4 text-sm font-bold text-amber-200 transition hover:border-amber-400 hover:bg-amber-400/20"
          >
            <CreditCard className="h-4 w-4" />
            <span>{footerT("pricing")}</span>
          </Link>
        </div>
      </div>

      <article className="mx-auto max-w-4xl space-y-6 px-6 py-8 [&_h1]:text-3xl [&_h1]:font-black [&_h1]:tracking-tight [&_h1]:text-stone-100 sm:[&_h1]:text-4xl [&_h2]:pt-4 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-stone-100 [&_p]:leading-7 [&_p]:text-stone-300 [&_ul]:list-disc [&_ul]:space-y-2.5 [&_ul]:pl-6 [&_ul]:text-stone-300 [&_a]:text-amber-400 [&_strong]:text-stone-100 hover:[&_a]:text-amber-300">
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

        <div className="mt-8 rounded-2xl border border-amber-500/30 bg-gradient-to-br from-[#221912] to-[#140f0c] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              <Link href="/tools/producer-tag-generator" className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-stone-200 hover:border-amber-400/60 hover:text-white"><span>AI Producer Tag Generator</span></Link>
              <Link href="/ai-music-extender" className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-stone-200 hover:border-amber-400/60 hover:text-white"><span>AI Music Extender</span></Link>
              <Link href="/ai-stem-splitter" className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-stone-200 hover:border-amber-400/60 hover:text-white"><span>AI Stem Splitter</span></Link>
              <Link href="/tools" className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-amber-300 hover:border-amber-400/60"><span>All AI Music Tools</span></Link>
            </div>
            <Link
              href="/"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#ff9f0a] px-4 text-sm font-black !text-stone-950 hover:bg-[#ffb239]"
            >
              <span>Create Song</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </article>

      <div className="border-t border-white/10">
        <PricingI18n />
      </div>
    </div>
  );
}
