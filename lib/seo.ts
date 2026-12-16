import type { Metadata } from "next";

import { locales, type Locale } from "@/i18n/locale";

export const BASE_URL = (
  process.env.NEXT_PUBLIC_BASE_URL || "https://www.producerai.art"
).replace(/\/+$/, "");

// SEO constants for better search engine optimization
export const SITE_NAME = "producer ai";
export const SITE_DESCRIPTION = "Premier AI-powered music generation platform that transforms your text descriptions into stunning songs using cutting-edge artificial intelligence technology";
export const SITE_KEYWORDS = "AI music generator, AI song maker, text to music, AI music creation, song generator, free music maker, royalty-free music, AI composer, producer ai";
export const SITE_AUTHOR = "producer ai Team";
export const SITE_OG_IMAGE = `${BASE_URL}/og-image.jpg`;
export const SITE_TWITTER_HANDLE = "@produceraiart";

const OPEN_GRAPH_LOCALES: Record<Locale, string> = {
  en: "en_US",
  "pt-BR": "pt_BR",
  nl: "nl_NL",
  ko: "ko_KR",
  de: "de_DE",
  th: "th_TH",
  es: "es_ES",
  fr: "fr_FR",
  it: "it_IT",
  ja: "ja_JP",
  ar: "ar_SA",
};

export const noIndexMetadata: Metadata = {
  alternates: {
    canonical: null,
  },
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export function getOpenGraphLocale(locale: string): string {
  return OPEN_GRAPH_LOCALES[locale as Locale] || OPEN_GRAPH_LOCALES.en;
}

/**
 * Build the full canonical URL for a given locale and path.
 * @param locale       Current locale, e.g. 'en'
 * @param pathname     Path part beginning with '/', e.g. '/pricing'. Default '' for root.
 */
export function buildCanonical(locale: string, pathname: string = ""): string {
  const cleanPath = pathname.replace(/^\/+|\/+$/g, "");
  if (locale === "en" && !cleanPath) {
    return `${BASE_URL}/`;
  }
  let url = BASE_URL;
  if (locale !== "en") url += `/${locale}`;
  if (cleanPath) url += `/${cleanPath}`;
  return url;
}

/**
 * Build the alternates.languages object for next Metadata based on all locales.
 * @param pathname Path part beginning with '/'
 */
export function buildHreflang(pathname: string = ""): Record<string, string> {
  const cleanPath = pathname.replace(/^\/+|\/+$/g, "");
  const langs: Record<string, string> = {};

  // For each supported locale, add language-specific URL
  locales.forEach((locale) => {
    if (locale === "en") {
      langs["en"] = cleanPath ? `${BASE_URL}/${cleanPath}` : `${BASE_URL}/`;
    } else {
      langs[locale] = cleanPath ? `${BASE_URL}/${locale}/${cleanPath}` : `${BASE_URL}/${locale}`;
    }
  });

  // x-default points to base english URL
  langs["x-default"] = cleanPath ? `${BASE_URL}/${cleanPath}` : `${BASE_URL}/`;

  return langs;
}
