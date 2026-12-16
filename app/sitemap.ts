import type { MetadataRoute } from "next";

import { locales } from "@/i18n/locale";
import {
  englishOnlyPublicRoutes,
  localizedPublicRoutes,
} from "@/i18n/public-routes";
import { buildCanonical, buildHreflang } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const localizedEntries = localizedPublicRoutes.flatMap((route) =>
    locales.map((locale) => ({
      url: buildCanonical(locale, route.path),
      lastModified: route.lastModified,
      changeFrequency: route.changeFrequency,
      priority: route.priority,
      alternates: {
        languages: buildHreflang(route.path),
      },
    }))
  );

  const englishOnlyEntries = englishOnlyPublicRoutes.map((route) => ({
    url: buildCanonical("en", route.path),
    lastModified: route.lastModified,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  const homeCount = locales.length;
  return [
    ...localizedEntries.slice(0, homeCount),
    ...englishOnlyEntries,
    ...localizedEntries.slice(homeCount),
  ];
}
