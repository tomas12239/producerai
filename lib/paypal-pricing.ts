import {
  LITE_MONTHLY_CREDITS,
  LITE_MONTHLY_USD_CENTS,
  LITE_YEARLY_CREDITS,
  LITE_YEARLY_USD_CENTS,
  STARTER_PACK_CREDITS,
  STARTER_PACK_USD_CENTS,
} from "@/lib/pricing-plans";

export type PayPalBillingInterval = "week" | "month" | "year" | "one-time";

export interface ResolvedPayPalProduct {
  productId: string;
  productName: string;
  amount: number;
  currency: "usd";
  credits: number;
  interval: PayPalBillingInterval;
  validMonths: number | null;
  priceTier?: number;
}

interface FixedPayPalProduct extends Omit<ResolvedPayPalProduct, "priceTier"> {
  slider?: false;
}

interface SliderPayPalProduct {
  productId: string;
  productName: string;
  currency: "usd";
  interval: Exclude<PayPalBillingInterval, "one-time">;
  validMonths: number;
  slider: true;
  allowedTiers: readonly number[];
}

type PayPalProductDefinition = FixedPayPalProduct | SliderPayPalProduct;

const PAYPAL_PRODUCTS: Record<string, PayPalProductDefinition> = {
  lite_weekly: {
    productId: "lite_weekly",
    productName: "Lite Weekly",
    amount: 299,
    currency: "usd",
    credits: 75,
    interval: "week",
    validMonths: 0,
  },
  pro_weekly: {
    productId: "pro_weekly",
    productName: "Professional Weekly (Custom)",
    currency: "usd",
    interval: "week",
    validMonths: 0,
    slider: true,
    allowedTiers: [799, 1099, 1399, 1699],
  },
  lite_monthly: {
    productId: "lite_monthly",
    productName: "Lite Monthly",
    amount: LITE_MONTHLY_USD_CENTS,
    currency: "usd",
    credits: LITE_MONTHLY_CREDITS,
    interval: "month",
    validMonths: 1,
  },
  pro_monthly: {
    productId: "pro_monthly",
    productName: "Professional Monthly (Custom)",
    currency: "usd",
    interval: "month",
    validMonths: 1,
    slider: true,
    allowedTiers: [2990, 3990, 4990, 5990, 6990],
  },
  lite_yearly: {
    productId: "lite_yearly",
    productName: "Lite Yearly",
    amount: LITE_YEARLY_USD_CENTS,
    currency: "usd",
    credits: LITE_YEARLY_CREDITS,
    interval: "year",
    validMonths: 12,
  },
  pro_yearly: {
    productId: "pro_yearly",
    productName: "Professional Yearly (Custom)",
    currency: "usd",
    interval: "year",
    validMonths: 12,
    slider: true,
    allowedTiers: [2390, 3190, 3990, 4790, 5590],
  },
  starter_pack: {
    productId: "starter_pack",
    productName: "Starter Pack",
    amount: STARTER_PACK_USD_CENTS,
    currency: "usd",
    credits: STARTER_PACK_CREDITS,
    interval: "one-time",
    validMonths: null,
  },
  growth_pack: {
    productId: "growth_pack",
    productName: "Growth Pack",
    amount: 5000,
    currency: "usd",
    credits: 3000,
    interval: "one-time",
    validMonths: null,
  },
  professional_pack: {
    productId: "professional_pack",
    productName: "Professional Pack",
    amount: 10000,
    currency: "usd",
    credits: 8000,
    interval: "one-time",
    validMonths: null,
  },
  business_pack: {
    productId: "business_pack",
    productName: "Business Pack",
    amount: 20000,
    currency: "usd",
    credits: 20000,
    interval: "one-time",
    validMonths: null,
  },
  enterprise_pack: {
    productId: "enterprise_pack",
    productName: "Enterprise Pack",
    amount: 80000,
    currency: "usd",
    credits: 100000,
    interval: "one-time",
    validMonths: null,
  },
};

function getSliderCredits(
  productId: string,
  priceTier: number,
): number {
  if (productId === "pro_monthly") {
    const creditsByTier: Record<number, number> = {
      2990: 3000,
      3990: 4500,
      4990: 6000,
      5990: 8000,
      6990: 10000,
    };
    return creditsByTier[priceTier];
  }

  if (productId === "pro_yearly") {
    const monthlyCreditsByTier: Record<number, number> = {
      2390: 3000,
      3190: 4500,
      3990: 6000,
      4790: 8000,
      5590: 10000,
    };
    return monthlyCreditsByTier[priceTier] * 12;
  }

  const weeklyCreditsByTier: Record<number, number> = {
    799: 200,
    1099: 300,
    1399: 400,
    1699: 500,
  };
  return weeklyCreditsByTier[priceTier];
}

export function resolvePayPalProduct(
  productId: unknown,
  priceTier?: unknown,
): ResolvedPayPalProduct {
  if (typeof productId !== "string") {
    throw new Error("invalid product");
  }

  const definition = PAYPAL_PRODUCTS[productId];
  if (!definition) {
    throw new Error("unknown product");
  }

  if (definition.slider) {
    const normalizedTier = Number(priceTier);
    if (
      !Number.isInteger(normalizedTier) ||
      !definition.allowedTiers.includes(normalizedTier)
    ) {
      throw new Error("invalid price tier");
    }

    const amount =
      definition.interval === "year"
        ? normalizedTier * 12
        : normalizedTier;

    return {
      productId: definition.productId,
      productName: definition.productName,
      amount,
      currency: definition.currency,
      credits: getSliderCredits(definition.productId, normalizedTier),
      interval: definition.interval,
      validMonths: definition.validMonths,
      priceTier: normalizedTier,
    };
  }

  if (priceTier !== undefined && priceTier !== null) {
    throw new Error("price tier is not supported for this product");
  }

  return {
    productId: definition.productId,
    productName: definition.productName,
    amount: definition.amount,
    currency: definition.currency,
    credits: definition.credits,
    interval: definition.interval,
    validMonths: definition.validMonths,
  };
}
