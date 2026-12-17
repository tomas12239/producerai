/**
 * Pre-hydration click capture & replay helpers for slow-network resilience.
 * Pure TypeScript (no path aliases) so it can be directly unit-tested in Node.
 */

export const PREHYDRATION_CHECKOUT_ATTR = "data-prehydration-checkout";
export const PREHYDRATION_TAB_ATTR = "data-prehydration-tab";
export const PREHYDRATION_PENDING_ATTR = "data-prehydration-pending";
export const PREHYDRATION_MAX_AGE_MS = 15_000;

export interface PendingPrehydrationCheckout {
  key: string;
  ts: number;
}

export interface PendingPrehydrationTab {
  group: string;
  ts: number;
}

declare global {
  interface Window {
    __producerHydrated?: boolean;
    __producerPrehydrationGuardInstalled?: boolean;
    __producerPendingCheckout?: PendingPrehydrationCheckout | null;
    __producerPendingTab?: PendingPrehydrationTab | null;
    __producerPrehydrationConsumedAt?: number;
  }
}

export function buildPrehydrationCheckoutKey(
  provider: "waffo" | "stripe",
  productId?: string | null,
): string {
  const cleanId = (productId || "").trim();
  return cleanId ? `${provider}:${cleanId}` : "";
}

export function formatUsdMinorPrice(amountMinor: number): string {
  if (!Number.isFinite(amountMinor) || amountMinor <= 0) {
    return "$0.00";
  }
  return `$${(amountMinor / 100).toFixed(2)}`;
}

export function clearPrehydrationPendingVisuals(doc?: Document | null): void {
  const targetDoc = doc ?? (typeof document !== "undefined" ? document : null);
  if (!targetDoc || typeof targetDoc.querySelectorAll !== "function") return;
  const nodes = targetDoc.querySelectorAll(`[${PREHYDRATION_PENDING_ATTR}="1"]`);
  nodes.forEach((node) => {
    node.removeAttribute(PREHYDRATION_PENDING_ATTR);
  });
}

/**
 * Atomically consume a queued pre-hydration checkout click if it matches `expectedKey`
 * and was recorded within `PREHYDRATION_MAX_AGE_MS`. Fires at most once.
 */
export function consumePendingPrehydrationCheckout(
  expectedKey: string,
  now: number = Date.now(),
  win?: Window | null,
  doc?: Document | null,
): boolean {
  const targetWin = win ?? (typeof window !== "undefined" ? window : null);
  if (!targetWin || !expectedKey) return false;
  const pending = targetWin.__producerPendingCheckout;
  if (!pending || typeof pending.key !== "string" || typeof pending.ts !== "number") {
    return false;
  }
  const age = now - pending.ts;
  if (age < 0 || age > PREHYDRATION_MAX_AGE_MS) {
    targetWin.__producerPendingCheckout = null;
    clearPrehydrationPendingVisuals(doc);
    return false;
  }
  if (pending.key !== expectedKey) {
    return false;
  }
  targetWin.__producerPendingCheckout = null;
  targetWin.__producerPrehydrationConsumedAt = now;
  clearPrehydrationPendingVisuals(doc);
  return true;
}

export function hasRecentPrehydrationInteraction(
  now: number = Date.now(),
  win?: Window | null,
): boolean {
  const targetWin = win ?? (typeof window !== "undefined" ? window : null);
  if (!targetWin) return false;
  if (targetWin.__producerPendingCheckout || targetWin.__producerPendingTab) {
    return true;
  }
  const consumedAt = targetWin.__producerPrehydrationConsumedAt;
  return typeof consumedAt === "number" && now - consumedAt >= 0 && now - consumedAt <= PREHYDRATION_MAX_AGE_MS;
}

/**
 * Atomically consume a queued pre-hydration billing-cycle tab selection.
 */
export function consumePendingPrehydrationTab(
  now: number = Date.now(),
  win?: Window | null,
): string | null {
  const targetWin = win ?? (typeof window !== "undefined" ? window : null);
  if (!targetWin) return null;
  const pending = targetWin.__producerPendingTab;
  if (!pending || typeof pending.group !== "string" || typeof pending.ts !== "number") {
    return null;
  }
  targetWin.__producerPendingTab = null;
  const age = now - pending.ts;
  if (age < 0 || age > PREHYDRATION_MAX_AGE_MS) {
    return null;
  }
  return pending.group || null;
}

/**
 * Marks the React app as hydrated so the inline capture listener immediately stops
 * intercepting clicks. Leaves any unconsumed pending checkout intact for a short grace
 * window in case a nested component mounts one tick later, then clears stale visuals.
 */
export function markProducerAppHydrated(
  win?: Window | null,
  doc?: Document | null,
): void {
  const targetWin = win ?? (typeof window !== "undefined" ? window : null);
  if (!targetWin) return;
  targetWin.__producerHydrated = true;
  if (!targetWin.__producerPendingCheckout) {
    clearPrehydrationPendingVisuals(doc);
  } else if (typeof targetWin.setTimeout === "function") {
    targetWin.setTimeout(() => {
      if (targetWin.__producerPendingCheckout) {
        const age = Date.now() - targetWin.__producerPendingCheckout.ts;
        if (age > 2500) {
          targetWin.__producerPendingCheckout = null;
          clearPrehydrationPendingVisuals(doc);
        }
      } else {
        clearPrehydrationPendingVisuals(doc);
      }
    }, 2600);
  }
}

/**
 * Tiny ES5 inline script injected into <head> so clicks on SSR checkout CTA buttons
 * or billing-cycle tabs during slow-network hydration are captured with immediate
 * visual feedback and replayed automatically as soon as React hydrates.
 */
export const PREHYDRATION_INLINE_BOOTSTRAP_SCRIPT = `
(function () {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (window.__producerPrehydrationGuardInstalled) return;
  window.__producerPrehydrationGuardInstalled = true;

  var clearPending = function () {
    try {
      var prev = document.querySelectorAll('[${PREHYDRATION_PENDING_ATTR}="1"]');
      for (var i = 0; i < prev.length; i++) {
        prev[i].removeAttribute("${PREHYDRATION_PENDING_ATTR}");
      }
    } catch (e) {}
  };

  document.addEventListener("click", function (event) {
    if (window.__producerHydrated) return;
    var target = event && event.target;
    if (!target || typeof target.closest !== "function") return;

    var tabEl = target.closest("[${PREHYDRATION_TAB_ATTR}]");
    if (tabEl) {
      var group = tabEl.getAttribute("${PREHYDRATION_TAB_ATTR}");
      if (group) {
        window.__producerPendingTab = { group: group, ts: Date.now() };
      }
      return;
    }

    var btn = target.closest("[${PREHYDRATION_CHECKOUT_ATTR}]");
    if (!btn || btn.disabled || btn.getAttribute("aria-disabled") === "true") return;
    var key = btn.getAttribute("${PREHYDRATION_CHECKOUT_ATTR}");
    if (!key) return;

    event.preventDefault();
    event.stopPropagation();
    clearPending();
    btn.setAttribute("${PREHYDRATION_PENDING_ATTR}", "1");
    window.__producerPendingCheckout = { key: key, ts: Date.now() };

    window.setTimeout(function () {
      if (
        !window.__producerHydrated &&
        window.__producerPendingCheckout &&
        Date.now() - window.__producerPendingCheckout.ts >= ${PREHYDRATION_MAX_AGE_MS}
      ) {
        window.__producerPendingCheckout = null;
        clearPending();
      }
    }, ${PREHYDRATION_MAX_AGE_MS} + 250);
  }, true);
})();
`.trim();
