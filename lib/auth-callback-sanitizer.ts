const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F]/;
const AUTH_INTERNAL_PATH_RE =
  /^\/(?:(?:[a-z]{2}(?:-[A-Z]{2})?)\/)?auth(?:[/?#]|$)|^\/api\/auth(?:[/?#]|$)/i;

/**
 * Validates and normalizes a post-auth callback URL to a safe same-origin
 * relative path (`pathname + search`). Rejects control characters, backslashes,
 * protocol-relative double slashes (both before and after URL parsing),
 * cross-origin URLs, and auth-internal routes to prevent open redirects and
 * redirect loops.
 */
export function sanitizeAuthCallbackPath(
  raw: string | null | undefined,
  allowedOrigin: string,
  options: { allowAbsoluteUrl?: boolean } = {},
): string | null {
  if (!raw || typeof raw !== "string") return null;
  if (CONTROL_CHARS_RE.test(raw) || raw.includes("\\")) return null;

  const trimmed = raw.trim();
  if (!trimmed || CONTROL_CHARS_RE.test(trimmed) || trimmed.includes("\\")) {
    return null;
  }

  let normalizedOrigin: string;
  try {
    normalizedOrigin = new URL(allowedOrigin).origin;
  } catch {
    return null;
  }

  if (trimmed.startsWith("/")) {
    if (trimmed.startsWith("//")) return null;
  } else if (/^https?:\/\//i.test(trimmed)) {
    if (options.allowAbsoluteUrl === false) return null;
  } else {
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed, normalizedOrigin);
  } catch {
    return null;
  }

  if (parsed.origin !== normalizedOrigin) return null;

  const pathAndQuery = `${parsed.pathname}${parsed.search}`;
  if (
    !pathAndQuery.startsWith("/") ||
    pathAndQuery.startsWith("//") ||
    CONTROL_CHARS_RE.test(pathAndQuery) ||
    pathAndQuery.includes("\\") ||
    AUTH_INTERNAL_PATH_RE.test(pathAndQuery)
  ) {
    return null;
  }

  // Final round-trip check: ensure WHATWG URL parsing of the returned relative
  // path against normalizedOrigin stays strictly on normalizedOrigin.
  try {
    const roundTrip = new URL(pathAndQuery, normalizedOrigin);
    if (roundTrip.origin !== normalizedOrigin) return null;
  } catch {
    return null;
  }

  return pathAndQuery;
}
