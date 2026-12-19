"use client";

import { collectDeviceInfo } from "@/lib/device-info";

const BROWSER_STORAGE_KEY = "pa_browser_fp_v1";
let memoryBrowserKey = "";

function randomHexKey(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function getOrCreateBrowserKey(): string {
  if (typeof window === "undefined") return "";
  try {
    const existing = window.localStorage.getItem(BROWSER_STORAGE_KEY)?.trim();
    if (existing && /^[a-f0-9]{64}$/i.test(existing)) {
      memoryBrowserKey = existing.toLowerCase();
      return memoryBrowserKey;
    }
    const created = memoryBrowserKey || randomHexKey();
    memoryBrowserKey = created;
    window.localStorage.setItem(BROWSER_STORAGE_KEY, created);
    return created;
  } catch {
    if (!memoryBrowserKey) memoryBrowserKey = randomHexKey();
    return memoryBrowserKey;
  }
}

export function collectDeviceSignalString(): string {
  const nav = (typeof navigator !== "undefined" ? navigator : {}) as Partial<Navigator> & {
    deviceMemory?: number;
  };
  let timezone = "UTC";
  try {
    timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    timezone = "UTC";
  }
  const scr = typeof screen !== "undefined" ? screen : { width: 0, height: 0, colorDepth: 24 };
  const pixelRatio =
    typeof window !== "undefined" && Number.isFinite(window.devicePixelRatio)
      ? window.devicePixelRatio
      : 1;

  return [
    nav.userAgent || "",
    nav.platform || "",
    nav.language || "",
    nav.hardwareConcurrency || 0,
    nav.deviceMemory ?? "",
    scr.width || 0,
    scr.height || 0,
    scr.colorDepth || 24,
    pixelRatio,
    timezone,
    nav.maxTouchPoints || 0,
  ].join("|");
}

export function getClientBrowserFingerprint(): string {
  return getOrCreateBrowserKey();
}

export interface GuestSessionResponse {
  ok: boolean;
  userUuid?: string;
  email?: string;
  isGuest?: boolean;
  trialGranted?: boolean;
  remainingCredits?: number;
  error?: string;
}

const inflightMap = new Map<string, Promise<GuestSessionResponse>>();

export function ensureGuestSessionClient(
  mode: "trial" | "checkout",
  turnstileToken?: string,
): Promise<GuestSessionResponse> {
  const inflight = inflightMap.get(mode);
  if (inflight) return inflight;

  const task = (async (): Promise<GuestSessionResponse> => {
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timeoutId =
      controller && typeof window !== "undefined"
        ? window.setTimeout(() => controller.abort(), 15000)
        : null;
    try {
      const browserFingerprint = getOrCreateBrowserKey();
      const res = await fetch("/api/guest/session", {
        method: "POST",
        signal: controller?.signal,
        headers: {
          "Content-Type": "application/json",
          ...(browserFingerprint ? { "x-guest-browser-fp": browserFingerprint } : {}),
        },
        body: JSON.stringify({
          mode,
          browser_fp: browserFingerprint,
          device_info: collectDeviceInfo(),
          turnstile_token: turnstileToken,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        code?: number;
        message?: string;
        data?: {
          user_uuid?: string;
          email?: string;
          is_guest?: boolean;
          trial_granted?: boolean;
          remaining_credits?: number;
        };
      };
      if (!res.ok || json.code !== 0 || !json.data?.user_uuid) {
        return { ok: false, error: json.message || `http_${res.status}` };
      }
      return {
        ok: true,
        userUuid: json.data.user_uuid,
        email: json.data.email,
        isGuest: Boolean(json.data.is_guest),
        trialGranted: Boolean(json.data.trial_granted),
        remainingCredits: Number(json.data.remaining_credits || 0),
      };
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        return { ok: false, error: "timeout" };
      }
      return { ok: false, error: error instanceof Error ? error.message : "network_error" };
    } finally {
      if (timeoutId !== null) window.clearTimeout(timeoutId);
      inflightMap.delete(mode);
    }
  })();

  inflightMap.set(mode, task);
  return task;
}
