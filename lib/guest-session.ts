import "server-only";
import { after, type NextResponse } from "next/server";
import { getFirstTouchAttributionFromCookieHeader } from "@/lib/first-touch-attribution";
import { sanitizeDeviceInfo } from "@/lib/device-info";

import { cookies, headers } from "next/headers";
import { getSupabaseClient, getTableName } from "@/models/db";
import { normalizeTrustedIsoCountryCode } from "@/lib/music-audio-fallback";

export const GUEST_SESSION_COOKIE = "pa_guest_session";
export const TRIAL_DEVICE_COOKIE = "pa_trial_device";
export const GUEST_SESSION_MAX_AGE_SECONDS = 90 * 24 * 60 * 60;
export const TRIAL_DEVICE_MAX_AGE_SECONDS = 180 * 24 * 60 * 60;
const GUEST_EMAIL_DOMAIN = "guest.producerai.art";
const RPC_PREFIX = "producerai_";

const enc = new TextEncoder();

function toHex(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function randomHex(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return toHex(bytes);
}

function getHmacSecret(): string {
  const secret =
    process.env.GUEST_HMAC_SECRET ||
    process.env.TRIAL_DEVICE_COOKIE_SECRET ||
    process.env.AUTH_SECRET ||
    "";
  if (!secret || secret.length < 16) {
    throw new Error("Guest HMAC secret unavailable (AUTH_SECRET missing)");
  }
  return secret;
}

export async function sha256Hex(value: string): Promise<string> {
  return toHex(await crypto.subtle.digest("SHA-256", enc.encode(value)));
}

export async function hmacRiskKey(kind: string, value: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(getHmacSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    enc.encode(`${RPC_PREFIX}guest-v1|${kind}|${value}`),
  );
  return toHex(sig);
}

async function signDevicePayload(payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(getHmacSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    enc.encode(`${RPC_PREFIX}trial-device:${payload}`),
  );
  return toHex(sig).slice(0, 48);
}

function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function createSignedDeviceCookieValue(): Promise<{
  cookieValue: string;
  deviceId: string;
}> {
  const deviceId = crypto.randomUUID();
  const expiresAt = Math.floor(Date.now() / 1000) + TRIAL_DEVICE_MAX_AGE_SECONDS;
  const payload = `${deviceId}.${expiresAt}`;
  const sig = await signDevicePayload(payload);
  return { cookieValue: `${payload}.${sig}`, deviceId };
}

export async function verifySignedDeviceCookieValue(
  raw?: string | null,
): Promise<{ deviceId: string; expiresAt: number } | null> {
  if (!raw) return null;
  const parts = raw.split(".");
  if (parts.length !== 3) return null;
  const [deviceId, expStr, suppliedSig] = parts;
  if (!deviceId || !expStr || !suppliedSig) return null;
  const expiresAt = Number(expStr);
  if (!Number.isInteger(expiresAt) || expiresAt <= Math.floor(Date.now() / 1000)) return null;
  const expectedSig = await signDevicePayload(`${deviceId}.${expiresAt}`);
  if (!timingSafeEqualStr(expectedSig, suppliedSig)) return null;
  return { deviceId, expiresAt };
}

export function extractClientIpFromHeaders(h: Headers): string {
  const cf = h.get("cf-connecting-ip")?.trim();
  if (cf) return cf;
  const xff = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (xff) return xff;
  return h.get("x-real-ip")?.trim() || "0.0.0.0";
}

export function trialNetwork(ip: string): string | null {
  try {
    const trimmed = ip.trim();
    if (!trimmed) return null;
    if (!trimmed.includes(":")) {
      if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(trimmed)) return null;
      const octets = trimmed.split(".").map(Number);
      return octets.every((value) => value <= 255) ? octets.join(".") : null;
    }
    const host = new URL("http://[" + trimmed + "]/").hostname.slice(1, -1);
    const [before, after = ""] = host.split("::");
    const left = before ? before.split(":") : [];
    const right = after ? after.split(":") : [];
    const expanded = [...left, ...Array(8 - left.length - right.length).fill("0"), ...right];
    return expanded.slice(0, 4).join(":") + "::/64";
  } catch {
    return null;
  }
}

