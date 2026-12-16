"use client";

import { Button } from "@/components/ui/button";
import { useAppContext } from "@/contexts/app";
import { useEffect, useState } from "react";
import { Gift, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { DAILY_MUSIC_FREE_SONGS } from "@/lib/daily-music-allowance-policy";

type AllowanceState = {
  eligible: boolean;
  authenticated?: boolean;
  usedToday?: boolean;
};

const TOAST_KEY = "daily-music-allowance-toast-v1";

export function DailyMusicAllowanceNotice() {
  const { user, openSignModal, openPricingModal } = useAppContext();
  const [state, setState] = useState<AllowanceState | null>(null);

  useEffect(() => {
    if (DAILY_MUSIC_FREE_SONGS <= 0) return;
    let cancelled = false;
    fetch("/api/daily-music-allowance", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((result) => {
        if (!cancelled && result?.code === 0 && result.data?.eligible) {
          setState(result.data);
          const today = new Date().toISOString().slice(0, 10);
          if (window.localStorage.getItem(TOAST_KEY) !== today) {
            window.localStorage.setItem(TOAST_KEY, today);
            toast.info("10 daily credits · 1 song per day", {
              description: "100% royalty-free for commercial use.",
              duration: 6000,
              action: {
                label: user ? "Upgrade" : "Sign up free",
                onClick: () => user
                  ? openPricingModal("daily_music_allowance_toast")
                  : openSignModal("daily_music_allowance_toast"),
              },
            });
          }
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [openPricingModal, openSignModal, user]);

  if (DAILY_MUSIC_FREE_SONGS <= 0 || !state?.eligible) return null;

  const usedToday = Boolean(state.usedToday);
  return (
    <div className="w-full border-b border-emerald-400/15 bg-[#111713] px-3 py-2 sm:px-6">
      <div className="mx-auto flex max-w-6xl items-center justify-center gap-2 text-center text-xs sm:gap-3 sm:text-sm">
        {usedToday ? <Sparkles className="h-4 w-4 shrink-0 text-emerald-300" /> : <Gift className="h-4 w-4 shrink-0 text-emerald-300" />}
        <span className="min-w-0 text-zinc-200">
          {usedToday ? (
            <><span className="font-semibold text-emerald-300">Today&apos;s free song is used.</span><span className="hidden sm:inline"> More generations are available with an upgrade.</span></>
          ) : (
            <><span className="hidden sm:inline">10 daily credits · 1 song per day · 100% royalty-free for commercial use</span><span className="sm:hidden">1 free song daily · Royalty-free</span></>
          )}
        </span>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-7 shrink-0 rounded-full border-emerald-400/70 px-3 text-xs font-semibold text-emerald-300 hover:bg-emerald-400/10 hover:text-emerald-200"
          onClick={() => user ? openPricingModal("daily_music_allowance_banner") : openSignModal("daily_music_allowance_banner")}
        >
          {usedToday ? "Upgrade" : user ? "Upgrade" : "Sign up free"}
        </Button>
      </div>
    </div>
  );
}
