"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import { Star, Activity, Zap } from "lucide-react";
import { useScrollAnimation } from "@/components/hooks/useScrollAnimation";
import { useTranslations } from "next-intl";
import { useAppContext } from "@/contexts/app";
import Icon from "@/components/icon";
import Image from "next/image";

export default function GardenHero() {
  const t = useTranslations();
  const { ref, isVisible } = useScrollAnimation();
  const { openSignModal } = useAppContext();
  const [userCount, setUserCount] = React.useState(0);
  const targetUsers = 99;

  React.useEffect(() => {
    if (!isVisible) return;
    // 动态递增到 99
    let raf = 0;
    const start = performance.now();
    const duration = 1200; // 1.2s 平滑增长
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
      const value = Math.floor(eased * targetUsers);
      setUserCount(value);
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setUserCount(targetUsers);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isVisible]);
  return (
    <section 
      ref={ref}
      id="home"
      className={`relative py-8 md:py-16 lg:py-24 bg-background overflow-hidden transition-all duration-1000 min-h-screen flex items-center ${
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-20'
      }`}
    >
      {/* 深色主题渐变背景 */}
      <div className="absolute inset-0 hero-gradient opacity-90"></div>
      <div className="absolute inset-0 bg-gradient-to-br from-lime-200/5 via-transparent to-yellow-200/5"></div>
      
      {/* 暖黑风格装饰元素 */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-20 left-20 w-96 h-96 bg-gradient-radial from-lime-200/10 to-transparent rounded-full blur-3xl"></div>
        <div className="absolute bottom-20 right-20 w-80 h-80 bg-gradient-radial from-yellow-200/8 to-transparent rounded-full blur-3xl"></div>
      </div>
      
      <div className="container mx-auto px-6 relative z-10">
        {/* 左右分栏布局 */}
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* 左侧内容区域 */}
          <div className="space-y-8">
            {/* Sign-in incentive banner */}
            <div className="flex justify-start">
              <button
                aria-label="open sign in"
                onClick={() => openSignModal("garden_hero_sign_in")}
                className="group inline-flex items-center gap-2 md:gap-3 rounded-full border border-lime-400/40 bg-lime-500/10 px-4 py-2 text-left shadow-sm backdrop-blur hover:bg-lime-500/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span className="inline-flex items-center gap-2 text-xs md:text-sm text-foreground/90">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-lime-400/30 text-lime-200">
                    <Icon name="RiSparkling2Line" className="size-4" />
                  </span>
                  <span>{t('hero.banner')}</span>
                </span>
                <span className="shrink-0 rounded-full border border-lime-400/40 bg-lime-500/20 px-3 py-1 text-xs font-semibold text-foreground/90 group-hover:bg-lime-500/30">
                  <Icon name="RiArrowRightSLine" className="size-4" />
                </span>
              </button>
            </div>
            {/* Main Title with gradient */}
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold leading-tight">
              <span className="bg-gradient-to-r from-lime-300 via-yellow-300 to-lime-400 bg-clip-text text-transparent">
                {t("hero.title")}
              </span>
            </h1>
            
            {/* Subtitle */}
            <p className="text-xl md:text-2xl text-muted-foreground font-bold">
              {t("hero.subtitle")}
            </p>
            
            {/* Description */}
            <p className="text-lg text-muted-foreground leading-relaxed">
              {t("hero.description")}
            </p>

            {/* 特色功能标签 */}
            <div className="flex flex-wrap gap-3">
              <div className="bg-gradient-to-r from-purple-500/20 to-pink-500/20 backdrop-blur-sm border border-purple-500/30 rounded-full px-4 py-2 text-sm font-medium text-white">
                Support 100+ Languages
              </div>
              <div className="bg-gradient-to-r from-blue-500/20 to-cyan-500/20 backdrop-blur-sm border border-blue-500/30 rounded-full px-4 py-2 text-sm font-medium text-white">
                Keep Original Layout
              </div>
              <div className="bg-gradient-to-r from-green-500/20 to-emerald-500/20 backdrop-blur-sm border border-green-500/30 rounded-full px-4 py-2 text-sm font-medium text-white">
                Fast & Accurate
              </div>
            </div>
          
            {/* CTA Button */}
            <Button 
              size="lg"
              className="bg-gradient-to-r from-lime-500 via-lime-400 to-yellow-400 hover:from-lime-600 hover:via-lime-500 hover:to-yellow-500 text-black px-8 py-4 text-lg font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
              style={{
                animation: 'breathe 3s ease-in-out infinite'
              }}
              onClick={() => {
                const uploadSection = document.getElementById('upload-section');
                if (uploadSection) {
                  uploadSection.scrollIntoView({ behavior: 'smooth' });
                }
              }}
            >
              <span>{t("hero.button")}</span>
            </Button>

            {/* Trust / Social proof card with bordered style */}
            <div className="w-full max-w-md">
              <div className="rounded-2xl border border-white/10 bg-black/30 px-5 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur">
                <div className="flex flex-col items-start gap-4">
                  {/* Avatars + LIVE */}
                  <div className="flex items-center gap-3">
                    <div className="inline-flex -space-x-2">
                      {Array.from({ length: 5 }).map((_, index) => (
                        <Avatar
                          className={`size-10 border ${index === 1 ? "ring-2 ring-emerald-400" : ""}`}
                          key={index}
                        >
                          <AvatarImage src={`/imgs/users/${index + 6}.png`} alt={`User ${index + 1}`} />
                        </Avatar>
                      ))}
                    </div>
                    <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-400/40">
                      <Activity className="h-3.5 w-3.5" /> LIVE
                    </span>
                  </div>

                  {/* Rating + counts */}
                  <div className="flex flex-col items-start gap-1">
                    <div className="flex items-center gap-1">
                      {Array.from({ length: 5 }).map((_, index) => (
                        <Star key={index} className="size-4 fill-yellow-400 text-yellow-400" />
                      ))}
                      <span className="ml-1 inline-flex items-center gap-1 text-sm font-semibold text-yellow-300">
                        5.0
                        <span className="ml-1 inline-flex items-center rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-500/30">
                          <Zap className="mr-1 h-3 w-3" />
                          fast
                        </span>
                      </span>
                    </div>
                    <div className="text-sm font-medium text-muted-foreground">
                      from <span className="text-foreground">{userCount >= targetUsers ? `${targetUsers}+` : `${userCount}+`}</span> happy users
                      <span className="mx-2">•</span>
                      <span className="text-foreground">30+</span> verified reviews
                    </div>
                  </div>

                  {/* Status row */}
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-1 text-emerald-300 ring-1 ring-emerald-400/20">
                      <Activity className="h-3.5 w-3.5" /> Active now
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/5 px-2 py-1 text-foreground/80 ring-1 ring-white/10">
                      ✓ Verified
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 右侧图片区域 */}
          <div className="relative">
            <div className="w-full max-w-lg mx-auto">
              <Image
                src="/imgs/heroimages/283.webp"
                alt="Producer AI Example"
                width={600}
                height={400}
                className="rounded-xl shadow-2xl"
                priority
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
