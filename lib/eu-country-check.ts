/**
 * GDPR/欧洲 Cookie 弹窗国家范围：
 * - EU 27
 * - EEA 非 EU：IS, LI, NO
 * - 额外常见欧洲合规范围：GB, CH
 *
 * 国家码来自 Cloudflare `CF-IPCountry`（ISO 3166-1 alpha-2）。
 */
const GDPR_APPLICABLE_COUNTRIES = new Set<string>([
  // EU-27
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR",
  "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK",
  "SI", "ES", "SE",
  // EEA non-EU
  "IS", "LI", "NO",
  // Common additional European GDPR-aligned jurisdictions
  "GB", "CH",
]);

export function isEuropeanCountry(countryCode: string | null | undefined): boolean {
  if (!countryCode) return false;
  return GDPR_APPLICABLE_COUNTRIES.has(countryCode.toUpperCase());
}

