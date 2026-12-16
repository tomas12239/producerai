const DEFAULT_MERCHANT_API_BASE = "https://merchant-api-prod.anyway.sh";
const DEFAULT_SIGNING_KEY_URL = "https://api.anyway.sh/v1/webhooks/signing-key";
const DEFAULT_ANYWAY_ORG_ID = "ORG26ZTHH6U5EANHW";
const DEFAULT_ANYWAY_SITE_SLUG = "producerai-art";
const DEFAULT_ANYWAY_PRODUCT_MAP: Record<string, AnywayProductEntry> = {"pro_weekly":{"productId":"PRD26ATPFIEAC50LF","pricingId":"PRC263MAM8T7U97DZ","amount":799,"credits":200,"interval":"week"},"lite_weekly":{"productId":"PRD26EF92KTQ1LRGH","pricingId":"PRC261KD94TIHOR0Q","amount":299,"credits":75,"interval":"week"},"pro_monthly":{"productId":"PRD26DVS5R95MD9DU","pricingId":"PRC260QP9YYZGBR76","amount":2990,"credits":3000,"interval":"month"},"pro_yearly":{"productId":"PRD26IZKFQDSR4A6A","pricingId":"PRC26UAU34M9A4YW9","amount":28680,"credits":36000,"interval":"year"},"lite_yearly":{"productId":"PRD26C7LI0A9U9ZET","pricingId":"PRC265LXIF8DOS515","amount":14280,"credits":12000,"interval":"year"},"growth_pack":{"productId":"PRD26APV4L17PKWYX","pricingId":"PRC26010JDUIBJ1P8","amount":5000,"credits":3000,"interval":"one-time"},"professional_pack":{"productId":"PRD26BLPSVUEBNWAT","pricingId":"PRC26Q3B9LOOL4XDJ","amount":10000,"credits":8000,"interval":"one-time"},"business_pack":{"productId":"PRD26EQY1J41BGZKJ","pricingId":"PRC2673GKF5V3GYC7","amount":20000,"credits":20000,"interval":"one-time"},"enterprise_pack":{"productId":"PRD26I3G5HCNEHA2C","pricingId":"PRC26BLLTE3WMU3LK","amount":80000,"credits":100000,"interval":"one-time"}};

const ALLOWED_CHECKOUT_HOSTS = new Set([
  "app.anyway.sh",
  "checkout.anyway.sh",
  "pay.anyway.sh",
]);
const WEBHOOK_TOLERANCE_SECONDS = 300;
const SIGNING_KEY_TTL_MS = 60 * 60 * 1000;

export interface AnywayProductEntry {
  productId: string;
  pricingId?: string;
  amount?: number;
  credits?: number;
  interval?: string;
}

export interface AnywayRemoteOrder {
  id?: string;
  orderId?: string;
  orgId?: string;
  status?: string;
  amount?: number;
  amountCents?: number;
  currency?: string;
  merchantReference?: string;
  customerEmail?: string;
  subscriptionId?: string;
  providerSubscriptionId?: string;
  updatedAt?: string;
  createdAt?: string;
}

let cachedSigningKeys: { keys: CryptoKey[]; fetchedAt: number } | null = null;

function getAnywayApiKey(req?: Request): string {
  const fromEnv =
    process.env.ANYWAY_API_KEY?.trim() ||
    process.env.ANYWAY_MERCHANT_API_KEY?.trim() ||
    "";
  if (fromEnv) return fromEnv;
  return req?.headers?.get("x-cf-anyway-edge-key")?.trim() || "";
}

function getMerchantBase(): string {
  const raw = (
    process.env.ANYWAY_MERCHANT_API_BASE_URL ||
    process.env.ANYWAY_MERCHANT_API_BASE ||
    DEFAULT_MERCHANT_API_BASE
  )
    .trim()
    .replace(/\/$/, "");
  const u = new URL(raw);
  if (u.protocol !== "https:") throw new Error("Anyway API base must be HTTPS");
  return u.toString().replace(/\/$/, "");
}

export function getAnywayOrgId(): string {
  return (process.env.ANYWAY_ORG_ID || DEFAULT_ANYWAY_ORG_ID).trim();
}

export function getAnywaySiteSlug(): string {
  return (process.env.ANYWAY_SITE_SLUG || DEFAULT_ANYWAY_SITE_SLUG).trim();
}

export function buildMerchantReference(orderNo: string): string {
  const slug = getAnywaySiteSlug();
  return slug ? `${slug}__${orderNo}` : orderNo;
}

