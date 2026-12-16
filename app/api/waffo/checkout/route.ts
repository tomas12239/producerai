import { getSnowId } from "@/lib/hash";
import { resolveOrderUtmAttribution } from "@/lib/first-touch-attribution";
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
      ...resolveOrderUtmAttribution(req.headers.get("cookie") || "", user),
      order_detail: JSON.stringify({ provider: "waffo", checkout_state: "creating", business_product_id: product.businessProductId }),
    };
    await insertOrder(order);

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || new URL(req.url).origin;
    const recoveryToken = isGuestUser ? await issueGuestCheckoutRecoveryToken(userUuid, orderNo) : null;
    const successPath = recoveryToken
      ? `/my-orders?payment=waffo&order_no=${encodeURIComponent(orderNo)}&rt=${encodeURIComponent(recoveryToken)}`
      : `/my-orders?payment=waffo&order_no=${encodeURIComponent(orderNo)}`;
    const buyerEmail = resolveWaffoBuyerEmail(userEmail, isGuestUser);
    const session = await createWaffoCheckout({
      productId: product.waffoProductId,
      currency: product.currency.toUpperCase(),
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
    await updateOrderWaffoSession(orderNo, JSON.stringify({
      provider: "waffo",
      checkout_state: "ready",
      session_id: session.sessionId,
      checkout_url: session.checkoutUrl,
      expires_at: session.expiresAt,
      business_product_id: product.businessProductId,
      is_guest: isGuestUser,
    }));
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
    console.error("[Waffo][Checkout] failed", error);
    return respErr("Waffo could not start checkout. Please try again.");
  }
}
