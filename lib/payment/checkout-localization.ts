export type StripeAdaptiveCountry =
  | "IN" | "BR" | "ID" | "NL" | "BE" | "AT" | "PL" | "PT"
  | "KR" | "PH" | "MY" | "HK";

const STRIPE_ADAPTIVE_COUNTRIES = new Set<StripeAdaptiveCountry>([
  "IN", "BR", "ID", "NL", "BE", "AT", "PL", "PT", "KR", "PH", "MY", "HK",
]);

export function normalizeCheckoutCountry(value?: string | null) {
  const normalized = value?.trim().toUpperCase();
  return normalized && /^[A-Z]{2}$/.test(normalized) && normalized !== "XX"
    ? normalized
    : undefined;
}

export function resolveCheckoutCountry(
  headers: Headers,
  storedCountry?: string | null,
) {
  return (
    normalizeCheckoutCountry(headers.get("cf-ipcountry")) ||
    normalizeCheckoutCountry(headers.get("x-vercel-ip-country")) ||
    normalizeCheckoutCountry(storedCountry)
  );
}

export function usesStripeAdaptivePricing(country?: string | null) {
  const normalized = normalizeCheckoutCountry(country);
  return Boolean(
    normalized && STRIPE_ADAPTIVE_COUNTRIES.has(normalized as StripeAdaptiveCountry),
  );
}
