import englishMessages from "@/i18n/messages/subscription/en.json";

export type SubscriptionCopy = typeof englishMessages;

export async function getSubscriptionCopy(
  locale?: string,
): Promise<SubscriptionCopy> {
  const normalizedLocale = locale?.toLowerCase() || "en";

  try {
    switch (normalizedLocale) {
      case "pt-br":
        return (await import("@/i18n/messages/subscription/pt-br.json")).default as SubscriptionCopy;
      case "nl":
        return (await import("@/i18n/messages/subscription/nl.json")).default as SubscriptionCopy;
      case "ko":
        return (await import("@/i18n/messages/subscription/ko.json")).default as SubscriptionCopy;
      case "de":
        return (await import("@/i18n/messages/subscription/de.json")).default as SubscriptionCopy;
      case "th":
        return (await import("@/i18n/messages/subscription/th.json")).default as SubscriptionCopy;
      case "es":
        return (await import("@/i18n/messages/subscription/es.json")).default as SubscriptionCopy;
      case "fr":
        return (await import("@/i18n/messages/subscription/fr.json")).default as SubscriptionCopy;
      case "it":
        return (await import("@/i18n/messages/subscription/it.json")).default as SubscriptionCopy;
      case "ja":
        return (await import("@/i18n/messages/subscription/ja.json")).default as SubscriptionCopy;
      case "ar":
        return (await import("@/i18n/messages/subscription/ar.json")).default as SubscriptionCopy;
      case "en":
      default:
        return englishMessages;
    }
  } catch {
    return englishMessages;
  }
}
