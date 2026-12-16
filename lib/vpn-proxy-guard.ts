import { isIP } from "node:net";
import { NextRequest, NextResponse } from "next/server";

export const VPN_PROXY_BLOCKED_ERROR = "proxy_vpn_not_allowed";

const LOOKUP_TIMEOUT_MS = 2_000;
const CACHE_TTL_SECONDS = 24 * 60 * 60;
const CACHE_PREFIX = "vpn-proxy-guard:v1";

type ProxyKind = "vpn" | "tor";

type CachedVerdict = {
  blocked: boolean;
  kind: ProxyKind | null;
  expiresAt: number;
};

interface KvNamespace {
  get(key: string): Promise<string | null>;
  put(
    key: string,
    value: string,
    options?: { expirationTtl?: number }
  ): Promise<void>;
}
type IpApiResponse = {
  ip?: string;
  is_vpn?: boolean;
  is_proxy?: boolean;
  is_tor?: boolean;
  message?: string;
};

type VpnProxyVerdict = {
  blocked: boolean;
  kind: ProxyKind | null;
  source: "cache" | "ipapi" | "skipped" | "unavailable";
};

async function getKv(): Promise<KvNamespace | null> {
  const directBinding =
    (process.env as unknown as { VERIFICATION_CODES?: KvNamespace })
      .VERIFICATION_CODES ||
    (globalThis as unknown as { VERIFICATION_CODES?: KvNamespace })
      .VERIFICATION_CODES;

  if (
    directBinding &&
    typeof directBinding.get === "function" &&
    typeof directBinding.put === "function"
  ) {
    return directBinding;
  }

  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const { env } = getCloudflareContext();
    const binding = (
      env as unknown as { VERIFICATION_CODES?: KvNamespace }
    ).VERIFICATION_CODES;

    return binding &&
      typeof binding.get === "function" &&
      typeof binding.put === "function"
      ? binding
      : null;
  } catch {
    return null;
  }
}

function getMemoryStore(): Map<string, CachedVerdict> {
  const globalStore = globalThis as typeof globalThis & {
    __vpnProxyGuardCache?: Map<string, CachedVerdict>;
  };

  if (!globalStore.__vpnProxyGuardCache) {
    globalStore.__vpnProxyGuardCache = new Map();
  }

  return globalStore.__vpnProxyGuardCache;
}

async function hashIp(ip: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(ip)
  );

  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function getCloudflareClientIp(request: NextRequest): string | null {
  const ip = request.headers.get("cf-connecting-ip")?.trim();
  return ip && isIP(ip) ? ip : null;
}

function parseCachedVerdict(value: string | null): CachedVerdict | null {
  if (!value) return null;

  try {
    const parsed = JSON.parse(value) as CachedVerdict;
    if (
      typeof parsed.blocked !== "boolean" ||
      !Number.isFinite(parsed.expiresAt) ||
      (parsed.kind !== null &&
        parsed.kind !== "vpn" &&
        parsed.kind !== "tor")
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

async function readCachedVerdict(key: string): Promise<CachedVerdict | null> {
  const now = Date.now();
  const memoryStore = getMemoryStore();
  const memoryValue = memoryStore.get(key);
  if (memoryValue && memoryValue.expiresAt > now) return memoryValue;
  if (memoryValue) memoryStore.delete(key);

  try {
    const kv = await getKv();
    const kvValue = parseCachedVerdict((await kv?.get(key)) ?? null);
    if (kvValue && kvValue.expiresAt > now) {
      memoryStore.set(key, kvValue);
      return kvValue;
    }
  } catch (error) {
    console.warn("[VPN_PROXY_GUARD] cache read failed", {
      error: error instanceof Error ? error.message : String(error),
    });
  }

  return null;
}

async function cacheVerdict(key: string, verdict: CachedVerdict) {
  getMemoryStore().set(key, verdict);

  try {
    const kv = await getKv();
    await kv?.put(key, JSON.stringify(verdict), {
      expirationTtl: CACHE_TTL_SECONDS,
    });
  } catch (error) {
    console.warn("[VPN_PROXY_GUARD] cache write failed", {
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

function getBlockedKind(result: IpApiResponse): ProxyKind | null {
  if (result.is_tor) return "tor";
  if (result.is_vpn) return "vpn";
  // Generic proxy/datacenter labels are deliberately allowed to reduce false positives.
  return null;
}

async function checkVpnProxy(
  request: NextRequest
): Promise<VpnProxyVerdict> {
  if (process.env.VPN_PROXY_GUARD_ENABLED === "false") {
    return { blocked: false, kind: null, source: "skipped" };
  }

  const ip = getCloudflareClientIp(request);
  if (!ip) {
    return { blocked: false, kind: null, source: "skipped" };
  }

  const key = `${CACHE_PREFIX}:${await hashIp(ip)}`;
  const cached = await readCachedVerdict(key);
  if (cached) {
    return {
      blocked: cached.blocked,
      kind: cached.kind,
      source: "cache",
    };
  }

  try {
    const response = await fetch(
      `https://api.ipapi.is?q=${encodeURIComponent(ip)}`,
      { signal: AbortSignal.timeout(LOOKUP_TIMEOUT_MS) }
    );
    if (!response.ok) {
      throw new Error(`ipapi_http_${response.status}`);
    }

    const result = (await response.json()) as IpApiResponse;
    if (result.ip !== ip || result.message) {
      throw new Error(result.message || "ipapi_invalid_response");
    }

    const kind = getBlockedKind(result);
    const verdict: CachedVerdict = {
      blocked: kind !== null,
      kind,
      expiresAt: Date.now() + CACHE_TTL_SECONDS * 1000,
    };
    await cacheVerdict(key, verdict);

    console.info("[VPN_PROXY_GUARD] lookup completed", {
      blocked: verdict.blocked,
      kind: verdict.kind,
      provider: "ipapi.is",
    });

    return {
      blocked: verdict.blocked,
      kind: verdict.kind,
      source: "ipapi",
    };
  } catch (error) {
    console.warn("[VPN_PROXY_GUARD] lookup unavailable; request allowed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return { blocked: false, kind: null, source: "unavailable" };
  }
}

export async function rejectVpnProxyRequest(
  request: NextRequest,
  options: { isPaidUser?: boolean } = {}
): Promise<NextResponse | null> {
  if (options.isPaidUser) {
    return null;
  }

  const verdict = await checkVpnProxy(request);
  if (!verdict.blocked) return null;

  console.warn("[VPN_PROXY_GUARD] request blocked", {
    kind: verdict.kind,
    source: verdict.source,
    path: request.nextUrl.pathname,
  });

  return NextResponse.json(
    {
      success: false,
      error: VPN_PROXY_BLOCKED_ERROR,
    },
    { status: 403 }
  );
}