export function extractOrderNoFromMerchantRef(ref: string): string | null {
  const trimmed = (ref || "").trim();
  if (!trimmed) return null;
  const slug = getAnywaySiteSlug();
  if (slug) {
    const prefix = `${slug}__`;
    if (trimmed.startsWith(prefix)) return trimmed.slice(prefix.length) || null;
    if (trimmed.includes("__")) return null;
  }
  return trimmed;
}

export function parseProductMap(): Record<string, AnywayProductEntry> {
  const raw = (process.env.ANYWAY_PRODUCT_MAP || "").trim();
  if (!raw) return DEFAULT_ANYWAY_PRODUCT_MAP;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const out: Record<string, AnywayProductEntry> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (v && typeof v === "object") {
        const r = v as Record<string, unknown>;
        if (typeof r.productId === "string" && r.productId.trim()) {
          out[k] = {
            productId: r.productId.trim(),
            pricingId: typeof r.pricingId === "string" ? r.pricingId.trim() : undefined,
            amount: typeof r.amount === "number" ? r.amount : undefined,
            credits: typeof r.credits === "number" ? r.credits : undefined,
            interval: typeof r.interval === "string" ? r.interval : undefined,
          };
        }
      }
    }
    return Object.keys(out).length > 0 ? out : DEFAULT_ANYWAY_PRODUCT_MAP;
  } catch {
    return DEFAULT_ANYWAY_PRODUCT_MAP;
  }
}

export function isAnywayConfigured(req?: Request): boolean {
  if (process.env.ANYWAY_CHECKOUT_ENABLED === "false") return false;
  if (!getAnywayApiKey(req)) return false;
  return Object.keys(parseProductMap()).length > 0;
}

export function getAnywayProduct(localProductId: string): AnywayProductEntry {
  const entry = parseProductMap()[localProductId];
  if (!entry?.productId) throw new Error(`Anyway product missing: ${localProductId}`);
  return entry;
}

export function validateAnywayCheckoutUrl(raw: string): string {
  const u = new URL(raw);
  if (u.protocol !== "https:" || !ALLOWED_CHECKOUT_HOSTS.has(u.hostname)) {
    throw new Error("Invalid Anyway checkout URL");
  }
  return u.toString();
}

export async function createAnywayCheckoutSession(input: {
  localProductId: string;
  orderNo: string;
  userUuid: string;
  customerEmail?: string;
  amount: number;
  currency: string;
  interval: string;
  successUrl: string;
  cancelUrl: string;
  req?: Request;
}) {
  const apiKey = getAnywayApiKey(input.req);
  if (!apiKey) throw new Error("Anyway API key missing");
  const entry = getAnywayProduct(input.localProductId);
  const merchantRef = buildMerchantReference(input.orderNo);

  const payload: Record<string, unknown> = {
    merchantReference: merchantRef,
    quantity: 1,
    successUrl: input.successUrl,
    cancelUrl: input.cancelUrl,
    metadata: {
      site: getAnywaySiteSlug() || "web",
      user_id: input.userUuid,
      product_id: input.localProductId,
    },
  };
  if (entry.pricingId) {
    payload.pricingId = entry.pricingId;
  } else {
    const isSub = input.interval === "month" || input.interval === "year";
    const pricingData: Record<string, unknown> = {
      productId: entry.productId,
      amount: input.amount,
      currency: input.currency.toUpperCase(),
      pricingType: isSub ? "SUBSCRIPTION" : "ONE_TIME",
    };
    if (isSub) {
      pricingData.billingInterval = input.interval === "year" ? "YEAR" : "MONTH";
      pricingData.billingIntervalCount = 1;
    }
    payload.pricingData = pricingData;
  }
  if (
    input.customerEmail &&
    !input.customerEmail.endsWith(".invalid") &&
    input.customerEmail.length <= 255
  ) {
    payload.customerEmail = input.customerEmail;
  }

  const res = await fetch(`${getMerchantBase()}/v1/checkout-sessions`, {
    method: "POST",
    headers: {
      "X-API-Key": apiKey,
      "Content-Type": "application/json",
      Accept: "application/json",
      "Idempotency-Key": merchantRef,
    },
    body: JSON.stringify(payload),
  });
  const body = (await res.json().catch(() => ({}))) as {
    data?: { id?: string; url?: string };
    id?: string;
    url?: string;
    message?: string;
  };
  const data = body.data || body;
  if (!res.ok || !data?.id || !data?.url) {
    throw new Error(`Anyway checkout failed (${res.status}): ${body.message || "unknown"}`);
  }
  return {
    sessionId: data.id,
    checkoutUrl: validateAnywayCheckoutUrl(data.url),
    productId: entry.productId,
  };
}

