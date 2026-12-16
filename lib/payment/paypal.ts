/**
 * PayPal REST API 封装
 *
 * 兼容 Edge Runtime（使用 fetch + btoa，不依赖 Node.js 原生模块）
 *
 * API 文档：https://developer.paypal.com/docs/api/orders/v2/
 *
 * 环境变量：
 *   PAYPAL_CLIENT_ID    - PayPal REST API 客户端 ID
 *   PAYPAL_CLIENT_SECRET - PayPal REST API 客户端密钥
 *   PAYPAL_MODE          - "sandbox" | "live"
 *   PAYPAL_WEBHOOK_ID    - PayPal Webhook ID（用于签名验证）
 */
import { fetchWithTimeout } from "@/lib/fetch-with-timeout";
import { logPayPal } from "@/lib/payment/paypal-logger";

const PAYPAL_API =
  process.env.PAYPAL_MODE === 'live'
    ? 'https://api-m.paypal.com'
    : 'https://api-m.sandbox.paypal.com';

// ---- Access Token 缓存 ----

interface TokenCache {
  token: string;
  expiresAt: number;
}

let cachedToken: TokenCache | null = null;

const PAYPAL_MAX_ATTEMPTS = 2;
const PAYPAL_RETRY_BASE_MS = 500;
const PAYPAL_RETRY_MAX_DELAY_MS = 3000;

function isRetryablePayPalStatus(status: number) {
  return status === 429 || status >= 500;
}

function isRetryableNetworkError(error: unknown) {
  return (
    error instanceof TypeError ||
    (error instanceof Error && (error.name === "AbortError" || /network|fetch failed|timed out/i.test(error.message)))
  );
}

function getRetryDelayMs(response: Response | null, attempt: number) {
  const retryAfter = response?.headers.get("retry-after");
  if (retryAfter) {
    const seconds = Number(retryAfter);
    if (Number.isFinite(seconds) && seconds >= 0) {
      return Math.min(seconds * 1000, PAYPAL_RETRY_MAX_DELAY_MS);
    }

    const retryAt = Date.parse(retryAfter);
    if (Number.isFinite(retryAt)) {
      return Math.min(Math.max(0, retryAt - Date.now()), PAYPAL_RETRY_MAX_DELAY_MS);
    }
  }

  const exponential = PAYPAL_RETRY_BASE_MS * 2 ** Math.max(0, attempt - 1);
  const jitter = Math.floor(Math.random() * 250);
  return Math.min(exponential + jitter, PAYPAL_RETRY_MAX_DELAY_MS);
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * 获取 PayPal OAuth2 Access Token
 * 使用 client_credentials 授权模式
 * 缓存有效期 8 小时（原始有效期 9 小时，留 1 小时余量）
 */
export async function getPayPalAccessToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expiresAt) {
    return cachedToken.token;
  }

  const clientId = process.env.PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    console.error("[PayPal] PAYPAL_CLIENT_ID or PAYPAL_CLIENT_SECRET not configured");
    throw new Error('PAYPAL_CLIENT_ID or PAYPAL_CLIENT_SECRET not configured');
  }

  // Edge Runtime 兼容：用 btoa 代替 Buffer.from().toString('base64')
  const base64 = btoa(`${clientId}:${clientSecret}`);

  let lastError: unknown;
  for (let attempt = 1; attempt <= PAYPAL_MAX_ATTEMPTS; attempt += 1) {
    try {
      const res = await fetchWithTimeout(`${PAYPAL_API}/v1/oauth2/token`, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${base64}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: 'grant_type=client_credentials',
        timeout: 10000,
      });

      if (!res.ok) {
        const err = await res.text();
        lastError = new Error(`PayPal auth failed (${res.status}): ${err}`);
        if (attempt < PAYPAL_MAX_ATTEMPTS && isRetryablePayPalStatus(res.status)) {
          const delayMs = getRetryDelayMs(res, attempt);
          logPayPal("REST", "auth_retry_scheduled", {
            attempt,
            nextAttempt: attempt + 1,
            httpStatus: res.status,
            delayMs,
          }, "warn");
          await wait(delayMs);
          continue;
        }
        console.error(`[PayPal] auth failed (${res.status}): ${err}`);
        throw lastError;
      }

      const data = await res.json();

      cachedToken = {
        token: data.access_token,
        expiresAt: Date.now() + (data.expires_in - 3600) * 1000,
      };

      return data.access_token;
    } catch (error) {
      lastError = error;
      if (attempt < PAYPAL_MAX_ATTEMPTS && isRetryableNetworkError(error)) {
        const delayMs = getRetryDelayMs(null, attempt);
        logPayPal("REST", "auth_retry_scheduled", {
          attempt,
          nextAttempt: attempt + 1,
          delayMs,
          errorName: error instanceof Error ? error.name : "UnknownError",
        }, "warn");
        await wait(delayMs);
        continue;
      }
      throw error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("PayPal auth failed");
}

