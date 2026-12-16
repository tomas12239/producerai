const SYNTHETIC_GUEST_EMAIL_SUFFIX = "@guest.producerai.art";

/**
 * Return the email to pre-fill on Waffo Cashier, or `undefined` for guest
 * accounts so Waffo does not pre-fill a synthetic `g_<hex>@guest.producerai.art`
 * placeholder into the real buyer's email field.
 *
 * Waffo's `buyerIdentity` (UUID) remains independent and still links the session,
 * webhook, and order record; Waffo delivers the buyer's real email in
 * `event.data.buyerEmail` on payment completion.
 */
export function resolveWaffoBuyerEmail(
  email: string | null | undefined,
  isGuestUser: boolean,
): string | undefined {
  if (isGuestUser) return undefined;
  const normalized = (email || "").trim();
  if (!normalized) return undefined;
  if (normalized.toLowerCase().endsWith(SYNTHETIC_GUEST_EMAIL_SUFFIX)) {
    return undefined;
  }
  return normalized;
}
