"use client";

import { signIn } from "next-auth/react";
import { sanitizeAuthCallbackPath as sanitizeCallbackPath } from "@/lib/auth-callback-sanitizer";

const AUTH_RETURN_PATH_STORAGE_KEY = "producerai_auth_return_path_v1";
const FALLBACK_ORIGIN = "https://www.producerai.art";

let googleOAuthStartInFlight = false;
let resetListenerAttached = false;

function ensureResetListener() {
  if (resetListenerAttached || typeof window === "undefined") return;
  resetListenerAttached = true;
  window.addEventListener("pageshow", () => {
    googleOAuthStartInFlight = false;
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      googleOAuthStartInFlight = false;
    }
  });
}

export function sanitizeAuthCallbackPath(
  raw?: string | null,
  baseOrigin?: string,
): string | null {
  const hasExplicitOrigin = Boolean(baseOrigin || typeof window !== "undefined");
  const allowedOrigin =
    baseOrigin ||
    (typeof window !== "undefined" ? window.location.origin : FALLBACK_ORIGIN);
  return sanitizeCallbackPath(raw, allowedOrigin, {
    allowAbsoluteUrl: hasExplicitOrigin,
  });
}

export function saveAuthReturnPath(path: string) {
  if (typeof window === "undefined") return;
  const safe = sanitizeAuthCallbackPath(path);
  if (!safe) return;
  try {
    window.sessionStorage.setItem(AUTH_RETURN_PATH_STORAGE_KEY, safe);
  } catch {
    // Ignore storage failures in private browsing or restricted contexts.
  }
}

export function getSavedAuthReturnPath(fallback = "/"): string {
  const safeFallback = sanitizeAuthCallbackPath(fallback) ?? "/";
  if (typeof window === "undefined") return safeFallback;
  try {
    const stored = window.sessionStorage.getItem(AUTH_RETURN_PATH_STORAGE_KEY);
    return sanitizeAuthCallbackPath(stored) ?? safeFallback;
  } catch {
    return safeFallback;
  }
}

export function resolveCurrentAuthCallbackUrl(
  explicitCallbackUrl?: string | null,
  fallback = "/",
): string {
  const explicit = sanitizeAuthCallbackPath(explicitCallbackUrl);
  if (explicit) return explicit;

  if (typeof window !== "undefined") {
    const current = sanitizeAuthCallbackPath(
      `${window.location.pathname}${window.location.search}`,
    );
    if (current) return current;
  }

  return sanitizeAuthCallbackPath(fallback) ?? "/";
}

/**
 * Starts at most one Google OAuth authorization request per page lifecycle.
 * Auth.js stores one PKCE verifier cookie, so concurrent starts can overwrite
 * the verifier needed by the callback that is already in progress.
 */
export function startGoogleOAuthSignIn(callbackUrl?: string) {
  ensureResetListener();
  if (googleOAuthStartInFlight) return null;

  const targetCallbackUrl = resolveCurrentAuthCallbackUrl(callbackUrl);
  saveAuthReturnPath(targetCallbackUrl);

  googleOAuthStartInFlight = true;
  const resetTimer =
    typeof window !== "undefined"
      ? window.setTimeout(() => {
          googleOAuthStartInFlight = false;
        }, 15_000)
      : undefined;

  return signIn("google", { callbackUrl: targetCallbackUrl }).catch((error) => {
    if (resetTimer !== undefined) window.clearTimeout(resetTimer);
    googleOAuthStartInFlight = false;
    throw error;
  });
}
