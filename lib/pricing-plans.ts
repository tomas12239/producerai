export const LITE_MONTHLY_USD_CENTS = 990;
export const LITE_MONTHLY_CREDITS = 800;
export const LITE_YEARLY_USD_CENTS = 9480;
export const LITE_YEARLY_CREDITS = 12000;
export const STARTER_PACK_USD_CENTS = 2000;
export const STARTER_PACK_CREDITS = 1000;

export type BillingInterval = "month" | "year" | "week" | "one-time";

export interface ResolvedStripeCheckoutPlan {
  productId: string;
  productName: string;
  interval: BillingInterval;
  valid_months: number | null;
  usdCents: number;
  credits: number;
  currency: "usd";
}

export const CANONICAL_PLAN_OVERRIDES: Record<
  string,
  {
    interval: BillingInterval;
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
  lite_yearly: {
    interval: "year",
    valid_months: 12,
    usdCents: LITE_YEARLY_USD_CENTS,
    credits: LITE_YEARLY_CREDITS,
  },
  starter_pack: {
    interval: "one-time",
    valid_months: null,
    usdCents: STARTER_PACK_USD_CENTS,
    credits: STARTER_PACK_CREDITS,
  },
};

const FIXED_STRIPE_PLANS: Record<string, Omit<ResolvedStripeCheckoutPlan, "currency">> = {
  lite_weekly: {
    productId: "lite_weekly",
    productName: "Lite Weekly",
    interval: "week",
    valid_months: 0,
    usdCents: 299,
    credits: 75,
  },
  lite_monthly: {
    productId: "lite_monthly",
    productName: "Lite Monthly",
    interval: "month",
    valid_months: 1,
    usdCents: LITE_MONTHLY_USD_CENTS,
    credits: LITE_MONTHLY_CREDITS,
  },
  lite_yearly: {
    productId: "lite_yearly",
    productName: "Lite Yearly",
    interval: "year",
    valid_months: 12,
    usdCents: LITE_YEARLY_USD_CENTS,
    credits: LITE_YEARLY_CREDITS,
  },
  starter_pack: {
    productId: "starter_pack",
    productName: "Starter Pack",
    interval: "one-time",
    valid_months: null,
    usdCents: STARTER_PACK_USD_CENTS,
    credits: STARTER_PACK_CREDITS,
  },
  growth_pack: {
    productId: "growth_pack",
    productName: "Growth Pack",
    interval: "one-time",
    valid_months: null,
    usdCents: 5000,
    credits: 3000,
  },
  professional_pack: {
    productId: "professional_pack",
    productName: "Professional Pack",
    interval: "one-time",
    valid_months: null,
    usdCents: 10000,
    credits: 8000,
  },
  business_pack: {
    productId: "business_pack",
    productName: "Business Pack",
    interval: "one-time",
    valid_months: null,
    usdCents: 20000,
    credits: 20000,
  },
  enterprise_pack: {
    productId: "enterprise_pack",
    productName: "Enterprise Pack",
    interval: "one-time",
    valid_months: null,
    usdCents: 80000,
    credits: 100000,
  },
};

const SLIDER_STRIPE_PLANS: Record<
  string,
  {
    baseProductId: string;
    productName: string;
    interval: Exclude<BillingInterval, "one-time">;
    valid_months: number;
    tiers: Record<number, number>;
  }
> = {
  pro_weekly: {
    baseProductId: "pro_weekly",
    productName: "Professional Weekly (Custom)",
    interval: "week",
    valid_months: 0,
    tiers: {
      799: 200,
      1099: 300,
      1399: 400,
      1699: 500,
    },
  },
  pro_monthly: {
    baseProductId: "pro_monthly",
    productName: "Professional Monthly (Custom)",
    interval: "month",
    valid_months: 1,
    tiers: {
      2990: 3000,
      3990: 4500,
      4990: 6000,
      5990: 8000,
      6990: 10000,
    },
  },
  pro_yearly: {
    baseProductId: "pro_yearly",
    productName: "Professional Yearly (Custom)",
    interval: "year",
    valid_months: 12,
    tiers: {
      28680: 36000,
      38280: 54000,
      47880: 72000,
      57480: 96000,
      67080: 120000,
    },
  },
};

export function getCanonicalPlanOverride(productId?: string) {
  return productId ? CANONICAL_PLAN_OVERRIDES[productId] : undefined;
}

/**
 * Closed-world server-side catalog resolver for /api/checkout.
 * Never trusts client-supplied amount, credits, currency, or product_name.
 */
export function resolveStripeCheckoutPlan(params: {
  product_id: unknown;
  amount: unknown;
  interval: unknown;
  valid_months: unknown;
  currency: unknown;
}): ResolvedStripeCheckoutPlan | null {
  if (typeof params.product_id !== "string") return null;
  const rawProductId = params.product_id.trim();
  if (!rawProductId) return null;

  if (typeof params.currency !== "string" || params.currency.trim().toLowerCase() !== "usd") {
    return null;
  }

  const normalizedValidMonths =
    params.valid_months === undefined ? null : params.valid_months;

  const fixed = FIXED_STRIPE_PLANS[rawProductId];
  if (fixed) {
    if (params.interval !== fixed.interval) return null;
    if (normalizedValidMonths !== fixed.valid_months) return null;
    return {
      ...fixed,
      currency: "usd",
    };
  }

  const sliderBase = rawProductId.endsWith("_custom")
    ? rawProductId.slice(0, -"_custom".length)
    : rawProductId;
  const slider = SLIDER_STRIPE_PLANS[sliderBase];
  if (!slider) return null;

  if (params.interval !== slider.interval) return null;
  if (normalizedValidMonths !== slider.valid_months) return null;

  const numericAmount = Number(params.amount);
  if (!Number.isSafeInteger(numericAmount)) return null;
  const credits = slider.tiers[numericAmount];
  if (!credits) return null;

  return {
    productId: rawProductId,
    productName: slider.productName,
    interval: slider.interval,
    valid_months: slider.valid_months,
    usdCents: numericAmount,
    credits,
    currency: "usd",
  };
}
