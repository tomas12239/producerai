import type { User, UserAttribution } from "@/types/user";

export const FIRST_TOUCH_ATTRIBUTION_KEY = "first_touch_attribution";
export const LEGACY_UTM_COOKIE_NAME = "utm_params_first";
const LEGACY_UTM_SOURCE_COOKIE_NAME = "utm_source_first";
const ATTRIBUTION_COOKIE_DAYS = 90;

const UTM_FIELDS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
] as const;

const ATTRIBUTION_FIELDS = [
  "acquisition_source",
  ...UTM_FIELDS,
  "gclid",
  "first_landing_page",
  "first_landing_path",
  "first_referrer",
  "first_referrer_domain",
  "first_seen_at",
] as const;

const FIELD_LIMITS: Record<(typeof ATTRIBUTION_FIELDS)[number], number> = {
  acquisition_source: 50,
  utm_source: 255,
  utm_medium: 255,
  utm_campaign: 255,
  utm_term: 500,
  utm_content: 255,
  gclid: 255,
  first_landing_page: 2000,
  first_landing_path: 500,
  first_referrer: 2000,
  first_referrer_domain: 255,
  first_seen_at: 64,
};

const ACQUISITION_SOURCES = [
  "google",
  "bing",
  "yahoo",
  "duckduckgo",
  "baidu",
  "yandex",
  "naver",
  "ecosia",
  "sogou",
  "qwant",
  "brave",
  "aol",
  "ask",
  "seznam",
  "other_search",
  "direct",
  "referral",
  "utm",
  "unknown",
] as const;

type AcquisitionSource = (typeof ACQUISITION_SOURCES)[number];

function cleanText(value: unknown, maxLength: number) {
  if (typeof value !== "string") return undefined;
  const cleaned = value.replace(/[\u0000-\u001F\u007F]/g, "").trim();
  return cleaned ? cleaned.slice(0, maxLength) : undefined;
}

function cleanAcquisitionSource(value: unknown) {
  const cleaned = cleanText(value, FIELD_LIMITS.acquisition_source)?.toLowerCase();
  if (!cleaned) return undefined;
  return (ACQUISITION_SOURCES as readonly string[]).includes(cleaned)
    ? (cleaned as AcquisitionSource)
    : undefined;
}

function cleanIsoDate(value: unknown) {
  const cleaned = cleanText(value, FIELD_LIMITS.first_seen_at);
  if (!cleaned) return undefined;
  const parsed = new Date(cleaned);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
}

export function sanitizeFirstTouchAttribution(input: unknown): UserAttribution {
  if (!input || typeof input !== "object") return {};
  const value = input as Record<string, unknown>;
  const result: UserAttribution = {};

  for (const field of ATTRIBUTION_FIELDS) {
    const cleaned =
      field === "first_seen_at"
        ? cleanIsoDate(value[field])
        : field === "acquisition_source"
          ? cleanAcquisitionSource(value[field])
        : cleanText(value[field], FIELD_LIMITS[field]);
    if (cleaned) result[field] = cleaned;
  }
  return enrichAcquisitionSource(result);
}

function readCookie(cookieHeader: string, name: string) {
  const prefix = `${name}=`;
  const entry = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));
  if (!entry) return undefined;
  try {
    return decodeURIComponent(entry.slice(prefix.length));
  } catch {
    return undefined;
  }
}

function parseJsonAttribution(raw?: string) {
  if (!raw) return {};
  try {
    return sanitizeFirstTouchAttribution(JSON.parse(raw));
  } catch {
    return {};
  }
}

export function getFirstTouchAttributionFromCookieHeader(cookieHeader: string) {
  return parseJsonAttribution(
    readCookie(cookieHeader, FIRST_TOUCH_ATTRIBUTION_KEY)
  );
}

export function getLegacyUtmAttributionFromCookieHeader(cookieHeader: string) {
  const jsonAttribution = parseJsonAttribution(
    readCookie(cookieHeader, LEGACY_UTM_COOKIE_NAME)
  );
  if (Object.keys(jsonAttribution).length > 0) return jsonAttribution;

  const legacySource = cleanText(
    readCookie(cookieHeader, LEGACY_UTM_SOURCE_COOKIE_NAME),
    FIELD_LIMITS.utm_source
  );
  return legacySource ? { utm_source: legacySource } : {};
}

