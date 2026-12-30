"use client";

import { type ReactNode } from "react";
import {
  ArrowUpRight,
  BadgeCheck,
  Clock3,
  Crown,
  Download,
  Gauge,
  Music2,
  Sparkles,
  XCircle,
} from "lucide-react";
import { useTranslations } from "next-intl";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { User } from "@/types/user";

type LoginUpgradeOfferModalProps = {
  open: boolean;
  user: User | null;
  onOpenChange: (open: boolean) => void;
  onUpgrade: () => void;
};

export default function LoginUpgradeOfferModal({
  open,
  user,
  onOpenChange,
  onUpgrade,
}: LoginUpgradeOfferModalProps) {
  const t = useTranslations("login_upgrade_offer");
  const currentCredits = Math.max(0, Number(user?.credits?.left_credits ?? 0));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        translate="no"
        className="notranslate max-h-[calc(100svh-20px)] w-[calc(100vw-24px)] max-w-[560px] overflow-y-auto rounded-3xl border border-amber-300/35 bg-[#0f0e0d] px-4 py-5 text-center text-[#f4efe7] shadow-[0_28px_100px_rgba(255,159,10,0.26)] outline-none sm:px-7 sm:py-7 md:px-9 md:py-8 [&>button]:text-amber-100 [&>button]:opacity-80 [&>button:hover]:opacity-100"
      >
        <DialogHeader className="sr-only">
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("subtitle")}</DialogDescription>
        </DialogHeader>

        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl">
          <div className="absolute inset-x-10 -top-16 h-44 bg-[#ff9f0a]/20 blur-3xl" />
          <div className="absolute left-1/2 top-12 h-36 w-36 -translate-x-1/2 rounded-full bg-[#ffc44d]/16 blur-3xl" />
          <div className="absolute -bottom-20 left-8 h-44 w-44 rounded-full bg-[#ff9f0a]/10 blur-3xl" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(255,159,10,0.20),transparent_35%),linear-gradient(150deg,rgba(255,196,77,0.10),transparent_42%,rgba(127,255,25,0.05))]" />
        </div>

        <div className="relative mx-auto flex max-w-[470px] flex-col items-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-amber-300/45 bg-[#2a2114] text-[#ffc44d] shadow-[0_0_42px_rgba(255,159,10,0.32)] sm:h-20 sm:w-20">
            <Music2 className="h-8 w-8 sm:h-10 sm:w-10" />
          </div>

          <div className="mb-3 inline-flex max-w-full items-center gap-1.5 rounded-full border border-amber-300/45 bg-[#2a2114] px-3 py-1 text-xs font-semibold text-[#ffc44d] sm:text-sm">
            <Clock3 className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{t("badge")}</span>
          </div>

          <h2 className="max-w-[430px] text-balance text-2xl font-extrabold leading-tight tracking-normal text-[#fff9ec] sm:text-4xl">
            {t("title")}
          </h2>
          <p className="mt-2 max-w-[400px] text-sm font-semibold leading-6 text-[#c9c0b2] sm:text-base">
            {t("subtitle")}
          </p>

          <button
            type="button"
            onClick={onUpgrade}
            className="mt-5 grid w-full grid-cols-[1fr_auto_1fr] items-center rounded-2xl border border-[#3a3327] bg-black/35 px-4 py-4 shadow-[inset_0_0_24px_rgba(255,159,10,0.08)] transition-colors hover:border-amber-300/45 hover:bg-black/50 sm:px-6"
          >
            <span className="text-right text-sm font-semibold text-[#b8b0a4]">
              {t("current_balance")}
            </span>
            <span className="px-4 text-4xl font-black leading-none text-[#ffc44d] sm:px-5 sm:text-5xl">
              {currentCredits}
            </span>
            <span className="text-left text-sm font-semibold text-[#b8b0a4]">
              {t("credits")}
            </span>
          </button>

          <button
            type="button"
            onClick={onUpgrade}
            className="mt-4 inline-flex max-w-full items-center justify-center gap-2 rounded-2xl border border-[#ffc44d]/30 bg-[#2a2114] px-4 py-3 text-sm font-extrabold text-[#ffc44d] shadow-[0_0_30px_rgba(255,159,10,0.10)] transition-colors hover:border-[#ffc44d]/60 hover:bg-[#382b18] sm:px-6 sm:text-base"
          >
            <ArrowUpRight className="h-5 w-5 shrink-0" />
            <span>{t("offer_line")}</span>
          </button>

          <p className="mt-4 max-w-[430px] text-sm font-medium leading-6 text-[#b8b0a4]">
            {t("body")}
          </p>

          <div className="mt-5 grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
            <Benefit icon={<Crown className="h-4 w-4" />} label={t("benefit_models")} />
            <Benefit icon={<Gauge className="h-4 w-4" />} label={t("benefit_priority")} />
            <Benefit icon={<Download className="h-4 w-4" />} label={t("benefit_downloads")} />
            <Benefit icon={<BadgeCheck className="h-4 w-4" />} label={t("benefit_creations")} />
          </div>

          <Button
            className="mt-6 h-12 w-full rounded-2xl border border-amber-200/70 bg-gradient-to-r from-[#ff8a00] via-[#ffb000] to-[#ffd166] text-sm font-extrabold text-stone-950 shadow-[0_18px_44px_rgba(255,154,0,0.30)] transition-transform hover:scale-[1.01] hover:from-[#ff9f0a] hover:via-[#ffc44d] hover:to-[#ffe08a] sm:h-14 sm:text-base"
            onClick={onUpgrade}
          >
            <span>{t("cta")}</span>
            <ArrowUpRight className="h-4 w-4" />
          </Button>

          <button
            type="button"
            className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#8f8679] transition-colors hover:text-[#c9c0b2]"
            onClick={() => onOpenChange(false)}
          >
            <XCircle className="h-4 w-4" />
            <span>{t("later")}</span>
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Benefit({ icon, label }: { icon: ReactNode; label: string }) {
  return (
    <div className="flex min-h-12 items-center gap-3 rounded-2xl border border-amber-300/18 bg-white/[0.035] px-3 py-2 text-left text-sm font-semibold text-[#d8cfc1]">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#2a2114] text-[#ffc44d]">
        {icon}
      </span>
      <span className="min-w-0 leading-5">{label}</span>
    </div>
  );
}
