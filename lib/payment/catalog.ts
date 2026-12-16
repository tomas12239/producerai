import catalog from "@/data/waffo-product-catalog.json";

export type PaymentProduct = {
  product_id: string;
  checkout_product_id: string;
  stripe_product_id: string;
  product_name: string;
  amount: number;
  currency: string;
  credits: number;
  valid_months: number | null;
  interval: "week" | "month" | "year" | "one-time";
  price_tier?: number;
};

export function getPaymentProduct(productId: string): PaymentProduct | undefined {
  const product = catalog.products.find((item) => item.businessProductId === productId)
    || catalog.products.find((item) => item.localProductId === productId);
  if (!product) return undefined;
  const isSlider = product.businessProductId !== product.localProductId;
  const interval = product.type === "onetime"
    ? "one-time"
    : product.billingPeriod === "yearly"
      ? "year"
      : product.billingPeriod === "weekly" ? "week" : "month";
  return {
    product_id: product.businessProductId,
    checkout_product_id: product.localProductId,
    stripe_product_id: isSlider ? `${product.localProductId}_custom` : product.localProductId,
    product_name: product.name,
    amount: product.amount,
    currency: product.currency,
    credits: product.credits,
    valid_months: product.validMonths,
    interval,
    price_tier: isSlider
      ? interval === "year" ? product.amount / 12 : product.amount
      : undefined,
  };
}