export function mergeFirstTouchAttribution(
  ...sources: Array<UserAttribution | undefined>
): UserAttribution {
  const result: UserAttribution = {};
  for (const field of ATTRIBUTION_FIELDS) {
    for (const source of sources) {
      const value = source?.[field];
      if (value) {
        result[field] = value;
        break;
      }
    }
  }
  return enrichAcquisitionSource(result);
}

export function resolveOrderUtmAttribution(
  cookieHeader: string,
  user?: Pick<
    User,
    | "acquisition_source"
    | "utm_source"
    | "utm_medium"
    | "utm_campaign"
    | "utm_term"
    | "utm_content"
    | "gclid"
    | "first_referrer_domain"
  >
) {
  const cookieAttribution = mergeFirstTouchAttribution(
    getFirstTouchAttributionFromCookieHeader(cookieHeader),
    getLegacyUtmAttributionFromCookieHeader(cookieHeader)
  );
  const result: UserAttribution = {};
  for (const field of UTM_FIELDS) {
    const value = user?.[field] || cookieAttribution[field];
    if (value) result[field] = value;
  }
  const acquisitionEvidence = {
    ...cookieAttribution,
    ...result,
    gclid: user?.gclid || cookieAttribution.gclid,
    first_referrer_domain:
      user?.first_referrer_domain || cookieAttribution.first_referrer_domain,
  };
  const hasAcquisitionEvidence = Boolean(
    acquisitionEvidence.gclid ||
      acquisitionEvidence.utm_source ||
      acquisitionEvidence.first_referrer_domain
  );
  const acquisition_source = hasAcquisitionEvidence
    ? resolveAcquisitionSource(acquisitionEvidence)
    : user?.acquisition_source || cookieAttribution.acquisition_source;
  if (acquisition_source) result.acquisition_source = acquisition_source;
  return result;
}

function normalizeSource(value?: string) {
  return value?.trim().toLowerCase().replace(/[^a-z0-9]+/g, "") || "";
}

function normalizeDomain(value?: string) {
  return value?.trim().toLowerCase().replace(/^www\./, "") || "";
}

function getSearchEngineFromSource(value?: string): AcquisitionSource | undefined {
  const source = normalizeSource(value);
  if (!source) return undefined;
  if (source.includes("google") || source.includes("adwords")) return "google";
  if (source.includes("bing") || source.includes("microsoft") || source.includes("msads")) return "bing";
  if (source.includes("yahoo")) return "yahoo";
  if (source.includes("duckduckgo") || source === "ddg") return "duckduckgo";
  if (source.includes("baidu")) return "baidu";
  if (source.includes("yandex")) return "yandex";
  if (source.includes("naver")) return "naver";
  if (source.includes("ecosia")) return "ecosia";
  if (source.includes("sogou")) return "sogou";
  if (source.includes("qwant")) return "qwant";
  if (source.includes("brave")) return "brave";
  if (source.includes("aol")) return "aol";
  if (source.includes("ask")) return "ask";
  if (source.includes("seznam")) return "seznam";
  return undefined;
}

function getSearchEngineFromDomain(value?: string): AcquisitionSource | undefined {
  const domain = normalizeDomain(value);
  if (!domain) return undefined;
  if (domain === "google.com" || /^(.+\.)?google\.[a-z.]+$/.test(domain)) return "google";
  if (domain === "bing.com" || domain.endsWith(".bing.com")) return "bing";
  if (domain === "yahoo.com" || domain.endsWith(".yahoo.com") || domain.endsWith(".search.yahoo.com")) return "yahoo";
  if (domain === "duckduckgo.com" || domain.endsWith(".duckduckgo.com")) return "duckduckgo";
  if (domain === "baidu.com" || domain.endsWith(".baidu.com")) return "baidu";
  if (domain === "yandex.com" || domain.endsWith(".yandex.com") || /^(.+\.)?yandex\.[a-z.]+$/.test(domain)) return "yandex";
  if (domain === "naver.com" || domain.endsWith(".naver.com")) return "naver";
  if (domain === "ecosia.org" || domain.endsWith(".ecosia.org")) return "ecosia";
  if (domain === "sogou.com" || domain.endsWith(".sogou.com")) return "sogou";
  if (domain === "qwant.com" || domain.endsWith(".qwant.com")) return "qwant";
  if (domain === "search.brave.com" || domain.endsWith(".search.brave.com")) return "brave";
  if (domain === "aol.com" || domain.endsWith(".aol.com")) return "aol";
  if (domain === "ask.com" || domain.endsWith(".ask.com")) return "ask";
  if (domain === "seznam.cz" || domain.endsWith(".seznam.cz")) return "seznam";
  return undefined;
}

