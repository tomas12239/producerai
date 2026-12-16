// US edge country or a US browser timezone blocks site access. English and
// Chinese alone cannot identify the US, so language never blocks by itself.
export const usTimezones = new Set([
  "America/New_York", "America/Detroit", "America/Kentucky/Louisville",
  "America/Kentucky/Monticello", "America/Indiana/Indianapolis",
  "America/Indiana/Vincennes", "America/Indiana/Winamac",
  "America/Indiana/Marengo", "America/Indiana/Petersburg",
  "America/Indiana/Vevay", "America/Chicago", "America/Indiana/Knox",
  "America/Indiana/Tell_City", "America/Menominee", "America/North_Dakota/Center",
  "America/North_Dakota/New_Salem", "America/North_Dakota/Beulah",
  "America/Denver", "America/Boise", "America/Phoenix", "America/Los_Angeles",
  "America/Indianapolis", "America/Louisville", "America/Fort_Wayne",
  "America/Knox_IN", "America/Shiprock", "America/Atka",
  "America/Anchorage", "America/Juneau", "America/Sitka", "America/Metlakatla",
  "America/Yakutat", "America/Nome", "America/Adak", "Pacific/Honolulu",
  "US/Eastern", "US/Central", "US/Mountain", "US/Arizona", "US/Pacific",
  "US/Alaska", "US/Aleutian", "US/Hawaii",
]);
export type BrowserSignals = { timezone?: string; languages?: string[] };

export function accessBlockReason(country: string | null | undefined, signals: BrowserSignals = {}) {
  const normalizedCountry = country?.trim().toUpperCase() || "";
  if (normalizedCountry === "US") return "ip_country";
  if (signals.timezone && usTimezones.has(signals.timezone)) return "browser_timezone";
  return null;
}

export function parseBrowserSignals(raw: string | undefined): BrowserSignals {
  if (!raw || raw.length > 2048) return {};
  try {
    const value = JSON.parse(raw.startsWith("%") ? decodeURIComponent(raw) : raw);
    if (!value || typeof value !== "object") return {};
    return {
      timezone: typeof value.timezone === "string" ? value.timezone.slice(0, 100) : undefined,
      languages: Array.isArray(value.languages)
        ? value.languages.filter((item: unknown): item is string => typeof item === "string")
            .slice(0, 10).map((item: string) => item.slice(0, 40))
        : undefined,
    };
  } catch {
    return {};
  }
}
