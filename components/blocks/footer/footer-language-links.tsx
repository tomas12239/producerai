"use client";

import NextLink from "next/link";
import { usePathname } from "@/i18n/routing";
import { defaultLocale, localeNames, locales } from "@/i18n/locale";

const ENGLISH_ONLY_PATHS = new Set([
  "/commercial-license",
  "/tools/producer-tag-generator",
  "/tools/ai-trap-beat-generator",
  "/tools/ai-hip-hop-beat-generator",
  "/tools/ai-drill-beat-generator",
  "/tools/ai-afrobeat-generator",
  "/tools/ai-reggaeton-beat-generator",
  "/use-cases/youtube-music",
  "/guides/producer-ai-vs-suno",
]);

export default function FooterLanguageLinks() {
  const pathname = usePathname() || "/";
  const isEnglishOnly = ENGLISH_ONLY_PATHS.has(pathname);
  const normalizedPath = isEnglishOnly || pathname === "/" ? "" : pathname;

  return (
    <div className="mt-8 flex flex-wrap gap-3 border-t border-border/60 pt-6">
      {locales.map((locale) => {
        const href =
          locale === defaultLocale
            ? normalizedPath || "/"
            : `/${locale}${normalizedPath}`;
        return (
          <NextLink
            key={locale}
            href={href}
            className="rounded-md border border-border bg-muted/30 px-4 py-2 text-sm text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
          >
            {localeNames[locale] || locale}
          </NextLink>
        );
      })}
    </div>
  );
}
