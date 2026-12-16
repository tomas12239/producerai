export const DAILY_MUSIC_BLOCKED_COUNTRIES = new Set([
  "IN", "PK", "BD", "ID", "NP", "MM", "KH", "LA",
  "VN", "TH", "PH", "MY", "TL", "BN", "ZA",
]);

export function isDailyMusicAllowanceCountryAllowed(countryCode?: string | null) {
  const normalized = countryCode?.trim().toUpperCase();
  return !normalized || !DAILY_MUSIC_BLOCKED_COUNTRIES.has(normalized);
}
// Set to 1 to restore the daily song. Keep the SQL reservation limit in sync.
export const DAILY_MUSIC_FREE_SONGS = 0;
