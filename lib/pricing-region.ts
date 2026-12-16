const ONE_TIME_DEFAULT_COUNTRY_CODES = new Set(["BR", "JP", "KR"]);
const ONE_TIME_DEFAULT_LOCALES = new Set(["pt-br", "ja", "ko"]);

export function normalizeRegionCountryCode(
  countryCode?: string | null,
): string {
  return (countryCode || "").trim().toUpperCase();
}

/**
 * Waffo local payment methods in Brazil (Pix, Boleto, PicPay), Japan (PayPay,
 * Paidy, atone), and Korea (KakaoPay, Naver Pay, Toss Pay, local cards) only
 * support one-time products. Default these regions to one-time credit packs so
 * local payment methods appear on the Waffo cashier while preserving monthly
 * Lite ($9.90) as the global default for US/EU/other markets.
 */
export function shouldDefaultToOneTimePricing(
  locale?: string | null,
  countryCode?: string | null,
): boolean {
  const normalizedCountry = normalizeRegionCountryCode(countryCode);
  if (
    normalizedCountry &&
    ONE_TIME_DEFAULT_COUNTRY_CODES.has(normalizedCountry)
  ) {
    return true;
  }
  const normalizedLocale = (locale || "").trim().toLowerCase();
  return Boolean(
    normalizedLocale && ONE_TIME_DEFAULT_LOCALES.has(normalizedLocale),
  );
}

let cachedEdgeCountryPromise: Promise<string | null> | null = null;

export function fetchEdgeCountryCodeOnce(): Promise<string | null> {
  if (typeof window === "undefined") {
    return Promise.resolve(null);
  }
  if (!cachedEdgeCountryPromise) {
    cachedEdgeCountryPromise = fetch("/api/trial-credits")
      .then((res) => {
        if (!res.ok) {
          cachedEdgeCountryPromise = null;
          return null;
        }
        return res.json();
      })
      .then((payload) => {
        const code = normalizeRegionCountryCode(payload?.data?.country_code);
        return code || null;
      })
      .catch(() => {
        cachedEdgeCountryPromise = null;
        return null;
      });
  }
  return cachedEdgeCountryPromise;
}
