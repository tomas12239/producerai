const PAYPAL_LOCALES: Record<string, string> = {
  de: "de_DE",
  en: "en_US",
  es: "es_ES",
  ko: "ko_KR",
  nl: "nl_NL",
  pt: "pt_BR",
  th: "th_TH",
};

export function getPayPalLocale(locale?: string) {
  const language = locale?.toLowerCase().split(/[-_]/)[0] || "en";
  return PAYPAL_LOCALES[language] || "en_US";
}
