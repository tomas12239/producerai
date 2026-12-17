import { getSnowId } from "@/lib/hash";
import { sanitizeDeviceInfo } from "@/lib/device-info";
import { sanitizeCheckoutAnalyticsContext } from "@/lib/checkout-analytics";
import { normalizeCheckoutAttemptId } from "@/lib/payment/checkout-attempt";
import { normalizeTrustedIsoCountryCode } from "@/lib/music-audio-fallback";
import { getFirstTouchAttributionFromCookieHeader, resolveOrderUtmAttribution } from "@/lib/first-touch-attribution";
import { createWaffoCheckout, isWaffoConfigured } from "@/lib/payment/waffo";
import { resolveWaffoBuyerEmail } from "@/lib/payment/waffo-buyer";
import { resolveWaffoProduct } from "@/lib/waffo-pricing";
import { respData, respErr } from "@/lib/resp";
import { insertOrder, updateOrderWaffoSession } from "@/models/order";
import { findUserByUuid } from "@/models/user";
import { getUserEmail, getUserUuid } from "@/services/user";
import {
  attachGuestCookies,
  checkEdgeRateLimit,
  ensureGuestSession,
  extractClientIpFromHeaders,
  issueGuestCheckoutRecoveryToken,
  type GuestCookieAttachment,
} from "@/lib/guest-session";
import type { Order } from "@/types/order";

export const runtime = "nodejs";

