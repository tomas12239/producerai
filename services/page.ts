import { LandingPage } from "@/types/pages/landing";

export async function getLandingPage(locale: string): Promise<LandingPage> {
  try {
    switch (locale.toLowerCase()) {
      case "pt-br":
        return (await import("@/i18n/pages/landing/pt-br.json")).default as LandingPage;
      case "nl":
        return (await import("@/i18n/pages/landing/nl.json")).default as LandingPage;
      case "ko":
        return (await import("@/i18n/pages/landing/ko.json")).default as LandingPage;
      case "de":
        return (await import("@/i18n/pages/landing/de.json")).default as LandingPage;
      case "th":
        return (await import("@/i18n/pages/landing/th.json")).default as LandingPage;
      case "es":
        return (await import("@/i18n/pages/landing/es.json")).default as LandingPage;
      case "fr":
        return (await import("@/i18n/pages/landing/fr.json")).default as LandingPage;
      case "it":
        return (await import("@/i18n/pages/landing/it.json")).default as LandingPage;
      case "ja":
        return (await import("@/i18n/pages/landing/ja.json")).default as LandingPage;
      case "ar":
        return (await import("@/i18n/pages/landing/ar.json")).default as LandingPage;
      case "en":
      default:
        return (await import("@/i18n/pages/landing/en.json")).default as LandingPage;
    }
  } catch (error) {
    console.warn(`Failed to load ${locale}.json, falling back to en.json`);
    return (await import("@/i18n/pages/landing/en.json")).default as LandingPage;
  }
}
