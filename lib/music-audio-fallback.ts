/**
 * Normalize a trusted edge country header (Cloudflare cf-ipcountry) to ISO 3166-1 alpha-2.
 * Rejects malformed values, >2-char strings (preventing VARCHAR(2) DB overflow),
 * and Cloudflare synthetic codes ("XX" unknown, "T1" Tor exit).
 */
export function normalizeTrustedIsoCountryCode(
  raw?: string | null,
): string | null {
  if (!raw) return null;
  const upper = raw.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(upper)) return null;
  if (upper === "XX" || upper === "T1") return null;
  return upper;
}

/**
 * Detect whether the pricing modal was triggered from a gated MP3 download action
 * so we show a clear download-unlock header instead of a misleading "Insufficient credits" warning.
 */
export function isDownloadGatePricingContext(
  context?: Record<string, unknown> | null,
  reason?: string | null,
): boolean {
  const ctxReason = typeof context?.reason === "string" ? context.reason : "";
  const ctxSource = typeof context?.source === "string" ? context.source : "";
  const rawReason = typeof reason === "string" ? reason : "";
  const combined = `${ctxReason} ${ctxSource} ${rawReason}`.toLowerCase();
  return combined.includes("download");
}

function isTrustedR2AudioOrigin(parsed: URL): boolean {
  if (parsed.hostname.endsWith(".r2.dev")) {
    return true;
  }
  const configuredDomain = process.env.NEXT_PUBLIC_STORAGE_DOMAIN;
  if (configuredDomain) {
    try {
      return new URL(configuredDomain).origin === parsed.origin;
    } catch {
      return false;
    }
  }
  return false;
}

/**
 * When direct pub-*.r2.dev playback fails (regional ISP throttle/block or transient network error),
 * fall back once to our same-origin R2 Worker binding with inline Range streaming.
 */
export function buildSameOriginAudioFallbackUrl(
  audioUrl?: string | null,
): string | null {
  if (!audioUrl) return null;
  const trimmed = audioUrl.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/api/download-music")) return null;
  if (!/^https?:\/\//i.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    if (!isTrustedR2AudioOrigin(parsed)) {
      return null;
    }
    const key = decodeURIComponent(parsed.pathname).replace(/^\/+/, "");
    if (!key.startsWith("generated-music/") || key.includes("..") || key.includes("\\")) {
      return null;
    }
    return `/api/download-music?key=${encodeURIComponent(key)}&inline=1`;
  } catch {
    return null;
  }
}

export interface AudioFallbackRecoveryOptions {
  shouldResume: boolean;
  onResumed: () => void;
  onFailed: () => void;
}

/**
 * Guard against stale `error` events emitted by the aborted primary URL after
 * `audioEl.src = fallbackUrl; audioEl.load()` has already begun recovering.
 */
export function isStalePrimaryAudioError(audioEl: {
  dataset: Record<string, string | undefined>;
  error?: unknown;
  currentSrc?: string;
}): boolean {
  if (audioEl.dataset.fallbackRecovering !== "1") {
    return false;
  }
  if (audioEl.error === null || audioEl.error === undefined) {
    return true;
  }
  return Boolean(
    audioEl.currentSrc && !audioEl.currentSrc.includes("/api/download-music"),
  );
}

/**
 * Perform a single race-safe fallback switch to same-origin `/api/download-music?key=...&inline=1`.
 * Respects `dataset.wantPlay` if the user pauses or switches tracks while `play()` is pending.
 */
export function attemptSameOriginAudioFallback(
  audioEl: {
    dataset: Record<string, string | undefined>;
    src: string;
    load: () => void;
    play: () => Promise<void> | void;
    pause: () => void;
  },
  originalUrl: string | null | undefined,
  options: AudioFallbackRecoveryOptions,
): boolean {
  const fallbackUrl = buildSameOriginAudioFallbackUrl(originalUrl);
  if (!fallbackUrl || audioEl.dataset.fallbackTried === "1") {
    return false;
  }

  audioEl.dataset.fallbackTried = "1";
  audioEl.dataset.fallbackRecovering = "1";
  audioEl.src = fallbackUrl;
  audioEl.load();

  if (options.shouldResume) {
    void Promise.resolve(audioEl.play())
      .then(() => {
        audioEl.dataset.fallbackRecovering = "";
        if (audioEl.dataset.wantPlay !== "1") {
          audioEl.pause();
          return;
        }
        options.onResumed();
      })
      .catch(() => {
        audioEl.dataset.fallbackRecovering = "";
        audioEl.dataset.wantPlay = "";
        options.onFailed();
      });
  } else {
    audioEl.dataset.fallbackRecovering = "";
  }

  return true;
}

export function isPlayRejectionRecoverable(err: unknown): boolean {
  const name =
    err && typeof err === "object" && "name" in err
      ? String((err as { name?: unknown }).name)
      : "";
  return name !== "AbortError" && name !== "NotAllowedError";
}
