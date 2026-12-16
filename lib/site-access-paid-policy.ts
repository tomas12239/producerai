export const PAID_ACCESS_CUTOFF = "2026-10-07T07:02:04.000Z";

export function paidBeforeRestriction(order: { paid_at?: string | null; created_at?: string | null }) {
  const paidAt = order.paid_at || order.created_at;
  return Boolean(paidAt && Date.parse(paidAt) <= Date.parse(PAID_ACCESS_CUTOFF));
}

export function isSignInPath(pathname: string) {
  return /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?auth\/(?:signin|error|retry-success)(?:\/|$)/i.test(pathname)
    || /^\/login\/confirm(?:\/|$)/i.test(pathname);
}
