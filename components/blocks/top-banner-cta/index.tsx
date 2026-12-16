"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useAppContext } from "@/contexts/app";
import { useRouter } from "@/i18n/routing";
import { Button } from "@/components/ui/button";
import { X, Users, Gift, Sparkles } from "lucide-react";

const COOKIE_NAME = "top-banner-cta-dismissed";
const COOKIE_DAYS = 1;
const SPOTS_LEFT = 32;
const THIRTY_MINUTES = 30 * 60 * 1000;

interface TimeLeft {
  minutes: number;
  seconds: number;
  centiseconds: number;
}

const ChristmasTree = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M12 1 L12.8 4.5 L16.5 4.5 L13.5 6.5 L14.3 10 L12 8 L9.7 10 L10.5 6.5 L7.5 4.5 L11.2 4.5 Z" fill="#5EEAD4" stroke="#5EEAD4" />
    <path d="M12 5 L8 10 L16 10 Z" fill="#14B8A6" stroke="#14B8A6" />
    <path d="M12 9 L6 15 L18 15 Z" fill="#14B8A6" stroke="#14B8A6" />
    <rect x="10.5" y="15" width="3" height="2.5" fill="#0F766E" stroke="#0F766E" />
  </svg>
);

export default function TopBannerCta() {
  const { openPricingModal } = useAppContext();
  const router = useRouter();
  const t = useTranslations("banner");
  const commonT = useTranslations("common");
  const [open, setOpen] = useState(true);
  const [timeLeft, setTimeLeft] = useState<TimeLeft>({ minutes: 29, seconds: 53, centiseconds: 50 });
  const deadlineRef = useRef<number>(Date.now() + THIRTY_MINUTES);

  useEffect(() => {
    const dismissed = document.cookie
      .split("; ")
      .find((row) => row.startsWith(`${COOKIE_NAME}=`));
    if (dismissed) setOpen(false);
  }, []);

  const getTimeLeft = (remainingMs: number): TimeLeft => {
    const displayMs = Math.max(remainingMs - 10, 0);
    return {
      minutes: Math.floor(displayMs / (1000 * 60)),
      seconds: Math.floor((displayMs / 1000) % 60),
      centiseconds: Math.floor((displayMs % 1000) / 10),
    };
  };

  useEffect(() => {
    const tick = () => {
      const now = Date.now();
      let remaining = deadlineRef.current - now;
      if (remaining <= 0) {
        deadlineRef.current = now + THIRTY_MINUTES;
        remaining = deadlineRef.current - now;
      }
      setTimeLeft(getTimeLeft(remaining));
    };
    tick();
    const interval = setInterval(tick, 10);
    return () => clearInterval(interval);
  }, []);

  const formatNumber = (num: number, digits = 2) => num.toString().padStart(digits, "0");

  if (!open) return null;

  const handleClose = () => {
    setOpen(false);
    const d = new Date();
    d.setDate(d.getDate() + COOKIE_DAYS);
    document.cookie = `${COOKIE_NAME}=true; Path=/; SameSite=Lax; Expires=${d.toUTCString()}`;
  };

  const handleClaimClick = () => {
    if (process.env.NEXT_PUBLIC_USE_PRICING_MODAL === "true") {
      openPricingModal("top_banner_cta", {
        reason: "promotion",
        tool: "music_generator",
      });
    } else {
      router.push("/pricing");
    }
  };

  return (
    <div className="block">
      <div className="w-full bg-gradient-to-r from-purple-300 via-pink-200 to-indigo-300 shadow-[0_1px_0_rgba(255,255,255,0.35)_inset] py-2 md:py-1">
        <div className="relative mx-auto max-w-[1400px] h-auto md:h-14 px-2.5 md:px-4">
          <div className="flex flex-wrap items-center justify-center gap-1.5 md:gap-3 h-full py-1.5 md:py-0">
            {/* Countdown: 29 : 53 : 50 */}
            <div className="flex items-center gap-0.5 md:gap-1">
              <div className="bg-black text-white rounded-md px-1.5 py-0.5 min-w-[32px] md:min-w-[40px] text-center">
                <span className="text-xs md:text-base font-bold tabular-nums">{formatNumber(timeLeft.minutes)}</span>
              </div>
              <span className="text-white font-bold text-xs md:text-base">:</span>
              <div className="bg-black text-white rounded-md px-1.5 py-0.5 min-w-[32px] md:min-w-[40px] text-center">
                <span className="text-xs md:text-base font-bold tabular-nums">{formatNumber(timeLeft.seconds)}</span>
              </div>
              <span className="text-white font-bold text-xs md:text-base">:</span>
              <div className="bg-black text-white rounded-md px-1.5 py-0.5 min-w-[32px] md:min-w-[40px] text-center">
                <span className="text-xs md:text-base font-bold tabular-nums">{formatNumber(timeLeft.centiseconds)}</span>
              </div>
            </div>

            <Gift className="h-4 w-4 md:h-5 md:w-5 text-white flex-shrink-0" />

            {/* Limited Offer */}
            <div className="flex items-center gap-1 bg-black text-white rounded-full px-2 py-1 md:px-3 md:py-1">
              <Sparkles className="h-3 w-3 md:h-4 md:w-4 text-teal-200 flex-shrink-0" />
              <span className="text-[10px] md:text-sm font-semibold whitespace-nowrap">{t("limited_offer")}</span>
            </div>

            {/* 32 spots left */}
            <div className="flex items-center gap-1 bg-white rounded-full px-2 py-1 md:px-3 md:py-1">
              <Users className="h-3 w-3 md:h-4 md:w-4 text-red-600 flex-shrink-0" />
              <span className="text-[10px] md:text-sm font-semibold text-red-600 whitespace-nowrap">
                {t("spots_left", { count: SPOTS_LEFT })}
              </span>
            </div>

            <ChristmasTree className="h-5 w-5 md:h-7 md:w-7 text-white flex-shrink-0" />

            {/* Get 50% OFF on Annual Plans */}
            <div className="text-white text-xs md:text-base font-semibold whitespace-nowrap px-0.5">
              {t("get_50_off_annual")}
            </div>

            <Gift className="h-4 w-4 md:h-5 md:w-5 text-white flex-shrink-0" />

            {/* CTA Button */}
            <Button
              size="sm"
              className="h-7 md:h-9 px-3 md:px-5 text-xs md:text-sm bg-teal-600 text-white hover:bg-teal-500 font-bold rounded-full whitespace-nowrap border-0 shadow-sm"
              onClick={handleClaimClick}
            >
              <span>{t("get_50_off_now")}</span>
            </Button>

            {/* Close */}
            <button
              type="button"
              aria-label={commonT("close")}
              className="p-1 rounded-md hover:bg-white/20 text-white ml-0.5"
              onClick={handleClose}
            >
              <X className="h-4 w-4 md:h-5 md:w-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
