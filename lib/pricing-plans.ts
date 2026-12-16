export const LITE_MONTHLY_USD_CENTS = 990;
export const LITE_MONTHLY_CREDITS = 800;
export const STARTER_PACK_USD_CENTS = 2000;
export const STARTER_PACK_CREDITS = 1000;

export const CANONICAL_PLAN_OVERRIDES: Record<
  string,
  {
    interval: "month" | "year" | "week" | "one-time";
    valid_months: number | null;
    usdCents: number;
    credits: number;
  }
> = {
  lite_monthly: {
    interval: "month",
    valid_months: 1,
    usdCents: LITE_MONTHLY_USD_CENTS,
    credits: LITE_MONTHLY_CREDITS,
  },
  starter_pack: {
    interval: "one-time",
    valid_months: null,
    usdCents: STARTER_PACK_USD_CENTS,
    credits: STARTER_PACK_CREDITS,
  },
};

export function getCanonicalPlanOverride(productId?: string) {
  return productId ? CANONICAL_PLAN_OVERRIDES[productId] : undefined;
}
