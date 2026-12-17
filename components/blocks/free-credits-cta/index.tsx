"use client";

import { Button } from "@/components/ui/button";
import { Gift } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useAppContext } from "@/contexts/app";
import { DEFAULT_FREE_CREDITS } from "@/lib/country-strategy";

export default function FreeCreditsCta() {
  const { user, isUserLoading, openSignModal } = useAppContext();
  const t = useTranslations("header");
  const [freeCredits, setFreeCredits] = useState(DEFAULT_FREE_CREDITS);

  useEffect(() => {
    if (isUserLoading || user) return;

    fetch("/api/trial-credits")
      .then((response) => response.json())
      .then((result) => {
        const credits = result?.data?.credits;
        if (typeof credits === "number") {
          setFreeCredits(credits);
        }
      })
      .catch(() => {
        setFreeCredits(DEFAULT_FREE_CREDITS);
      });
  }, [isUserLoading, user]);

  if (isUserLoading || user || freeCredits <= 0) return null; // 仅向符合赠送条件的未登录访客显示，避免已登录或额度用尽游客闪现误导按钮

  return (
          <Button
            onClick={() => openSignModal("free_credits_cta")}
      className="relative h-auto py-1.5 pl-3 pr-5 bg-gradient-to-r from-orange-400 via-orange-300 to-pink-400 hover:from-orange-500 hover:via-orange-400 hover:to-pink-500 text-white font-bold shadow-lg hover:shadow-xl transition-all border-0 rounded-full overflow-hidden group"
          >
      {/* Decorative circles on the left */}
      <div className="absolute left-2 top-1/2 -translate-y-1/2 flex gap-1">
        <div className="w-2 h-2 rounded-full bg-yellow-300 opacity-70"></div>
        <div className="w-1.5 h-1.5 rounded-full bg-green-400 opacity-60 mt-1"></div>
      </div>
      
      {/* Decorative flowers on the right */}
      <div className="absolute right-2 top-1/2 -translate-y-1/2">
        <div className="w-3 h-3 rounded-full bg-red-400 opacity-80"></div>
        <div className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-pink-500 opacity-70"></div>
      </div>

      {/* Main content */}
      <div className="relative flex items-center gap-2">
        {/* Gift icon with bounce animation */}
        <div className="flex items-center justify-center w-7 h-7 bg-gradient-to-br from-yellow-300 to-orange-400 rounded-lg shadow-md animate-bounce-gift">
          <Gift className="h-3.5 w-3.5 text-white" />
        </div>
        
        {/* Text */}
        <div className="flex flex-col items-start leading-tight">
          <span className="text-xs font-bold tracking-wide drop-shadow-sm">
            {t("get_free_credits", { count: freeCredits })}
              </span>
          <span className="text-[10px] font-semibold opacity-95">
            {t("for_free")}
              </span>
            </div>
      </div>

      {/* Decorative green leaf on the left bottom */}
      <div className="absolute left-6 bottom-0.5 w-3 h-2 bg-green-400 rounded-full opacity-60 -rotate-45"></div>
            </Button>
  );
}
