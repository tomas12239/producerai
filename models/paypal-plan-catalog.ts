import { getSupabaseClient, getTableName } from "@/models/db";

export interface PayPalPlanCatalogRecord {
  id: number;
  paypal_mode: "sandbox" | "live";
  plan_key: string;
  catalog_version: number;
  business_product_id: string;
  price_tier: number | null;
  amount: number;
  credits: number;
  currency: string;
  billing_interval: "WEEK" | "MONTH" | "YEAR";
  interval_count: number;
  paypal_product_id: string;
  paypal_plan_id: string;
  paypal_plan_status: string;
  enabled: boolean;
  created_at: string;
  updated_at: string;
}

export class PayPalPlanCatalogUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PayPalPlanCatalogUnavailableError";
  }
}

function isMissingCatalogTable(error: any) {
  return (
    error?.code === "42P01" ||
    error?.code === "42501" ||
    error?.code === "PGRST205" ||
    /relation .* does not exist|could not find the table|permission denied/i.test(
      error?.message || "",
    )
  );
}

export async function findEnabledPayPalPlanCatalogEntry(params: {
  paypalMode: "sandbox" | "live";
  planKey: string;
}) {
  const { data, error } = await getSupabaseClient()
    .from(getTableName("paypal_plan_catalog"))
    .select("*")
    .eq("paypal_mode", params.paypalMode)
    .eq("plan_key", params.planKey)
    .eq("enabled", true)
    .maybeSingle();

  if (error) {
    if (isMissingCatalogTable(error)) {
      throw new PayPalPlanCatalogUnavailableError(
        "PayPal fixed Plan catalog has not been provisioned",
      );
    }
    throw error;
  }

  return (data as PayPalPlanCatalogRecord | null) || null;
}
