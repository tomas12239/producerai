const LOW_CREDIT_LYRICS_FALLBACK_COUNTRIES = new Set<string>();

export function shouldShowLyricsFallbackForUser(user: any): boolean {
  const countryCode = user?.country_code;
  return (
    typeof countryCode === "string" &&
    LOW_CREDIT_LYRICS_FALLBACK_COUNTRIES.has(countryCode.toUpperCase())
  );
}