function normalizeNetworkPrefix(ip: string): string {
  return trialNetwork(ip) || ip.trim() || "unknown";
}

export interface GuestCookieAttachment {
  guestToken?: string;
  deviceCookieValue?: string;
}

export function attachGuestCookies(
  response: NextResponse | Response,
  attachment: GuestCookieAttachment,
): void {
  const secureFlag = process.env.NODE_ENV === "production" ? "; Secure" : "";
  if (attachment.guestToken) {
    response.headers.append(
      "Set-Cookie",
      `${GUEST_SESSION_COOKIE}=${attachment.guestToken}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${GUEST_SESSION_MAX_AGE_SECONDS}${secureFlag}`,
    );
  }
  if (attachment.deviceCookieValue) {
    response.headers.append(
      "Set-Cookie",
      `${TRIAL_DEVICE_COOKIE}=${attachment.deviceCookieValue}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${TRIAL_DEVICE_MAX_AGE_SECONDS}${secureFlag}`,
    );
  }
}

export interface ActiveGuestSession {
  userUuid: string;
  tokenHash: string;
  deviceKey: string;
  email: string;
}

export async function getActiveGuestSession(): Promise<ActiveGuestSession | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(GUEST_SESSION_COOKIE)?.value;
    if (!token || !/^[0-9a-f]{64}$/.test(token)) return null;
    const tokenHash = await sha256Hex(token);
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from(getTableName("guest_sessions"))
      .select("user_uuid, device_key, expires_at")
      .eq("token_hash", tokenHash)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();
    if (error || !data?.user_uuid) return null;
    const userUuid = String(data.user_uuid);
    return {
      userUuid,
      tokenHash,
      deviceKey: String(data.device_key || ""),
      email: `g_${userUuid.replace(/-/g, "")}@${GUEST_EMAIL_DOMAIN}`,
    };
  } catch (err) {
    console.warn("[GuestSession] lookup failed:", err);
    return null;
  }
}

export async function getCurrentTrialDeviceKey(): Promise<string | null> {
  try {
    const cookieStore = await cookies();
    const raw = cookieStore.get(TRIAL_DEVICE_COOKIE)?.value;
    const verified = await verifySignedDeviceCookieValue(raw);
    if (!verified) return null;
    return hmacRiskKey("device", verified.deviceId);
  } catch {
    return null;
  }
}

export async function checkEdgeRateLimit(
  bucketKey: string,
  windowSeconds: number,
  maxHits: number,
): Promise<boolean> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc(`${RPC_PREFIX}check_rate_limit`, {
      p_bucket_key: bucketKey,
      p_window_seconds: windowSeconds,
      p_max_hits: maxHits,
    });
    if (error) return true;
    return Boolean(data);
  } catch {
    return true;
  }
}

export async function verifyTurnstileIfConfigured(
  token: string | null | undefined,
  clientIp: string,
): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token || typeof token !== "string" || token.length < 10) return false;
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, response: token, remoteip: clientIp }),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { success?: boolean };
    return Boolean(data.success);
  } catch {
    return false;
  }
}

