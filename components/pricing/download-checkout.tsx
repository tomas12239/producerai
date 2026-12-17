"use client";

import { useState } from "react";
import { Check, Download } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useAppContext } from "@/contexts/app";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { WaffoPricingCheckout } from "@/components/waffo/waffo-pricing-checkout";
import { resolveWaffoProduct } from "@/lib/waffo-pricing";

export default function DownloadCheckout({ onMore }: { onMore: (oneTime: boolean) => void }) {
  const { user, openSignModal, setShowPricingModal, setPricingModalContext, setPricingModalReason } = useAppContext();
  const t = useTranslations("mobile_starter_pricing_modal");
  const copy = useTranslations();
  const locale = useLocale();
  const [selected, choose] = useState("starter_pack");
  const [busy, setBusy] = useState(false);
  const plans = ["starter_pack", "lite_monthly"].map(id => resolveWaffoProduct(id)!);
  const money = (plan: typeof plans[number]) =>
    new Intl.NumberFormat(locale, { style: "currency", currency: plan.currency }).format(plan.amount / 100);
  const current = plans.find(plan => plan.businessProductId === selected)!;
  const close = () => {
    if (busy) return;
    setShowPricingModal(false);
    setPricingModalContext(null);
    setPricingModalReason(null);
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
              <button key={plan.businessProductId} type="button" aria-pressed={active} disabled={busy}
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
        <WaffoPricingCheckout productId={selected} isAuthenticated={Boolean(user && user.signin_type !== "guest")}
          onBusyChange={setBusy} onRequireLogin={() => { setShowPricingModal(false); openSignModal("download_gate"); }}
          label={`${t("checkout_cta")} · ${money(current)}`} />
        <button type="button" className="min-h-10 text-sm text-stone-300 underline underline-offset-4 hover:text-white" disabled={busy} onClick={() => onMore(current.type === "onetime")}>
          {t("view_more_plans")}
        </button>
      </DialogContent>
    </Dialog>
  );
}
