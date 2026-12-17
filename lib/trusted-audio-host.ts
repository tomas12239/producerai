/**
 * Strict SSRF-safe allowlist for trusted external AI music audio hosts used by
 * Studio Handoff & same-origin inline audio proxy fallback.
 * Pure TypeScript (no path aliases) so it can be unit-tested directly in Node.
 */

const TRUSTED_AUDIO_HOST_SUFFIXES = [
  ".r2.dev",
  ".runware.ai",
  ".kie.ai",
  ".aiquickdraw.com",
  ".suno.ai",
  ".suno.com",
  ".replicate.delivery",
];

const TRUSTED_AUDIO_EXACT_HOSTS = new Set([
  "runware.ai",
  "kie.ai",
  "aiquickdraw.com",
  "suno.ai",
  "suno.com",
  "replicate.delivery",
]);

function isIpLiteral(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(lower)) return true;
  if (lower.includes(":") || lower.startsWith("[")) return true;
  return false;
}

export function isTrustedExternalAudioUrl(
  rawUrl?: string | null,
  storageDomain?: string | null,
): boolean {
  if (!rawUrl || typeof rawUrl !== "string") return false;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048) return false;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }

  if (parsed.protocol !== "https:") return false;
  if (parsed.username || parsed.password) return false;
  if (parsed.port && parsed.port !== "443") return false;

  const host = parsed.hostname.toLowerCase();
  if (!host || host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) {
    return false;
  }
  if (isIpLiteral(host)) return false;

  if (storageDomain) {
    try {
      const storageParsed = new URL(storageDomain);
      if (
        storageParsed.protocol === "https:" &&
        storageParsed.hostname.toLowerCase() === host
      ) {
        return true;
      }
    } catch {
      // Ignore malformed storage domain env
    }
  }

  if (TRUSTED_AUDIO_EXACT_HOSTS.has(host)) {
    return true;
  }

  return TRUSTED_AUDIO_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix));
}

export function isAllowedProxiedAudioContentType(contentType?: string | null): boolean {
  if (!contentType) return true;
  const normalized = contentType.split(";")[0].trim().toLowerCase();
  return (
    normalized.startsWith("audio/") ||
    normalized === "application/octet-stream" ||
    normalized === "video/mp4"
  );
}
