import { respData, respErr } from "@/lib/resp";
import { logPayPal } from "@/lib/payment/paypal-logger";

export async function GET() {
  if (process.env.PAYPAL_SMART_BUTTONS_ENABLED === "false") {
    logPayPal("Config API", "smart_buttons_disabled", {}, "warn");
    return respErr("PayPal checkout is temporarily unavailable");
  }

  const clientId = process.env.PAYPAL_CLIENT_ID;
  if (!clientId) {
    logPayPal("Config API", "client_id_missing", {}, "error");
    return respErr("PayPal is not configured");
  }

  logPayPal("Config API", "configuration_served", {
    mode: process.env.PAYPAL_MODE || "sandbox",
    currency: "USD",
  });

  // Client ID 是 PayPal JS SDK 的公开标识；Client Secret 永远不返回浏览器。
  const response = respData({
    client_id: clientId,
    mode: process.env.PAYPAL_MODE || "sandbox",
    currency: "USD",
  });
  response.headers.set(
    "Cache-Control",
    "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400"
  );
  return response;
}
