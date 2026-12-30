import { createAnywayCheckoutSession, isAnywayConfigured } from "@/lib/payment/anyway";
import {
  formatStripeBrandLineItemDescription,
  formatStripeBrandLineItemName,
  formatStripeSubmitMessage,
  isStripeOptionalBrandingRejection,
  isSyntheticGuestEmailValue,
} from "@/lib/payment/stripe-checkout-branding";
import { resolveStripeCheckoutPlan } from "@/lib/pricing-plans";

import { getUserEmail, getUserUuid } from "@/services/user";
import { insertOrder, updateOrderSession } from "@/models/order";
import { respData, respErr } from "@/lib/resp";
import { fetchWithTimeout } from "@/lib/fetch-with-timeout";
import { sanitizeDeviceInfo } from "@/lib/device-info";
import {
  attachGuestCookies,
  checkEdgeRateLimit,
  ensureGuestSession,
  extractClientIpFromHeaders,
  issueGuestCheckoutRecoveryToken,
  type GuestCookieAttachment,
} from "@/lib/guest-session";

import { Order } from "@/types/order";
import { findUserByUuid } from "@/models/user";
import { getSnowId } from "@/lib/hash";
import {
  createCheckoutAttemptDetail,
  normalizeCheckoutAttemptId,
} from "@/lib/payment/checkout-attempt";
import { resolveOrderUtmAttribution } from "@/lib/first-touch-attribution";
import { sanitizeCheckoutAnalyticsContext } from "@/lib/checkout-analytics";
import {
  resolveCheckoutCountry,
  usesStripeAdaptivePricing,
} from "@/lib/payment/checkout-localization";

