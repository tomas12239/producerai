"use client";

import React from "react";
import { BadgeCheck, Check, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";

export default function PricingOfferBanner() {
  const t = useTranslations("pricing.offer_banner");

  const handleAnnualCtaClick = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("pricing:set-group", { detail: "yearly" }));
    }
  };

  return (
    <section className="py-6 md:py-7">
      <div className="container mx-auto px-4 md:px-5 max-w-4xl">
        <div className="relative overflow-hidden rounded-2xl border border-orange-400/25 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 shadow-xl text-white">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_10%_20%,rgba(234,88,12,0.18),transparent_35%),radial-gradient(circle_at_85%_10%,rgba(251,146,60,0.18),transparent_30%),radial-gradient(circle_at_50%_80%,rgba(249,115,22,0.12),transparent_32%)]" />
          <div className="absolute inset-px rounded-[18px] border border-orange-400/30" />

          <div className="relative z-10 px-4 py-5 md:px-6 md:py-6 flex flex-col items-center gap-4">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Badge icon={<ShieldCheck className="h-4 w-4" />} text={t("badge_limited")} />
              <Badge
                icon={<BadgeCheck className="h-4 w-4" />}
                text={t("badge_active")}
                variant="success"
              />
            </div>

            <div className="text-center space-y-2">
              <h2 className="text-2xl sm:text-3xl md:text-[34px] font-bold tracking-tight leading-tight">
                <span>{t("title")}</span>{" "}
                <span className="text-orange-400 drop-shadow-lg">{t("discount")}</span>
              </h2>
              <p className="text-sm md:text-base text-orange-50/80 max-w-3xl mx-auto">
                {t("subtitle")}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 w-full max-w-2xl text-sm md:text-base text-white/90">
              <Pill text={t("pill_no_fees")} />
              <Pill text={t("pill_cancel")} />
              <Pill text={t("pill_money_back")} />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                href="#pricing"
                onClick={handleAnnualCtaClick}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-orange-500 px-6 md:px-7 py-3 text-base md:text-lg font-semibold text-slate-900 shadow-lg shadow-orange-500/30 transition hover:-translate-y-0.5 hover:bg-orange-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300"
                aria-label={t("cta_aria")}
              >
                <span>{t("cta")}</span>
                <span aria-hidden>→</span>
              </Link>
              <Link
                href="/commercial-license"
                className="inline-flex items-center justify-center rounded-full border border-white/20 bg-white/5 px-5 py-3 text-sm font-medium text-white/90 transition hover:border-orange-300/60 hover:bg-white/10"
              >
                Commercial License Details
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Badge({
  icon,
  text,
  variant = "default",
}: {
  icon: React.ReactNode;
  text: string;
  variant?: "default" | "success";
}) {
  const base = "inline-flex items-center gap-2 rounded-full px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-semibold border";
  const styles =
    variant === "success"
      ? "bg-orange-900/40 text-orange-100 border-orange-300/40"
      : "bg-slate-800/60 text-orange-50 border-orange-300/30";

  return (
    <span className={`${base} ${styles}`}>
      {icon}
      <span>{text}</span>
    </span>
  );
}

function Pill({ text }: { text: string }) {
  return (
    <div className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 sm:px-4 sm:py-3 shadow-sm backdrop-blur-sm">
      <Check className="h-4 w-4 text-orange-300 flex-shrink-0" />
      <span>{text}</span>
    </div>
  );
}
