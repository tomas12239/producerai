"use client";

import { useRef, useState } from "react";
import { Check, CreditCard, Download, Loader2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useAppContext } from "@/contexts/app";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { WaffoPricingCheckout } from "@/components/waffo/waffo-pricing-checkout";
import { collectDeviceInfo } from "@/lib/device-info";
import { getClientBrowserFingerprint } from "@/lib/guest-client";
import {
  buildCheckoutExitReturnUrl,
  createProviderCheckoutAttemptId,
} from "@/lib/payment/checkout-exit-return";
import {
  isStripeCheckoutAllowedForInterval,
  STRIPE_CHECKOUT_ENABLED,
  WAFFO_CHECKOUT_ENABLED,
} from "@/lib/payment/provider-availability";
import { resolveWaffoProduct } from "@/lib/waffo-pricing";
import { toast } from "sonner";

export default function DownloadCheckout({ onMore }: { onMore: (oneTime: boolean) => void }) {
  const { user, openSignModal, setShowPricingModal, setPricingModalContext, setPricingModalReason, pricingModalContext } = useAppContext();
  const t = useTranslations("mobile_starter_pricing_modal");
  const copy = useTranslations();
  const locale = useLocale();
  const [selected, choose] = useState("starter_pack");
  const [busy, setBusy] = useState(false);
  const [stripeBusy, setStripeBusy] = useState(false);
  const stripeInFlightRef = useRef(false);
  const plans = ["starter_pack", "lite_monthly"].map(id => resolveWaffoProduct(id)!);
  const money = (plan: typeof plans[number]) =>
    new Intl.NumberFormat(locale, { style: "currency", currency: plan.currency }).format(plan.amount / 100);
  const current = plans.find(plan => plan.businessProductId === selected)!;
  const currentInterval = current.type === "onetime" ? "one-time" : "month";
  const showStripeForCurrent =
    STRIPE_CHECKOUT_ENABLED && isStripeCheckoutAllowedForInterval(currentInterval);
  const anyBusy = busy || stripeBusy;
  const close = () => {
    if (anyBusy) return;
    setShowPricingModal(false);
    setPricingModalContext(null);
    setPricingModalReason(null);
  };

  const handleStripeCheckout = async () => {
    if (anyBusy || stripeInFlightRef.current) return;
    stripeInFlightRef.current = true;
    setStripeBusy(true);
    let navigating = false;
    try {
      const checkoutAttemptId = createProviderCheckoutAttemptId("stripe");
      const browserFp = getClientBrowserFingerprint();
      const interval = current.type === "onetime" ? "one-time" : "month";
      const cancelUrl = buildCheckoutExitReturnUrl({
        currentUrl: window.location.href,
        checkoutAttemptId,
        productId: current.localProductId,
        provider: "stripe",
      });
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(browserFp ? { "x-guest-browser-fp": browserFp } : {}),
        },
        body: JSON.stringify({
          product_id: current.localProductId,
          product_name: current.name,
          credits: current.credits,
          interval,
          amount: current.amount,
          currency: current.currency,
          valid_months: current.validMonths,
          locale,
          device_info: collectDeviceInfo(),
          browser_fp: browserFp || undefined,
          checkout_attempt_id: checkoutAttemptId,
          cancel_url: cancelUrl,
          analytics_context: {
            ...pricingModalContext,
            pricing_surface: "download_gate",
            product_id: current.localProductId,
            payment_method: "stripe_card",
          },
        }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || payload?.code !== 0 || !payload?.data?.checkout_url) {
        throw new Error(payload?.message || "Stripe checkout failed");
      }
      navigating = true;
      window.location.assign(payload.data.checkout_url);
    } catch (error) {
      console.error("[DownloadCheckout] Stripe checkout failed", error);
      toast.error(<span>{t("checkout_failed")}</span>);
    } finally {
      if (!navigating) {
        stripeInFlightRef.current = false;
        setStripeBusy(false);
      }
    }
  };

  return (
    <Dialog open onOpenChange={close}>
      <DialogContent overlayClassName="!z-[9999]" dir={locale === "ar" ? "rtl" : "ltr"}
        className="!z-[10000] max-h-[94dvh] w-[calc(100%-24px)] max-w-[460px] gap-4 overflow-y-auto rounded-2xl border-white/15 bg-[#151513] p-5 text-white sm:rounded-2xl sm:p-6">
        <div className="pe-5">
          <Download className="mb-3 size-6 text-amber-400" aria-hidden />
          <DialogTitle className="text-xl font-bold">{copy("upload.generation_progress.download_music")}</DialogTitle>
          <DialogDescription className="mt-1 text-sm text-stone-300">
            {copy("sign_modal.feature_downloads")} · {copy("sign_modal.feature_commercial")}
          </DialogDescription>
        </div>
        <div role="group" aria-label={t("plan_selector_label")} className="grid gap-2">
          {plans.map(plan => {
            const once = plan.type === "onetime";
            const active = selected === plan.businessProductId;
            return (
              <button key={plan.businessProductId} type="button" aria-pressed={active} disabled={anyBusy}
                onClick={() => choose(plan.businessProductId)}
                className={`rounded-xl border p-3 text-start focus-visible:outline focus-visible:outline-2 focus-visible:outline-white ${active ? "border-amber-400 bg-amber-400/10" : "border-white/20 hover:border-white/50"}`}>
                <span className="flex flex-wrap items-center justify-between gap-1 font-bold">
                  <span className="flex items-center gap-2">
                    <span className={`grid size-4 place-items-center rounded-full border ${active ? "border-amber-400 bg-amber-400 text-black" : "border-stone-400"}`}>
                      {active && <Check className="size-3" aria-hidden />}
                    </span>
                    {t(once ? "one_time_option" : "monthly_option")}
                  </span>
                  <span translate="no">{money(plan)}</span>
                </span>
                <span className="mt-1 block text-xs leading-5 text-stone-300">
                  {t("credits", { credits: plan.credits.toLocaleString(locale) })} · {t(once ? "no_renewal" : "renews_monthly")}
                </span>
              </button>
            );
          })}
        </div>
        {/* Mobile: Stripe 1-tap Apple Pay / Google Pay first for one-time; Desktop: Waffo primary first; Subscriptions stay on Waffo */}
        <div className="flex flex-col-reverse gap-2.5 md:flex-col">
          {WAFFO_CHECKOUT_ENABLED && (
            <WaffoPricingCheckout productId={selected} isAuthenticated={Boolean(user && user.signin_type !== "guest")}
              onBusyChange={setBusy} onRequireLogin={() => { setShowPricingModal(false); openSignModal("download_gate"); }}
              label={`${t("checkout_cta")} · ${money(current)}`} />
          )}
          {showStripeForCurrent && (
            <div className="flex flex-col gap-1">
              <Button
                type="button"
                disabled={anyBusy}
                onClick={handleStripeCheckout}
                className="min-h-[48px] w-full rounded-xl border border-amber-200/70 bg-gradient-to-r from-[#ff8a00] via-[#ffb000] to-[#ffd166] px-4 py-3 text-sm font-black text-stone-950 shadow-[0_12px_28px_rgba(255,154,0,0.3)] hover:brightness-105 disabled:opacity-60 md:min-h-[44px] md:border-white/20 md:bg-none md:bg-white/[0.06] md:font-bold md:text-stone-100 md:shadow-none md:hover:bg-white/[0.12]"
              >
                {stripeBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                <span>
                  {stripeBusy ? (
                    t("processing")
                  ) : (
                    <>
                      <span translate="no">Apple Pay / Card</span>
                      <span translate="no"> · {money(current)}</span>
                    </>
                  )}
                </span>
              </Button>
              <p className="pointer-events-none select-none text-center text-[11px] leading-4 text-stone-300 md:hidden">
                <span>Apple Pay · Google Pay · Card</span>
              </p>
            </div>
          )}
        </div>
        <button type="button" className="min-h-10 text-sm text-stone-300 underline underline-offset-4 hover:text-white" disabled={anyBusy} onClick={() => onMore(current.type === "onetime")}>
          {t("view_more_plans")}
        </button>
      </DialogContent>
    </Dialog>
  );
}
