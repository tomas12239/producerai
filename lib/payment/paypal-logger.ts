export type PayPalLogLevel = "info" | "warn" | "error";

export function normalizePayPalAttemptId(value: unknown) {
  if (typeof value !== "string") return undefined;
  const normalized = value.trim();
  return /^[A-Za-z0-9_-]{8,80}$/.test(normalized)
    ? normalized
    : undefined;
}

export function getPayPalErrorSummary(error: unknown) {
  if (error instanceof Error) {
    return {
      errorName: error.name,
      errorMessage: error.message.slice(0, 500),
    };
  }

  return {
    errorName: "UnknownError",
    errorMessage: String(error).slice(0, 500),
  };
}

export function logPayPal(
  scope: string,
  event: string,
  details: Record<string, unknown> = {},
  level: PayPalLogLevel = "info",
) {
  const message = `[PayPal][${scope}] ${event}`;
  if (level === "error") {
    console.error(message, details);
    return;
  }
  if (level === "warn") {
    console.warn(message, details);
    return;
  }
  console.info(message, details);
}
