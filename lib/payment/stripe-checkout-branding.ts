export const STRIPE_CHECKOUT_BRAND_DISPLAY_NAME = "Producer AI";
export const STRIPE_STATEMENT_DESCRIPTOR_SUFFIX = "PRODUCERAI";
export const STRIPE_BRANDING_API_VERSION = "2025-09-30.clover";

export const STRIPE_CHECKOUT_GUEST_SUBMIT_MESSAGE =
  "No sign-up needed — your Producer AI credits unlock in this browser immediately, plus we email a recovery link. Secure billing processed via Flow AI.";

export const STRIPE_CHECKOUT_SIGNED_IN_SUBMIT_MESSAGE =
  "Instant delivery to your Producer AI account right after payment. Secure billing processed via Flow AI.";

export function formatStripeBrandLineItemDescription(
  credits?: number | null,
): string {
  if (typeof credits === "number" && Number.isFinite(credits) && credits > 0) {
    return `${credits.toLocaleString("en-US")} Producer AI credits · Instant commercial MP3 download unlock`;
  }
  return "Instant Producer AI credits & commercial MP3 download unlock";
}

export function isSyntheticGuestEmailValue(email?: string | null): boolean {
  if (!email) return false;
  const lower = email.trim().toLowerCase();
  return lower.includes("@guest.") || lower.endsWith(".guest.local");
}

export function formatStripeBrandLineItemName(productName: string): string {
  const trimmed = (productName || "").trim();
  if (!trimmed) return "Producer AI Credits";
  if (trimmed.toLowerCase().includes("producer ai")) return trimmed;
  return `Producer AI — ${trimmed}`;
}

export function formatStripeSubmitMessage(isGuestUser: boolean): string {
  return isGuestUser
    ? STRIPE_CHECKOUT_GUEST_SUBMIT_MESSAGE
    : STRIPE_CHECKOUT_SIGNED_IN_SUBMIT_MESSAGE;
}

export function isStripeOptionalBrandingRejection(
  status: number,
  payload: any,
): boolean {
  if (status !== 400) return false;
  const param = String(payload?.error?.param || "").toLowerCase();
  const msg = String(payload?.error?.message || "").toLowerCase();
  return (
    param.includes("branding_settings") ||
    param.includes("statement_descriptor_suffix") ||
    param.includes("custom_text") ||
    msg.includes("branding_settings") ||
    msg.includes("statement_descriptor_suffix") ||
    msg.includes("stripe-version")
  );
}
