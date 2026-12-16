export const WAFFO_RETURN_STORAGE_KEY = "pending_waffo_return";
export const WAFFO_RETURN_TTL_MS = 2 * 60 * 60 * 1000;
export const WAFFO_RETURN_POLL_DELAYS_MS = [1500, 2500, 3500, 5000, 7000] as const;
export const WAFFO_RETURN_FALLBACK_POLL_DELAYS_MS = [2000, 4000] as const;

export type WaffoPaymentReturnParams = {
  orderNo?: string;
};

export type PendingWaffoReturn = {
  orderNo?: string;
  previousLeftCredits: number;
  wasRecharged: boolean;
  storedAt: number;
};

export type WaffoCreditsBaseline = {
  previousLeftCredits: number;
  wasRecharged: boolean;
};

type UserWithCredits = {
  credits?: {
    left_credits?: number;
    is_recharged?: boolean;
  };
} | null | undefined;

export function parseWaffoPaymentReturn(
  search: string,
): WaffoPaymentReturnParams | null {
  if (!search) return null;
  const params = new URLSearchParams(search);
  if (params.get("payment") !== "waffo") return null;
  if (params.get("status") === "cancel" || params.get("from") === "checkout") {
    return null;
  }
  const orderNo = params.get("order_no")?.trim() || undefined;
  return { orderNo };
}

export function rememberPendingWaffoReturn(input: {
  orderNo?: string;
  previousLeftCredits?: number;
  wasRecharged?: boolean;
}) {
  if (typeof window === "undefined") return;
  try {
    const payload: PendingWaffoReturn = {
      orderNo: input.orderNo?.trim() || undefined,
      previousLeftCredits:
        typeof input.previousLeftCredits === "number" &&
        Number.isFinite(input.previousLeftCredits)
          ? input.previousLeftCredits
          : 0,
      wasRecharged: Boolean(input.wasRecharged),
      storedAt: Date.now(),
    };
    window.sessionStorage.setItem(
      WAFFO_RETURN_STORAGE_KEY,
      JSON.stringify(payload),
    );
  } catch {
    // Storage failures must never interrupt checkout redirect.
  }
}

export function readPendingWaffoReturn(
  orderNo?: string,
  now = Date.now(),
): PendingWaffoReturn | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(WAFFO_RETURN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingWaffoReturn>;
    if (
      typeof parsed.storedAt !== "number" ||
      !Number.isFinite(parsed.storedAt) ||
      now - parsed.storedAt < 0 ||
      now - parsed.storedAt > WAFFO_RETURN_TTL_MS
    ) {
      return null;
    }
    const normalizedOrderNo = orderNo?.trim() || undefined;
    const storedOrderNo =
      typeof parsed.orderNo === "string" ? parsed.orderNo.trim() || undefined : undefined;
    if (normalizedOrderNo && storedOrderNo && normalizedOrderNo !== storedOrderNo) {
      return null;
    }
    return {
      orderNo: storedOrderNo,
      previousLeftCredits:
        typeof parsed.previousLeftCredits === "number" &&
        Number.isFinite(parsed.previousLeftCredits)
          ? parsed.previousLeftCredits
          : 0,
      wasRecharged: Boolean(parsed.wasRecharged),
      storedAt: parsed.storedAt,
    };
  } catch {
    return null;
  }
}

export function clearPendingWaffoReturn() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(WAFFO_RETURN_STORAGE_KEY);
  } catch {
    // Ignore storage unavailability.
  }
}

export function hasWaffoPaymentCredited(
  user: UserWithCredits,
  baseline: WaffoCreditsBaseline,
): boolean {
  const credits = user?.credits;
  if (!credits) return false;
  if (!baseline.wasRecharged && Boolean(credits.is_recharged)) {
    return true;
  }
  return (
    typeof credits.left_credits === "number" &&
    Number.isFinite(credits.left_credits) &&
    credits.left_credits > baseline.previousLeftCredits
  );
}

export function stripWaffoReturnParams(urlLike: string): string {
  const url = new URL(urlLike, "https://example.invalid");
  if (
    url.searchParams.get("payment") === "waffo" &&
    url.searchParams.get("status") !== "cancel" &&
    url.searchParams.get("from") !== "checkout"
  ) {
    url.searchParams.delete("payment");
    url.searchParams.delete("order_no");
  }
  return `${url.pathname}${url.search}${url.hash}`;
}