export async function POST(req: Request) {
  let started: { orderNo: string; detail: Record<string, unknown> } | undefined;
  let stage = "prepare";
  try {
    if (!isWaffoConfigured()) {
      return Response.json({ code: -1, message: "Waffo checkout is not configured" }, { status: 503 });
    }
    const clientIp = extractClientIpFromHeaders(req.headers);
    const allowed = await checkEdgeRateLimit(`waffo-checkout:${clientIp}`, 300, 15);
    if (!allowed) {
      return Response.json({ code: -1, message: "Too many checkout requests. Please wait a moment." }, { status: 429 });
    }

    const body = await req.json();
    const product = resolveWaffoProduct(body?.product_id);
    if (!product?.waffoProductId) return respErr("invalid product_id");

    // DAW-1413: Allow direct guest checkout without any login popup or email form.
    let userUuid = await getUserUuid();
    let userEmail = await getUserEmail();
    let guestCookiesToSet: GuestCookieAttachment = {};
    let isGuestUser = false;
    if (!userUuid) {
      const ensured = await ensureGuestSession({
        reqHeaders: req.headers,
        deviceInfo: body?.device_info,
        browserFingerprint: typeof body?.browser_fp === "string" ? body.browser_fp : null,
      });
      userUuid = ensured.session.userUuid;
      userEmail = ensured.session.email;
      guestCookiesToSet = ensured.cookiesToSet;
      isGuestUser = true;
    }
    const user = await findUserByUuid(userUuid);
    if (user?.signin_type === "guest") isGuestUser = true;
    userEmail = userEmail || user?.email || "";
    if (!userEmail) return respErr("invalid user");

    const now = new Date();
    const orderNo = getSnowId();
    const expiresAt = product.type === "onetime" ? new Date("9999-12-31T23:59:59.999Z") : new Date(now);
    if (product.type === "subscription") {
      if (product.billingPeriod === "weekly") expiresAt.setDate(expiresAt.getDate() + 7);
      else expiresAt.setMonth(expiresAt.getMonth() + (product.validMonths || 0));
    }
    const interval = product.type === "onetime"
      ? "one-time"
      : product.billingPeriod === "yearly"
        ? "year"
        : product.billingPeriod === "weekly" ? "week" : "month";
    const cookie = req.headers.get("cookie") || "";
    const firstTouch = getFirstTouchAttributionFromCookieHeader(cookie);
    const context = sanitizeCheckoutAnalyticsContext(body?.analytics_context);
    const safePath = (raw?: string) =>
      raw?.startsWith("/") && !raw.startsWith("//") ? raw.split(/[?#]/)[0].slice(0, 500) : undefined;
    const detail = {
      provider: "waffo",
      business_product_id: product.businessProductId,
      checkout_attempt_id: normalizeCheckoutAttemptId(body?.checkout_attempt_id),
      is_guest: isGuestUser,
      country_code: normalizeTrustedIsoCountryCode(req.headers.get("cf-ipcountry")),
      analytics_context: {
        ...context,
        page_path: safePath(context?.page_path),
        product_id: product.localProductId,
        payment_method: "waffo",
      },
    };
    const order: Order = {
      order_no: orderNo,
      created_at: now.toISOString(),
      user_uuid: userUuid,
      user_email: userEmail,
      amount: product.amount,
      interval,
      expired_at: expiresAt.toISOString(),
      status: "created",
      credits: product.credits,
      currency: product.currency,
      product_id: product.localProductId,
      product_name: product.name,
      valid_months: product.validMonths ?? undefined,
      payment_provider: "waffo",
      order_type: product.type === "subscription" ? "subscription_initial" : "one_time",
      subscription_status: product.type === "subscription" ? "pending" : undefined,
      ...resolveOrderUtmAttribution(cookie, user),
      ...sanitizeDeviceInfo(body?.device_info),
      first_landing_path: safePath(user?.first_landing_path) || safePath(firstTouch.first_landing_path),
      order_detail: JSON.stringify({ ...detail, checkout_state: "creating" }),
    };
    await insertOrder(order);
    started = { orderNo, detail };

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || new URL(req.url).origin;
    const recoveryToken = isGuestUser ? await issueGuestCheckoutRecoveryToken(userUuid, orderNo) : null;
    const successPath = recoveryToken
      ? `/my-orders?payment=waffo&order_no=${encodeURIComponent(orderNo)}&rt=${encodeURIComponent(recoveryToken)}`
      : `/my-orders?payment=waffo&order_no=${encodeURIComponent(orderNo)}`;
    const buyerEmail = resolveWaffoBuyerEmail(userEmail, isGuestUser);
    const languages = { en: "en", ko: "ko-KR", ja: "ja-JP", th: "th-TH", "pt-br": "pt-BR" } as const;
    const locale = context?.locale?.toLowerCase() || "";
    const language = Object.hasOwn(languages, locale) ? languages[locale as keyof typeof languages] : undefined;
    stage = "request_session";
    const session = await createWaffoCheckout({
      productId: product.waffoProductId,
      currency: product.currency.toUpperCase(),
      ...(language ? { language } : {}),
      buyerIdentity: userUuid,
      ...(buyerEmail ? { buyerEmail } : {}),
      successUrl: new URL(successPath, baseUrl).toString(),
      orderMerchantExternalId: orderNo,
      metadata: {
        project: "producer-ai",
        orderNo,
        userUuid,
        businessProductId: product.businessProductId,
        credits: String(product.credits),
        isGuest: String(isGuestUser),
      },
    });
    stage = "persist_session";
    await updateOrderWaffoSession(orderNo, JSON.stringify({
      ...detail,
      checkout_state: "ready",
      session_id: session.sessionId,
      checkout_url: session.checkoutUrl,
      expires_at: session.expiresAt,
    }));
    started = undefined;
    const resp = respData({
      order_no: orderNo,
      session_id: session.sessionId,
      checkout_url: session.checkoutUrl,
      expires_at: session.expiresAt,
      is_guest: isGuestUser,
    });
    attachGuestCookies(resp, guestCookiesToSet);
    return resp;
  } catch (error) {
    // Never infer a declined payment from a timeout or overwrite a ready session.
    if (started && stage !== "persist_session") {
      await updateOrderWaffoSession(started.orderNo, JSON.stringify({
        ...started.detail, checkout_state: "unconfirmed", interrupted_at: stage,
      })).catch(() => console.warn("[Waffo] Could not persist checkout stage"));
    }
    console.error("[Waffo][Checkout] failed", stage, error instanceof Error ? error.name : "UnknownError");
    return respErr("Waffo could not start checkout. Please try again.");
  }
}
