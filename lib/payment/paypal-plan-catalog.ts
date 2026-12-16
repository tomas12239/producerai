import catalog from "@/data/paypal-plan-catalog.json";
import { logPayPal } from "@/lib/payment/paypal-logger";
import type { ResolvedPayPalProduct } from "@/lib/paypal-pricing";
import {
  findEnabledPayPalPlanCatalogEntry,
  PayPalPlanCatalogUnavailableError,
} from "@/models/paypal-plan-catalog";

type PayPalPlanInterval = "WEEK" | "MONTH" | "YEAR";

interface PayPalPlanDefinition {
  planKey: string;
  productId: string;
  priceTier: number | null;
  name: string;
  amount: number;
  credits: number;
  currency: string;
  interval: PayPalPlanInterval;
  intervalCount: number;
}

export interface FixedPayPalPlan {
  productId: string;
  planId: string;
  planStatus: string;
  planKey: string;
  catalogVersion: number;
}

export class PayPalFixedPlanUnavailableError extends Error {
  constructor(message = "This PayPal subscription option is temporarily unavailable") {
    super(message);
    this.name = "PayPalFixedPlanUnavailableError";
  }
}

const planDefinitions = catalog.plans as PayPalPlanDefinition[];

function getPayPalMode(): "sandbox" | "live" {
  return process.env.PAYPAL_MODE === "live" ? "live" : "sandbox";
}

function toPayPalInterval(product: ResolvedPayPalProduct): PayPalPlanInterval {
  if (product.interval === "year") return "YEAR";
  if (product.interval === "month") return "MONTH";
  if (product.interval === "week") return "WEEK";
  throw new PayPalFixedPlanUnavailableError("One-time purchases do not use a billing Plan");
}

function getTrustedDefinition(product: ResolvedPayPalProduct) {
  const priceTier = product.priceTier ?? null;
  const definition = planDefinitions.find(
    (candidate) =>
      candidate.productId === product.productId &&
      candidate.priceTier === priceTier,
  );

  if (!definition) {
    throw new PayPalFixedPlanUnavailableError();
  }

  const mismatched =
    definition.amount !== product.amount ||
    definition.credits !== product.credits ||
    definition.currency.toLowerCase() !== product.currency.toLowerCase() ||
    definition.interval !== toPayPalInterval(product) ||
    definition.intervalCount !== 1;

  if (mismatched) {
    logPayPal(
      "Fixed Plan",
      "trusted_pricing_mismatch",
      {
        productId: product.productId,
        priceTier: product.priceTier,
        planKey: definition.planKey,
      },
      "error",
    );
    throw new PayPalFixedPlanUnavailableError();
  }

  return definition;
}

export async function getFixedPayPalPlan(
  product: ResolvedPayPalProduct,
): Promise<FixedPayPalPlan> {
  const definition = getTrustedDefinition(product);
  const paypalMode = getPayPalMode();

  let record;
  try {
    record = await findEnabledPayPalPlanCatalogEntry({
      paypalMode,
      planKey: definition.planKey,
    });
  } catch (error) {
    if (error instanceof PayPalPlanCatalogUnavailableError) {
      logPayPal(
        "Fixed Plan",
        "catalog_unavailable",
        { productId: product.productId, planKey: definition.planKey, paypalMode },
        "error",
      );
      throw new PayPalFixedPlanUnavailableError();
    }
    throw error;
  }

  if (!record) {
    logPayPal(
      "Fixed Plan",
      "plan_not_provisioned",
      { productId: product.productId, planKey: definition.planKey, paypalMode },
      "error",
    );
    throw new PayPalFixedPlanUnavailableError();
  }

  const recordMismatched =
    record.catalog_version !== catalog.catalogVersion ||
    record.business_product_id !== definition.productId ||
    record.price_tier !== definition.priceTier ||
    record.amount !== definition.amount ||
    record.credits !== definition.credits ||
    record.currency.toLowerCase() !== definition.currency.toLowerCase() ||
    record.billing_interval !== definition.interval ||
    record.interval_count !== definition.intervalCount ||
    !record.paypal_product_id ||
    !record.paypal_plan_id ||
    record.paypal_plan_status !== "ACTIVE";

  if (recordMismatched) {
    logPayPal(
      "Fixed Plan",
      "catalog_integrity_mismatch",
      {
        productId: product.productId,
        planKey: definition.planKey,
        paypalMode,
        paypalPlanStatus: record.paypal_plan_status,
      },
      "error",
    );
    throw new PayPalFixedPlanUnavailableError();
  }

  logPayPal("Fixed Plan", "plan_resolved", {
    productId: product.productId,
    priceTier: product.priceTier,
    planKey: definition.planKey,
    paypalMode,
    paypalPlanId: record.paypal_plan_id,
  });

  return {
    productId: record.paypal_product_id,
    planId: record.paypal_plan_id,
    planStatus: record.paypal_plan_status,
    planKey: record.plan_key,
    catalogVersion: record.catalog_version,
  };
}
