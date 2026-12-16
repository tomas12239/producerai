import catalog from "@/data/waffo-product-catalog.json";

export function getWaffoBusinessProductId(productId: string, amount?: number) {
  const normalized = productId.endsWith("_custom")
    ? productId.slice(0, -"_custom".length)
    : productId;
  if (["pro_weekly", "pro_monthly", "pro_yearly"].includes(normalized)) {
    if (!Number.isSafeInteger(amount)) return "";
    return `${normalized}_${amount}`;
  }
  return normalized;
}

export function resolveWaffoProduct(businessProductId: unknown) {
  if (typeof businessProductId !== "string") return undefined;
  return catalog.products.find((product) => product.businessProductId === businessProductId);
}
