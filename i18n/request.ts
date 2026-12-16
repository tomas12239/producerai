import { getRequestConfig } from "next-intl/server";
import { routing } from "./routing";

async function loadCoreMessages(locale: string) {
  switch (locale.toLowerCase()) {
    case "pt-br":
      return (await import("./messages/pt-br.json")).default;
    case "nl":
      return (await import("./messages/nl.json")).default;
    case "ko":
      return (await import("./messages/ko.json")).default;
    case "de":
      return (await import("./messages/de.json")).default;
    case "th":
      return (await import("./messages/th.json")).default;
    case "es":
      return (await import("./messages/es.json")).default;
    case "fr":
      return (await import("./messages/fr.json")).default;
    case "it":
      return (await import("./messages/it.json")).default;
    case "ja":
      return (await import("./messages/ja.json")).default;
    case "ar":
      return (await import("./messages/ar.json")).default;
    case "en":
    default:
      return (await import("./messages/en.json")).default;
  }
}

export default getRequestConfig(async ({ requestLocale }) => {
  let locale = await requestLocale;
  if (!locale || !routing.locales.includes(locale as any)) {
    locale = routing.defaultLocale;
  }

  if (!routing.locales.includes(locale as any)) {
    locale = "en";
  }

  try {
    // Load only the core locale bundle globally; each /tools/<slug> route loads
    // its own tool JSON on demand via loadToolPageMessages(), avoiding ~1-2MB of
    // unused tool translations serialized into every page's RSC flight payload.
    const globalMessages = await loadCoreMessages(locale);

    return {
      locale,
      messages: globalMessages,
    };
  } catch {
    return {
      locale: "en",
      messages: (await import("./messages/en.json")).default,
    };
  }
});
