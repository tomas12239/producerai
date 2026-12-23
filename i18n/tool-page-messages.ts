function isRecord(value: unknown): value is Record<string, any> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function mergeMessages(
  base: Record<string, any>,
  override: Record<string, any>,
): Record<string, any> {
  const result = { ...base };

  for (const [key, value] of Object.entries(override)) {
    result[key] =
      isRecord(value) && isRecord(result[key])
        ? mergeMessages(result[key], value)
        : value;
  }

  return result;
}

export async function loadGlobalMessages(locale: string) {
  const normalizedLocale = locale.toLowerCase();
  try {
    switch (normalizedLocale) {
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
  } catch {
    return (await import("./messages/en.json")).default;
  }
}

export async function loadToolPageMessages(toolName: string, locale: string) {
  const normalizedLocale = locale.toLowerCase();
  const globalMessages = await loadGlobalMessages(locale);
  let toolMessages;

  try {
    toolMessages = (
      await import(`./messages/tools/${toolName}/${normalizedLocale}.json`)
    ).default;
  } catch {
    toolMessages = (
      await import(`./messages/tools/${toolName}/en.json`)
    ).default;
  }

  // Always keep globalMessages.pricing as the single source of truth so stale
  // per-tool JSON pricing blocks never contradict live checkout SKUs/credits.
  const { pricing: _staleToolPricing, ...safeToolMessages } =
    toolMessages as Record<string, any>;

  return mergeMessages(globalMessages, safeToolMessages);
}