export function resolveAcquisitionSource(
  attribution: Pick<
    UserAttribution,
    "utm_source" | "gclid" | "first_referrer_domain"
  >
): AcquisitionSource {
  if (attribution.gclid) return "google";

  const utmSource = normalizeSource(attribution.utm_source);
  if (utmSource) {
    return getSearchEngineFromSource(attribution.utm_source) || "utm";
  }

  const referrerDomain = normalizeDomain(attribution.first_referrer_domain);
  if (referrerDomain) {
    return getSearchEngineFromDomain(referrerDomain) || "referral";
  }

  return "direct";
}

export function enrichAcquisitionSource(
  attribution: UserAttribution
): UserAttribution {
  return {
    ...attribution,
    acquisition_source: resolveAcquisitionSource(attribution),
  };
}

function buildSafeLandingUrl(url: URL) {
  const safeUrl = new URL(url.origin);
  safeUrl.pathname = url.pathname;
  for (const field of [...UTM_FIELDS, "gclid"] as const) {
    const value = cleanText(url.searchParams.get(field), FIELD_LIMITS[field]);
    if (value) safeUrl.searchParams.set(field, value);
  }
  return safeUrl.toString();
}

function buildSafeLandingPath(url: URL) {
  const safeUrl = new URL(buildSafeLandingUrl(url));
  return `${safeUrl.pathname}${safeUrl.search}`.slice(
    0,
    FIELD_LIMITS.first_landing_path
  );
}

function buildSafeReferrer(referrer: string) {
  if (!referrer) return {};
  try {
    const url = new URL(referrer);
    return {
      first_referrer: `${url.origin}${url.pathname}`.slice(
        0,
        FIELD_LIMITS.first_referrer
      ),
      first_referrer_domain: url.hostname.slice(
        0,
        FIELD_LIMITS.first_referrer_domain
      ),
    };
  } catch {
    return {};
  }
}

function writeBrowserCookie(name: string, value: string) {
  const expires = new Date(
    Date.now() + ATTRIBUTION_COOKIE_DAYS * 24 * 60 * 60 * 1000
  ).toUTCString();
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${name}=${encodeURIComponent(
    value
  )}; Path=/; SameSite=Lax; Expires=${expires}${secure}`;
}

function persistBrowserAttribution(attribution: UserAttribution) {
  const serialized = JSON.stringify(attribution);
  window.localStorage.setItem(FIRST_TOUCH_ATTRIBUTION_KEY, serialized);
  writeBrowserCookie(FIRST_TOUCH_ATTRIBUTION_KEY, serialized);

  const legacyUtm: UserAttribution = {};
  for (const field of UTM_FIELDS) {
    if (attribution[field]) legacyUtm[field] = attribution[field];
  }
  if (Object.keys(legacyUtm).length > 0) {
    writeBrowserCookie(LEGACY_UTM_COOKIE_NAME, JSON.stringify(legacyUtm));
  }
}

export function captureFirstTouchAttribution() {
  if (typeof window === "undefined") return undefined;

  const stored = parseJsonAttribution(
    window.localStorage.getItem(FIRST_TOUCH_ATTRIBUTION_KEY) || undefined
  );
  if (Object.keys(stored).length > 0) {
    persistBrowserAttribution(stored);
    return stored;
  }

  const cookieAttribution = getFirstTouchAttributionFromCookieHeader(
    document.cookie
  );
  if (Object.keys(cookieAttribution).length > 0) {
    persistBrowserAttribution(cookieAttribution);
    return cookieAttribution;
  }

  const url = new URL(window.location.href);
  const legacyUtm = getLegacyUtmAttributionFromCookieHeader(document.cookie);
  const currentUtm: UserAttribution = {};
  for (const field of UTM_FIELDS) {
    const value = cleanText(url.searchParams.get(field), FIELD_LIMITS[field]);
    if (value) currentUtm[field] = value;
  }

  const attribution = mergeFirstTouchAttribution(
    legacyUtm,
    sanitizeFirstTouchAttribution({
      ...currentUtm,
      gclid: cleanText(url.searchParams.get("gclid"), FIELD_LIMITS.gclid),
      first_landing_page: buildSafeLandingUrl(url),
      first_landing_path: buildSafeLandingPath(url),
      ...buildSafeReferrer(document.referrer),
      first_seen_at: new Date().toISOString(),
    })
  );

  persistBrowserAttribution(attribution);
  return attribution;
}
