"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Users, Gift, Sparkles } from "lucide-react";

const THIRTY_MINUTES = 30 * 60 * 1000;
const SPOTS_LEFT = 32;

interface TimeLeft {
  hours: number;
  minutes: number;
  seconds: number;
}

/**
 * Countdown Timer Component
 * 倒计时组件 - 与顶部横幅 CTA 风格一致：黑底白字 HH:MM:SS 倒计时 + Limited Offer + Save on Annual
 */
export default function CountdownTimer() {
  const t = useTranslations("pricing.countdown");
  const [timeLeft, setTimeLeft] = useState<TimeLeft>({ hours: 0, minutes: 29, seconds: 59 });
  const deadlineRef = useRef<number>(Date.now() + THIRTY_MINUTES);

  const getTimeLeft = (remainingMs: number): TimeLeft => {
    const totalSeconds = Math.max(Math.floor(remainingMs / 1000), 0);
    return {
      hours: Math.floor(totalSeconds / 3600),
      minutes: Math.floor((totalSeconds % 3600) / 60),
      seconds: totalSeconds % 60,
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
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, []);

  const formatNumber = (num: number, digits = 2) => num.toString().padStart(digits, "0");

  return (
    <>
      <div className="w-full max-w-5xl mx-auto mb-2.5 px-4">
        <div className="relative rounded-xl bg-gradient-to-r from-orange-500 via-rose-400 to-purple-500 border-2 border-orange-400/50 overflow-hidden shadow-lg">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-shimmer" />

          <div className="relative z-10 py-2 px-3 sm:py-2.5 sm:px-5">
            <div className="flex flex-col md:flex-row items-center justify-between gap-2 md:gap-4">
              {/* 左侧：倒计时 + 礼物 + Limited Offer + Only X spots left */}
              <div className="flex flex-wrap items-center justify-center gap-2 md:gap-3">
                <div className="flex items-center gap-0.5 md:gap-1">
                  <div className="bg-black text-white rounded-md px-1.5 py-0.5 min-w-[36px] md:min-w-[42px] text-center shadow-sm shadow-black/30">
                    <span className="text-sm md:text-lg font-bold tabular-nums leading-none">
                      {formatNumber(timeLeft.hours)}
                    </span>
                  </div>
                  <span className="text-white font-bold text-sm md:text-base leading-none">:</span>
                  <div className="bg-black text-white rounded-md px-1.5 py-0.5 min-w-[36px] md:min-w-[42px] text-center shadow-sm shadow-black/30">
                    <span className="text-sm md:text-lg font-bold tabular-nums leading-none">
                      {formatNumber(timeLeft.minutes)}
                    </span>
                  </div>
                  <span className="text-white font-bold text-sm md:text-base leading-none">:</span>
                  <div className="bg-black text-white rounded-md px-1.5 py-0.5 min-w-[36px] md:min-w-[42px] text-center shadow-sm shadow-black/30">
                    <span className="text-sm md:text-lg font-bold tabular-nums leading-none">
                      {formatNumber(timeLeft.seconds)}
                    </span>
                  </div>
                </div>
                <Gift className="h-4 w-4 md:h-5 md:w-5 text-white flex-shrink-0" />
                <div className="flex items-center gap-1 bg-black text-white rounded-full px-2.5 py-0.5 md:px-3 md:py-1 shadow-sm shadow-black/30">
                  <Sparkles className="h-3.5 w-3.5 md:h-4 md:w-4 text-yellow-300 flex-shrink-0" />
                  <span className="break-words text-center text-[11px] font-semibold leading-tight [overflow-wrap:anywhere] md:text-sm">
                    {t("limited_offer")}
                  </span>
                </div>
                <div className="flex items-center gap-1 bg-white rounded-full px-2 py-0.5 md:px-3 md:py-1 shadow-sm">
                  <Users className="h-3 w-3 md:h-4 md:w-4 text-red-600 flex-shrink-0" />
                  <span className="break-words text-center text-[11px] font-semibold leading-tight text-red-600 [overflow-wrap:anywhere] md:text-sm">
                    {t("black_friday_special", { count: SPOTS_LEFT })}
                  </span>
                </div>
              </div>

              {/* 右侧：礼物 + Get 50% OFF on Annual */}
              <div className="flex items-center gap-2 md:gap-2.5">
                <Gift className="h-4 w-4 md:h-5 md:w-5 text-white flex-shrink-0" />
                <div className="break-words text-center text-sm font-semibold leading-tight text-white [overflow-wrap:anywhere] md:text-left md:text-base">
                  <span>{t("save_50_annual")}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes shimmer {
          0% {
            transform: translateX(-100%);
          }
          100% {
            transform: translateX(100%);
          }
        }
        .animate-shimmer {
          animation: shimmer 3s infinite;
        }
      `}</style>
    </>
  );
}