export async function POST(req: Request) {
  try {
    const clientIp = extractClientIpFromHeaders(req.headers);
    const allowed = await checkEdgeRateLimit(`stripe-checkout:${clientIp}`, 300, 15);
    if (!allowed) {
      return Response.json(
        { code: -1, message: "Too many checkout requests. Please wait a moment." },
        { status: 429 },
      );
    }

    let {
      credits,
      currency,
      amount,
      interval,
      product_id,
      product_name,
      valid_months,
      cancel_url,
      locale,
      device_info,
      checkout_attempt_id,
      analytics_context,
      browser_fp,
    } = await req.json();
    const checkoutAttemptId = normalizeCheckoutAttemptId(checkout_attempt_id);
    const sanitizedDeviceInfo = sanitizeDeviceInfo(device_info);
    const analyticsContext =
      sanitizeCheckoutAnalyticsContext(analytics_context);

    if (!cancel_url) {
      cancel_url = `${
        process.env.NEXT_PUBLIC_PAY_CANCEL_URL ||
        process.env.NEXT_PUBLIC_BASE_URL
      }`;
    }

    if (!amount || !interval || !currency || !product_id) {
      return respErr("invalid params");
    }

    if (!["year", "month", "week", "one-time"].includes(interval)) {
      return respErr("invalid interval");
    }

    if (typeof currency !== "string" || currency.trim().toLowerCase() !== "usd") {
      return respErr("invalid currency");
    }

    // Closed-world server-side catalog resolution: never trust client amount/credits/currency/product_name.
    const resolvedPlan = resolveStripeCheckoutPlan({
      product_id,
      amount,
      interval,
      valid_months,
      currency,
    });
    if (!resolvedPlan) {
      return respErr("invalid plan params");
    }

    product_id = resolvedPlan.productId;
    product_name = resolvedPlan.productName;
    interval = resolvedPlan.interval;
    valid_months = resolvedPlan.valid_months;
    amount = resolvedPlan.usdCents;
    credits = resolvedPlan.credits;
    currency = resolvedPlan.currency;

    const is_subscription = interval === "month" || interval === "year" || interval === "week";

    // Allow direct guest checkout (1-tap Apple Pay / Google Pay / Card) matching Waffo flow.
    let user_uuid = await getUserUuid();
    let user_email = await getUserEmail();
    let guestCookiesToSet: GuestCookieAttachment = {};
    let isGuestUser = false;
    if (!user_uuid) {
      const ensured = await ensureGuestSession({
        reqHeaders: req.headers,
        deviceInfo: device_info,
        browserFingerprint: typeof browser_fp === "string" ? browser_fp : null,
      });
      user_uuid = ensured.session.userUuid;
      user_email = ensured.session.email;
      guestCookiesToSet = ensured.cookiesToSet;
      isGuestUser = true;
    }

    const user = await findUserByUuid(user_uuid);
    if (user?.signin_type === "guest") isGuestUser = true;
    const checkoutCountry = resolveCheckoutCountry(
      req.headers,
      user?.country_code,
    );
    if (!user_email && user) {
      user_email = user.email;
    }
    if (!user_email) {
      return respErr("invalid user");
    }

    const order_no = getSnowId();

    const currentDate = new Date();
    const created_at = currentDate.toISOString();

    let expired_at = "";

    if (interval === "one-time") {
      // 积分包永不过期，设置为9999年
      const neverExpires = new Date("9999-12-31T23:59:59.999Z");
      expired_at = neverExpires.toISOString();
    } else {
      // 订阅计划按原逻辑处理
      const timePeriod = new Date(currentDate);
      
      // 根据订阅类型计算过期时间
      if (interval === "week") {
        timePeriod.setTime(currentDate.getTime() + (7 * 24 * 60 * 60 * 1000)); // 加7天的毫秒数
      } else {
        timePeriod.setMonth(currentDate.getMonth() + valid_months);
      }

      const timePeriodMillis = timePeriod.getTime();
      const newDate = new Date(timePeriodMillis);

      expired_at = newDate.toISOString();
    }

    const order: Order = {
      order_no: order_no,
      created_at: created_at,
      user_uuid: user_uuid,
      user_email: user_email,
      amount: amount,
      interval: interval,
      expired_at: expired_at,
      status: "created",
      credits: credits,
      currency: currency,
      product_id: product_id,
      product_name: product_name,
      valid_months: valid_months,
      payment_provider: "stripe",
      order_type: is_subscription ? "subscription_initial" : "one_time",
      subscription_status: is_subscription ? "pending" : undefined,
      order_detail: createCheckoutAttemptDetail(checkoutAttemptId, {
        checkout_state: "creating",
        is_guest: isGuestUser,
        analytics_context: analyticsContext,
      }),
      ...resolveOrderUtmAttribution(req.headers.get("cookie") || "", user),
      ...sanitizedDeviceInfo,
    };
    await insertOrder(order);

    if (isAnywayConfigured(req)) {
      const anywayOrigin = (
        process.env.NEXT_PUBLIC_BASE_URL ||
        process.env.NEXT_PUBLIC_WEB_URL ||
        new URL(req.url).origin
      ).replace(/\/$/, "");
      const anywayCancel =
        typeof cancel_url === "string" && cancel_url.startsWith("http")
          ? cancel_url
          : `${anywayOrigin}/pricing`;
      const anywaySession = await createAnywayCheckoutSession({
        localProductId: String(product_id),
        orderNo: String(order_no),
        userUuid: String(user_uuid),
        customerEmail: String(user_email || ""),
        amount: Number(amount),
        currency: String(currency || "usd"),
        interval: String(interval || "one-time"),
        successUrl: `${anywayOrigin}/my-orders?payment=anyway&order_no=${encodeURIComponent(String(order_no))}`,
        cancelUrl: anywayCancel,
        req,
      });
      await updateOrderSession(
        String(order_no),
        anywaySession.sessionId,
        JSON.stringify({
          provider: "anyway",
          checkout_state: "ready",
          anyway_product_id: anywaySession.productId,
          checkout_url: anywaySession.checkoutUrl,
        }),
      );
      const anywayResp = respData({
        order_no,
        session_id: anywaySession.sessionId,
        checkout_url: anywaySession.checkoutUrl,
      });
      attachGuestCookies(anywayResp, guestCookiesToSet);
      return anywayResp;
    }


    // 使用 REST API 调用 Stripe（Edge Runtime 兼容）
    const stripeKey = process.env.STRIPE_PRIVATE_KEY || "";
    if (!stripeKey) {
      throw new Error("invalid stripe config");
    }

    // 构建 URLSearchParams（不传 branding_settings[display_name]，直接使用商户默认显示名称）
    const params = new URLSearchParams();

    if (usesStripeAdaptivePricing(checkoutCountry)) {
      params.append("adaptive_pricing[enabled]", "true");
    }

    params.append("allow_promotion_codes", "true");
    params.append("mode", is_subscription ? "subscription" : "payment");
    if (!is_subscription) {
      params.append("payment_intent_data[statement_descriptor_suffix]", "PRODUCERAI");
    }
    params.append("custom_text[submit][message]", formatStripeSubmitMessage(isGuestUser || isSyntheticGuestEmailValue(user_email)));
    
    // 构建 success_url，包含 locale（游客附带 recovery token 兜底）
    const baseUrl = (
      process.env.NEXT_PUBLIC_BASE_URL ||
      process.env.NEXT_PUBLIC_WEB_URL ||
      new URL(req.url).origin
    ).replace(/\/$/, "");
    const recoveryToken = isGuestUser
      ? await issueGuestCheckoutRecoveryToken(user_uuid, order_no)
      : null;
    const baseSuccessUrl = locale && locale !== "en"
      ? `${baseUrl}/${locale}/pay-success/{CHECKOUT_SESSION_ID}`
      : `${baseUrl}/pay-success/{CHECKOUT_SESSION_ID}`;
    const successUrl = recoveryToken
      ? `${baseSuccessUrl}?rt=${encodeURIComponent(recoveryToken)}&order_no=${encodeURIComponent(order_no)}`
      : baseSuccessUrl;
    params.append("success_url", successUrl);
    params.append("cancel_url", cancel_url);

    // line_items
    params.append("line_items[0][price_data][currency]", currency);
    params.append("line_items[0][price_data][product_data][name]", formatStripeBrandLineItemName(product_name));
    params.append(
      "line_items[0][price_data][product_data][description]",
      formatStripeBrandLineItemDescription(credits),
    );
    params.append("line_items[0][price_data][unit_amount]", amount.toString());
    if (is_subscription) {
      params.append("line_items[0][price_data][recurring][interval]", interval);
    }
    params.append("line_items[0][quantity]", "1");

    // metadata
    const metadata: Record<string, string> = {
      project: process.env.PAYMENT_PROJECT_SLUG || "producerai",
      product_name,
      order_no: order_no.toString(),
      user_email,
      credits: credits?.toString() ?? "",
      user_uuid,
      is_guest: String(isGuestUser),
      checkout_country: checkoutCountry || "",
      catalog_currency: currency,
      catalog_amount: amount.toString(),
    };
    Object.entries(metadata).forEach(([key, value]) => {
      if (value) {
        params.append(`metadata[${key}]`, value);
      }
    });

    // customer_email
    if (user_email && !isGuestUser && !isSyntheticGuestEmailValue(user_email)) {
      params.append("customer_email", user_email);
    }

    // subscription_data.metadata
    if (is_subscription) {
      Object.entries(metadata).forEach(([key, value]) => {
        if (value) {
          params.append(`subscription_data[metadata][${key}]`, value);
        }
      });
    }

    let response = await fetchWithTimeout("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${stripeKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
        ...(checkoutAttemptId ? { "Idempotency-Key": `checkout_${order_no}` } : {}),
      },
      body: params.toString(),
      timeout: 15000,
    });

    let session = await response.json();

    if (!response.ok && isStripeOptionalBrandingRejection(response.status, session)) {
      const fallbackParams = new URLSearchParams(params.toString());
      fallbackParams.delete("payment_intent_data[statement_descriptor_suffix]");
      fallbackParams.delete("custom_text[submit][message]");
      response = await fetchWithTimeout("https://api.stripe.com/v1/checkout/sessions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${stripeKey}`,
          "Content-Type": "application/x-www-form-urlencoded",
          ...(checkoutAttemptId ? { "Idempotency-Key": `checkout_${order_no}_fb` } : {}),
        },
        body: fallbackParams.toString(),
        timeout: 15000,
      });
      session = await response.json();
    }

    if (!response.ok) {
      console.log("stripe checkout failed", session);
      throw new Error(session?.error?.message || "stripe checkout failed");
    }

    if (typeof session?.url !== "string" || !session.url) {
      throw new Error("Stripe Checkout Session URL is missing");
    }

    const stripe_session_id = session.id as string;
    const order_detail = createCheckoutAttemptDetail(checkoutAttemptId, {
      ...session,
      checkout_state: "ready",
      is_guest: isGuestUser,
      checkout_url: session.url,
      checkout_country: checkoutCountry,
      catalog_currency: currency,
      catalog_amount: amount,
      checkout_currency: session.currency || currency,
      checkout_amount: session.amount_total ?? amount,
      analytics_context: analyticsContext,
    }) || JSON.stringify({
      ...session,
      is_guest: isGuestUser,
      analytics_context: analyticsContext,
    });
    await updateOrderSession(order_no, stripe_session_id, order_detail);

    const resp = respData({
      public_key: process.env.STRIPE_PUBLIC_KEY,
      order_no: order_no,
      session_id: stripe_session_id,
      checkout_url: session.url,
      is_guest: isGuestUser,
    });
    attachGuestCookies(resp, guestCookiesToSet);
    return resp;
  } catch (e: any) {
    console.log("checkout failed: ", e);
    return respErr("checkout_failed");
  }
}
