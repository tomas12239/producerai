"use client";

import { Button } from "@/components/ui/button";
import { useAppContext } from "@/contexts/app";
import { ArrowRight, Music2, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect } from "react";

export default function CreationsUpgradeBanner({
  initialHide = false,
}: {
  initialHide?: boolean;
}) {
  const t = useTranslations("creations.upgrade_banner");
  const { openPricingModal, user } = useAppContext();
  const isPaidWithCredits =
    initialHide ||
    (Boolean(user?.credits?.is_recharged) && Number(user?.credits?.left_credits ?? 0) >= 50);

  useEffect(() => {
    if (isPaidWithCredits) return;
    if (typeof window !== "undefined" && (window as any).plausible) {
      (window as any).plausible("PlanPromoShown", {
        props: {
          source: "creations_banner",
          plan: "lite_monthly",
        },
      });
    }
  }, [isPaidWithCredits]);

  if (isPaidWithCredits) {
    return null;
  }

  const handleAddCredits = () => {
    openPricingModal("creations_banner", {
      reason: "promotion",
      tool: "music_generator",
    });
  };

  return (
    <section className="mb-6 overflow-hidden rounded-lg border border-amber-300/30 bg-gradient-to-r from-amber-500/15 via-yellow-500/10 to-background shadow-lg shadow-amber-950/10">
      <div className="grid gap-4 p-4 sm:p-5 lg:grid-cols-[1fr_auto] lg:items-center">
        <div className="flex min-w-0 gap-3 sm:gap-4">
          <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg bg-amber-500 text-black shadow-md shadow-amber-900/20 sm:h-12 sm:w-12">
            <Music2 className="h-5 w-5 sm:h-6 sm:w-6" />
          </div>

          <div className="min-w-0">
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-md border border-amber-300/30 bg-amber-300/10 px-2 py-1 text-xs font-semibold text-amber-100">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{t("eyebrow")}</span>
            </div>
            <h2 className="text-xl font-bold leading-tight text-white sm:text-2xl">
              {t("title")}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-white/75 sm:text-base">
              {t("description")}
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-white/10 bg-black/20 p-3 backdrop-blur sm:p-4 lg:w-[280px]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-white">{t("plan_name")}</p>
              <p className="mt-1 text-xs text-white/60">{t("plan_credits")}</p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-white">{t("plan_price")}</p>
              <p className="text-xs text-white/60">{t("plan_period")}</p>
            </div>
          </div>

          <Button
            onClick={handleAddCredits}
            className="mt-4 h-11 w-full bg-amber-500 text-sm font-bold text-black hover:bg-amber-400"
          >
            <span>{t("cta")}</span>
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
          <p className="mt-2 text-center text-xs text-white/55">
            {t("helper")}
          </p>
        </div>
      </div>
    </section>
  );
}