// ---- PayPal REST API 通用请求 ----

interface PayPalApiResponse {
  [key: string]: any;
}

/**
 * 通用 PayPal REST API 请求
 */
async function paypalApiRequest(
  endpoint: string,
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE' = 'GET',
  body?: Record<string, any>,
  extraHeaders?: Record<string, string>,
): Promise<PayPalApiResponse> {
  const startedAt = Date.now();
  let accessToken = await getPayPalAccessToken();

  const requestId = extraHeaders?.['PayPal-Request-Id'];
  const retrySafe =
    method === "GET" ||
    Boolean(requestId) ||
    endpoint === "/v1/notifications/verify-webhook-signature";

  for (let attempt = 1; attempt <= PAYPAL_MAX_ATTEMPTS; attempt += 1) {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
      ...extraHeaders,
    };

    logPayPal("REST", "request_started", {
      method,
      endpoint,
      requestId,
      attempt,
    });

    let res: Response;
    try {
      res = await fetchWithTimeout(`${PAYPAL_API}${endpoint}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
        timeout: 10000,
      });
    } catch (error) {
      if (retrySafe && attempt < PAYPAL_MAX_ATTEMPTS && isRetryableNetworkError(error)) {
        const delayMs = getRetryDelayMs(null, attempt);
        logPayPal("REST", "request_retry_scheduled", {
          method,
          endpoint,
          requestId,
          attempt,
          nextAttempt: attempt + 1,
          reason: error instanceof Error ? error.name : "network_error",
          delayMs,
        }, "warn");
        await wait(delayMs);
        continue;
      }
      throw error;
    }

    if (res.status === 401 && attempt < PAYPAL_MAX_ATTEMPTS) {
      cachedToken = null;
      accessToken = await getPayPalAccessToken();
      logPayPal("REST", "access_token_refreshed", { method, endpoint, requestId, attempt }, "warn");
      continue;
    }

    if (!res.ok) {
      const rawError = await res.text();
      let err: any = {};
      try {
        err = rawError ? JSON.parse(rawError) : {};
      } catch {
        err = { message: rawError };
      }
      const details = err.details
        ? err.details.map((d: any) => d.issue).join(', ')
        : err.message || err.name || `HTTP ${res.status}`;

      if (retrySafe && attempt < PAYPAL_MAX_ATTEMPTS && isRetryablePayPalStatus(res.status)) {
        const delayMs = getRetryDelayMs(res, attempt);
        logPayPal("REST", "request_retry_scheduled", {
          method,
          endpoint,
          requestId,
          attempt,
          nextAttempt: attempt + 1,
          httpStatus: res.status,
          paypalIssue: String(details).slice(0, 500),
          delayMs,
        }, "warn");
        await wait(delayMs);
        continue;
      }

      logPayPal(
        "REST",
        "request_failed",
        {
          method,
          endpoint,
          requestId,
          attempt,
          httpStatus: res.status,
          paypalIssue: String(details).slice(0, 500),
          durationMs: Date.now() - startedAt,
        },
        "error",
      );
      throw new Error(`PayPal API ${method} ${endpoint}: ${details}`);
    }

    if (res.status === 204) {
      logPayPal("REST", "request_succeeded", {
        method,
        endpoint,
        requestId,
        attempt,
        httpStatus: res.status,
        durationMs: Date.now() - startedAt,
      });
      return {};
    }

    const data = await res.json();
    logPayPal("REST", "request_succeeded", {
      method,
      endpoint,
      requestId,
      attempt,
      httpStatus: res.status,
      durationMs: Date.now() - startedAt,
    });
    return data;
  }

  throw new Error(`PayPal API ${method} ${endpoint}: retry attempts exhausted`);
}

// ---- 创建 Order ----

export interface CreatePayPalOrderParams {
  amount: number;         // 美分（如 2990 = $29.90）
  currency: string;       // 小写（如 usd）
  description: string;
  orderNo: string;
  cancelUrl: string;
  returnUrl: string;
}

export interface CreatePayPalOrderResult {
  id: string;
  status: string;
  approvalUrl: string;
}

/**
 * 创建 PayPal Order
 *
 * 注意金额单位转换：
 *   - 输入：美分（与数据库一致，如 2990）
 *   - PayPal API：美元小数字符串（如 "29.90"）
 */
export async function createPayPalOrder(
  params: CreatePayPalOrderParams,
): Promise<CreatePayPalOrderResult> {
  const value = (params.amount / 100).toFixed(2);
  const currencyCode = params.currency.toUpperCase();

  const body = {
    intent: 'CAPTURE',
    purchase_units: [
      {
        reference_id: params.orderNo,
        description: params.description,
        custom_id: params.orderNo,
        invoice_id: params.orderNo,
        amount: {
          currency_code: currencyCode,
          value,
          breakdown: {
            item_total: {
              currency_code: currencyCode,
              value,
            },
          },
        },
      },
    ],
    application_context: {
      shipping_preference: 'NO_SHIPPING',
      user_action: 'PAY_NOW',
    },
  };

  const data = await paypalApiRequest('/v2/checkout/orders', 'POST', body, {
    'PayPal-Request-Id': `order_${params.orderNo}`,
  });

  const approvalUrl = data.links?.find(
    (l: any) => l.rel === 'payer-action' || l.rel === 'approve',
  )?.href;

  return {
    id: data.id,
    status: data.status,
    approvalUrl: approvalUrl || '',
  };
}

// ---- Capture Order ----

export interface CapturePayPalOrderResult {
  status: string;
  orderId: string;
  captureId: string;
  payerEmail: string;
  amount: number;
  currency: string;
  isCompleted: boolean;
}

/**
 * Capture（捕获）PayPal Order
 * 在用户授权后调用，完成资金结算
 */
export async function capturePayPalOrder(
  orderId: string,
): Promise<CapturePayPalOrderResult> {
  const data = await paypalApiRequest(
    `/v2/checkout/orders/${orderId}/capture`,
    'POST',
    undefined,
    {
      'PayPal-Request-Id': `capture_${orderId}`,
    },
  );

  const capture = data.purchase_units?.[0]?.payments?.captures?.[0];
  const captureStatus = capture?.status || data.status;

  return {
    status: captureStatus,
    orderId: data.id,
    captureId: capture?.id || '',
    payerEmail: data.payer?.email_address || '',
    amount: Math.round(parseFloat(capture?.amount?.value || '0') * 100), // 转回美分
    currency: capture?.amount?.currency_code || '',
    isCompleted: data.status === 'COMPLETED' && capture?.status === 'COMPLETED',
  };
}

// ---- Webhook 验证 ----

/**
 * 验证 PayPal Webhook 签名
 *
 * 与 Stripe 不同，PayPal 的 Webhook 验证需要调用 PayPal API，
 * 不能本地计算 HMAC
 */
export async function verifyPayPalWebhook(params: {
  headers: Record<string, string>;
  body: string;
}): Promise<boolean> {
  const webhookId = process.env.PAYPAL_WEBHOOK_ID;
  if (!webhookId) {
    throw new Error('PAYPAL_WEBHOOK_ID not configured');
  }

  const eventBody = JSON.parse(params.body);

  const verificationRequest = {
    auth_algo: params.headers['paypal-auth-algo'],
    cert_url: params.headers['paypal-cert-url'],
    transmission_id: params.headers['paypal-transmission-id'],
    transmission_sig: params.headers['paypal-transmission-sig'],
    transmission_time: params.headers['paypal-transmission-time'],
    webhook_id: webhookId,
    webhook_event: eventBody,
  };

  try {
    const result = await paypalApiRequest(
      '/v1/notifications/verify-webhook-signature',
      'POST',
      verificationRequest,
    );

    return result.verification_status === 'SUCCESS';
  } catch (e) {
    console.error('PayPal webhook verification failed:', e);
    return false;
  }
}

/**
 * 获取 PayPal Order 详情
 * 用于查询订单状态
 */
export async function getPayPalOrder(
  orderId: string,
): Promise<PayPalApiResponse> {
  return paypalApiRequest(`/v2/checkout/orders/${orderId}`);
}

// ============================================================
//  PayPal 订阅 (Subscriptions API)
//  https://developer.paypal.com/docs/api/subscriptions/v1/
// ============================================================

export interface CreatePayPalSubscriptionParams {
  planId: string;
  returnUrl: string;
  cancelUrl: string;
  email?: string;
  customId?: string;
  requestId?: string;
}

export interface CreatePayPalSubscriptionResult {
  id: string;
  status: string;
  approvalUrl: string;
}

/**
 * 创建 PayPal 订阅
 * 只接受离线初始化并存入数据库的固定 Plan ID。
 * Web 运行时没有 Product/Plan 创建能力。
 */
export async function createPayPalSubscription(
  params: CreatePayPalSubscriptionParams,
): Promise<CreatePayPalSubscriptionResult> {
  const subscriptionPayload: Record<string, any> = {
    plan_id: params.planId,
    application_context: {
      brand_name: 'producer ai',
      locale: 'en-US',
      shipping_preference: 'NO_SHIPPING',
      user_action: 'SUBSCRIBE_NOW',
      payment_method: {
        payer_selected: 'PAYPAL',
        payee_preferred: 'IMMEDIATE_PAYMENT_REQUIRED',
      },
      return_url: params.returnUrl,
      cancel_url: params.cancelUrl,
    },
  };

  if (params.customId) {
    subscriptionPayload.custom_id = params.customId;
  }

  // 如果提供了邮箱，预填订阅者信息
  if (params.email) {
    subscriptionPayload.subscriber = {
      email_address: params.email,
    };
  }

  const data = await paypalApiRequest(
    '/v1/billing/subscriptions',
    'POST',
    subscriptionPayload,
    params.requestId
      ? { 'PayPal-Request-Id': params.requestId }
      : undefined,
  );

  const approvalUrl = data.links?.find(
    (l: any) => l.rel === 'approve',
  )?.href;

  if (!approvalUrl) {
    throw new Error('PayPal: no approval URL in subscription response');
  }

  return {
    id: data.id,
    status: data.status,
    approvalUrl,
  };
}

/**
 * 获取 PayPal 订阅详情
 * 用于查询订阅状态和续费信息
 */
export async function getPayPalSubscription(
  subscriptionId: string,
): Promise<PayPalApiResponse> {
  return paypalApiRequest(`/v1/billing/subscriptions/${subscriptionId}`, 'GET');
}

export async function cancelPayPalSubscription(
  subscriptionId: string,
  reason: string,
): Promise<void> {
  if (!subscriptionId) {
    throw new Error("PayPal subscription id is required");
  }

  await paypalApiRequest(
    `/v1/billing/subscriptions/${subscriptionId}/cancel`,
    "POST",
    { reason: reason.slice(0, 128) },
    { "PayPal-Request-Id": `cancel-${subscriptionId}` },
  );
}

/**
 * PayPal 订阅状态映射
 */
export function mapPayPalSubscriptionStatus(
  status: string,
): string {
  switch (status) {
    case 'APPROVAL_PENDING':
      return 'pending';
    case 'APPROVED':
      return 'active';
    case 'ACTIVE':
      return 'active';
    case 'SUSPENDED':
      return 'suspended';
    case 'CANCELLED':
      return 'cancelled';
    case 'EXPIRED':
      return 'expired';
    default:
      return status.toLowerCase();
  }
}
