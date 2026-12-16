import type { Order } from "@/types/order";

type WaffoPeriodData = {
  currentPeriodStart?: string;
  currentPeriodEnd?: string;
  paymentDate?: string;
};

function utcTimestamp(value?: string) {
  if (!value) return undefined;
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? `${value}T00:00:00.000Z`
    : value;
  const timestamp = Date.parse(normalized);
  return Number.isFinite(timestamp) ? timestamp : undefined;
}

function billingMonths(order: Order) {
  if (
    Number.isSafeInteger(order.valid_months) &&
    Number(order.valid_months) > 0
  ) {
    return Number(order.valid_months);
  }
  if (order.interval === "year") return 12;
  if (order.interval === "month") return 1;
  throw new Error("Waffo subscription billing interval is invalid");
}

function addUtcMonths(timestamp: number, months: number) {
  const source = new Date(timestamp);
  const target = new Date(
    Date.UTC(
      source.getUTCFullYear(),
      source.getUTCMonth() + months,
      1,
      source.getUTCHours(),
      source.getUTCMinutes(),
      source.getUTCSeconds(),
      source.getUTCMilliseconds(),
    ),
  );
  const lastDay = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0),
  ).getUTCDate();
  target.setUTCDate(Math.min(source.getUTCDate(), lastDay));
  return target.getTime();
}

/** Resolve the entitlement window from Waffo's paid-event snapshot. */
export function resolveWaffoPaidPeriod(
  order: Order,
  data: WaffoPeriodData,
  eventTimestamp: string,
) {
  const periodStart = utcTimestamp(
    data.currentPeriodStart || data.paymentDate || eventTimestamp,
  );
  if (periodStart === undefined) {
    throw new Error("Waffo subscription payment date is invalid");
  }

  const explicitEnd = utcTimestamp(data.currentPeriodEnd);
  const periodEnd =
    explicitEnd ?? addUtcMonths(periodStart, billingMonths(order));
  if (periodEnd <= periodStart) {
    throw new Error("Waffo subscription billing period is invalid");
  }

  return {
    periodStart: Math.floor(periodStart / 1000),
    periodEnd: Math.floor(periodEnd / 1000),
    expiredAt: new Date(periodEnd + 24 * 60 * 60 * 1000 - 1).toISOString(),
  };
}
