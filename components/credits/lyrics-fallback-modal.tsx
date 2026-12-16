"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { useAppContext } from "@/contexts/app";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { ArrowRight, Sparkles } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

export default function LyricsFallbackModal() {
  const t = useTranslations("low_credit_lyrics_modal");
  const locale = useLocale();
  const router = useRouter();
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const {
    showLyricsFallbackModal,
    setShowLyricsFallbackModal,
    openPricingModal,
  } = useAppContext();

  const lyricsPath =
    locale === "en" ? "/tools/ai-lyrics-generator" : `/${locale}/tools/ai-lyrics-generator`;

  const handleLyricsClick = () => {
    setShowLyricsFallbackModal(false);
    router.push(lyricsPath);
  };

  const handleUpgradeClick = () => {
    setShowLyricsFallbackModal(false);
    openPricingModal("lyrics_fallback_modal", {
      reason: "insufficient_credits",
      tool: "music_generator",
    });
  };

  const content = (
    <div className="space-y-5">
      <div className="rounded-2xl border border-amber-200/35 bg-amber-50 p-4 text-sm leading-6 text-amber-950 dark:border-amber-300/20 dark:bg-amber-300/10 dark:text-amber-50">
        <span>{t("description")}</span>
      </div>
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <Button
          onClick={handleLyricsClick}
          className="h-11 w-full gap-2 rounded-xl bg-amber-500 px-4 text-sm font-black text-white shadow-[0_16px_34px_rgba(245,158,11,0.24)] hover:bg-amber-600"
        >
          <Sparkles className="h-4 w-4" />
          <span>{t("lyrics_cta")}</span>
        </Button>
        <Button
          onClick={handleUpgradeClick}
          variant="outline"
          className="h-11 w-full rounded-xl px-4 text-sm font-bold sm:w-auto"
        >
          <span>{t("upgrade_cta")}</span>
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </div>
    </div>
  );

  if (isDesktop) {
    return (
      <Dialog
        open={showLyricsFallbackModal}
        onOpenChange={setShowLyricsFallbackModal}
      >
        <DialogContent className="max-w-[440px] p-6">
          <DialogHeader className="space-y-2 text-left">
            <DialogTitle className="text-xl font-black">
              <span>{t("title")}</span>
            </DialogTitle>
            <DialogDescription>
              <span>{t("subtitle")}</span>
            </DialogDescription>
          </DialogHeader>
          {content}
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer
      open={showLyricsFallbackModal}
      onOpenChange={setShowLyricsFallbackModal}
    >
      <DrawerContent className="max-h-[92vh]">
        <DrawerHeader className="text-left">
          <DrawerTitle className="text-xl font-black">
            <span>{t("title")}</span>
          </DrawerTitle>
          <DrawerDescription>
            <span>{t("subtitle")}</span>
          </DrawerDescription>
        </DrawerHeader>
        <div className="px-4 pb-2">{content}</div>
        <DrawerFooter className="pt-2">
          <DrawerClose asChild>
            <Button variant="ghost" className="h-10">
              <span>{t("close_cta")}</span>
            </Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
