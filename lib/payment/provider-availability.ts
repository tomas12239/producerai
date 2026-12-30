/** Shared checkout visibility so every pricing surface exposes the same providers. */
export const WAFFO_CHECKOUT_ENABLED = true;
export const STRIPE_CHECKOUT_ENABLED = true;
export const PAYPAL_CHECKOUT_ENABLED = false;

/**
 * Shared Stripe account acct_1U6B9FBGydxAAeow is at Stripe's 16/16 webhook cap and relies on
 * /pay-success + silent session reconciliation for one-time packs. Recurring subscriptions
 * (month/year/week) must stay on Waffo so renewal webhooks never drop credits silently.
 */
export function isStripeCheckoutAllowedForInterval(
  interval?: string | null,
): boolean {
  if (!STRIPE_CHECKOUT_ENABLED) return false;
  if (!WAFFO_CHECKOUT_ENABLED) return true;
  return (interval || "").trim().toLowerCase() === "one-time";
}