export async function ensureGuestSession(options: {
  reqHeaders?: Headers;
  browserFingerprint?: string | null;
  deviceInfo?: unknown;
} = {}): Promise<{
  session: ActiveGuestSession;
  cookiesToSet: GuestCookieAttachment;
  created: boolean;
}> {
  const existing = await getActiveGuestSession();
  if (existing) {
    return { session: existing, cookiesToSet: {}, created: false };
  }

  const cookieStore = await cookies();
  const existingDeviceRaw = cookieStore.get(TRIAL_DEVICE_COOKIE)?.value;
  const verifiedDevice = await verifySignedDeviceCookieValue(existingDeviceRaw);

  const reqHeaders = options.reqHeaders || (await headers());
  const clientIp = extractClientIpFromHeaders(reqHeaders);
  const countryCode = normalizeTrustedIsoCountryCode(reqHeaders.get("cf-ipcountry"));

  let deviceId = verifiedDevice?.deviceId;
  let deviceCookieValue: string | undefined;
  if (!deviceId) {
    const freshDevice = await createSignedDeviceCookieValue();
    deviceId = freshDevice.deviceId;
    deviceCookieValue = freshDevice.cookieValue;
  }

  const deviceKey = await hmacRiskKey("device", deviceId);
  const networkKey = await hmacRiskKey("network", normalizeNetworkPrefix(clientIp));
  const rawFp = (options.browserFingerprint || reqHeaders.get("x-guest-browser-fp") || "").trim();
  const browserKey =
    rawFp && rawFp.length >= 8 && rawFp.length <= 128
      ? await hmacRiskKey("browser", rawFp)
      : null;

  const guestToken = randomHex(32);
  const tokenHash = await sha256Hex(guestToken);
  const userUuid = crypto.randomUUID();

  const supabase = getSupabaseClient();
  const { data: opened, error } = await supabase.rpc(`${RPC_PREFIX}open_guest`, {
    p_token: tokenHash,
    p_user: userUuid,
    p_device: deviceKey,
    p_browser: browserKey || "",
    p_network: networkKey,
    p_country_code: countryCode,
    p_signin_ip: clientIp,
  });

  if (error || !opened) {
    throw new Error(error?.message || "guest_rate_limited");
  }

  // First touch only. Attribution failure must not block trial or payment.
  const device = sanitizeDeviceInfo(options.deviceInfo);
  const first = getFirstTouchAttributionFromCookieHeader(reqHeaders.get("cookie") || "");
  const path = first.first_landing_path?.split(/[?#]/)[0];
  const landing = path && /^\/(?!\/)/.test(path) ? path : undefined;
  if (device.device_type || landing) {
    after(async () => {
      try {
        const { error } = await supabase.from(getTableName("users"))
          .update({ ...device, first_landing_path: landing })
          .eq("uuid", userUuid).eq("signin_type", "guest");
        if (error) console.warn("[GuestSession] attribution unavailable", error.code);
      } catch {
        console.warn("[GuestSession] attribution unavailable");
      }
    });
  }

  return {
    session: {
      userUuid,
      tokenHash,
      deviceKey,
      email: `g_${userUuid.replace(/-/g, "")}@${GUEST_EMAIL_DOMAIN}`,
    },
    cookiesToSet: { guestToken, deviceCookieValue },
    created: true,
  };
}

export async function claimGuestTrialCredits(tokenHash: string): Promise<boolean> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc(`${RPC_PREFIX}claim_guest_trial`, {
    p_token: tokenHash,
    p_daily_global_limit: null,
    p_daily_network_limit: Number(process.env.GUEST_TRIAL_IP_CAP || 3),
    p_credits: 10,
  });
  if (error) {
    console.warn("[GuestSession] claimGuestTrialCredits error:", error.message);
    return false;
  }
  return Boolean(data);
}

export async function issueGuestCheckoutRecoveryToken(
  userUuid: string,
  orderNo: string,
): Promise<string | null> {
  try {
    const rawToken = randomHex(24);
    const tokenHash = await sha256Hex(rawToken);
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from(getTableName("guest_checkout_recovery_tokens"))
      .insert({ token_hash: tokenHash, user_uuid: userUuid, order_no: orderNo });
    if (error) return null;
    return rawToken;
  } catch {
    return null;
  }
}

export async function redeemGuestCheckoutRecoveryToken(
  rawToken: string,
  reqHeaders: Headers,
): Promise<{
  userUuid: string;
  email: string;
  orderNo: string;
  cookiesToSet: GuestCookieAttachment;
} | null> {
  if (!rawToken || !/^[0-9a-f]{48}$/.test(rawToken)) return null;
  const tokenHash = await sha256Hex(rawToken);
  const supabase = getSupabaseClient();

  const { data: rec, error } = await supabase
    .from(getTableName("guest_checkout_recovery_tokens"))
    .select("token_hash, user_uuid, order_no, expires_at, redeemed_at")
    .eq("token_hash", tokenHash)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();

  if (error || !rec?.user_uuid) return null;

  if (rec.redeemed_at) {
    const redeemedMs = Date.parse(rec.redeemed_at);
    if (!Number.isFinite(redeemedMs) || Date.now() - redeemedMs > 10 * 60 * 1000) {
      return null;
    }
  }

  const { data: userRow } = await supabase
    .from(getTableName("users"))
    .select("uuid, email, signin_type")
    .eq("uuid", rec.user_uuid)
    .maybeSingle();

  if (!userRow || userRow.signin_type !== "guest") return null;

  if (!rec.redeemed_at) {
    await supabase
      .from(getTableName("guest_checkout_recovery_tokens"))
      .update({ redeemed_at: new Date().toISOString() })
      .eq("token_hash", tokenHash);
  }

  const freshToken = randomHex(32);
  const freshTokenHash = await sha256Hex(freshToken);
  const clientIp = extractClientIpFromHeaders(reqHeaders);
  const networkKey = await hmacRiskKey("network", normalizeNetworkPrefix(clientIp));
  const freshDevice = await createSignedDeviceCookieValue();
  const deviceKey = await hmacRiskKey("device", freshDevice.deviceId);

  await supabase.from(getTableName("guest_sessions")).delete().eq("user_uuid", rec.user_uuid);
  const { error: insertErr } = await supabase.from(getTableName("guest_sessions")).insert({
    token_hash: freshTokenHash,
    user_uuid: rec.user_uuid,
    device_key: deviceKey,
    network_key: networkKey,
  });
  if (insertErr) return null;

  return {
    userUuid: String(userRow.uuid),
    email: String(userRow.email),
    orderNo: String(rec.order_no),
    cookiesToSet: { guestToken: freshToken, deviceCookieValue: freshDevice.cookieValue },
  };
}

export async function hasDeviceClaimedGuestTrial(): Promise<boolean> {
  try {
    const cookieStore = await cookies();
    const raw = cookieStore.get(TRIAL_DEVICE_COOKIE)?.value;
    const verified = await verifySignedDeviceCookieValue(raw);
    if (!verified) return false;
    const reqHeaders = await headers();
    const clientIp = extractClientIpFromHeaders(reqHeaders);
    const network = normalizeNetworkPrefix(clientIp);
    const [deviceKey, networkKey, scopedDeviceKey] = await Promise.all([
      hmacRiskKey("device", verified.deviceId),
      hmacRiskKey("network", network),
      hmacRiskKey("device-ip-v3", `${network}|${verified.deviceId}`),
    ]);
    const scopedSig = `${networkKey}:${deviceKey}`;
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const supabase = getSupabaseClient();
    const [{ data: claim }, { data: tomb }] = await Promise.all([
      supabase
        .from(getTableName("trial_claims"))
        .select("user_uuid")
        .eq("network_key", networkKey)
        .eq("device_key", deviceKey)
        .gt("created_at", thirtyDaysAgo)
        .limit(1)
        .maybeSingle(),
      supabase
        .from(getTableName("identity_tombstones"))
        .select("signal_key")
        .eq("signal_type", "device_ip")
        .in("signal_key", [scopedSig, scopedDeviceKey])
        .gt("expires_at", new Date().toISOString())
        .limit(1)
        .maybeSingle(),
    ]);
    return Boolean(claim || tomb);
  } catch {
    return false;
  }
}

export async function mergeActiveGuestIntoFormalUser(targetUserUuid: string): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const cookieStore = await cookies();
    const raw = cookieStore.get(TRIAL_DEVICE_COOKIE)?.value;
    const verified = await verifySignedDeviceCookieValue(raw);
    if (verified) {
      const reqHeaders = await headers();
      const clientIp = extractClientIpFromHeaders(reqHeaders);
      const network = normalizeNetworkPrefix(clientIp);
      const scopedDeviceKey = await hmacRiskKey("device-ip-v3", `${network}|${verified.deviceId}`);
      await supabase.rpc(`${RPC_PREFIX}note_registered_device`, {
        p_user_uuid: targetUserUuid,
        p_device_key: scopedDeviceKey,
      });
    }
    const activeGuest = await getActiveGuestSession();
    if (!activeGuest || activeGuest.userUuid === targetUserUuid) return;
    await supabase.rpc(`${RPC_PREFIX}merge_guest_into_user`, {
      p_token: activeGuest.tokenHash,
      p_target_uuid: targetUserUuid,
    });
  } catch (err) {
    console.warn("[GuestMerge] non-blocking merge error:", err);
  }
}