export async function fetchAnywayOrder(orderId: string, req?: Request): Promise<AnywayRemoteOrder> {
  const apiKey = getAnywayApiKey(req);
  if (!apiKey) throw new Error("Anyway API key missing");
  const res = await fetch(`${getMerchantBase()}/v1/orders/${encodeURIComponent(orderId)}`, {
    method: "GET",
    headers: { "X-API-Key": apiKey, Accept: "application/json" },
  });
  const body = (await res.json().catch(() => ({}))) as { data?: AnywayRemoteOrder } & AnywayRemoteOrder;
  if (!res.ok) throw new Error(`Anyway order verify failed (${res.status})`);
  return body.data || body;
}

export function assertAnywayOrg(orgId?: unknown) {
  const expected = getAnywayOrgId();
  if (expected && orgId && orgId !== expected) {
    throw new Error("INVALID_ORG");
  }
}

function base64ToBytes(b64: string): Uint8Array {
  const normalized = b64.replace(/-/g, "+").replace(/_/g, "/").replace(/\s+/g, "");
  const pad = normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));
  const bin = atob(normalized + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function getWebhookPublicKeys(forceRefresh = false): Promise<CryptoKey[]> {
  if (
    !forceRefresh &&
    cachedSigningKeys &&
    Date.now() - cachedSigningKeys.fetchedAt < SIGNING_KEY_TTL_MS
  ) {
    return cachedSigningKeys.keys;
  }
  const url = (process.env.ANYWAY_WEBHOOK_SIGNING_KEY_URL || DEFAULT_SIGNING_KEY_URL).trim();
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error("INVALID_SIGNATURE");
  const doc = (await res.json().catch(() => null)) as { keys?: JsonWebKey[] } | null;
  const keys: CryptoKey[] = [];
  for (const jwk of doc?.keys || []) {
    if (jwk.kty === "OKP" && jwk.crv === "Ed25519" && jwk.x) {
      try {
        const key = await crypto.subtle.importKey(
          "jwk",
          { kty: "OKP", crv: "Ed25519", x: jwk.x },
          { name: "Ed25519" } as AlgorithmIdentifier,
          false,
          ["verify"],
        );
        keys.push(key);
      } catch {
        // skip unsupported key
      }
    }
  }
  if (!keys.length) throw new Error("INVALID_SIGNATURE");
  cachedSigningKeys = { keys, fetchedAt: Date.now() };
  return keys;
}

export async function verifyAnywayWebhook(input: {
  rawBody: string;
  webhookId: string | null;
  timestamp: string | null;
  signature: string | null;
}): Promise<void> {
  if (!input.webhookId || !input.timestamp || !input.signature || !input.rawBody) {
    throw new Error("INVALID_SIGNATURE");
  }
  if (!/^\d+$/.test(input.timestamp)) throw new Error("INVALID_SIGNATURE");
  const ts = Number(input.timestamp);
  if (!Number.isSafeInteger(ts)) throw new Error("INVALID_SIGNATURE");
  const nowSec = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSec - ts) > WEBHOOK_TOLERANCE_SECONDS) {
    throw new Error("INVALID_SIGNATURE");
  }
  const tokens = input.signature
    .split(/\s+/)
    .map((s) => s.trim())
    .filter((s) => s.startsWith("v1a,"))
    .map((s) => s.slice(4))
    .filter(Boolean);
  if (tokens.length === 0) throw new Error("INVALID_SIGNATURE");

  const payloadBytes = new TextEncoder().encode(
    `${input.webhookId}.${input.timestamp}.${input.rawBody}`,
  );

  for (let attempt = 0; attempt < 2; attempt++) {
    const keys = await getWebhookPublicKeys(attempt === 1);
    for (const tok of tokens) {
      let sigBytes: Uint8Array;
      try {
        sigBytes = base64ToBytes(tok);
      } catch {
        continue;
      }
      for (const key of keys) {
        try {
          const ok = await crypto.subtle.verify(
            "Ed25519",
            key,
            sigBytes as BufferSource,
            payloadBytes as BufferSource,
          );
          if (ok) return;
        } catch {
          // try next key
        }
      }
    }
  }
  throw new Error("INVALID_SIGNATURE");
}

export async function sha256Hex(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", bytes.buffer as ArrayBuffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
