"use client";

import { Music, LogIn } from "lucide-react";
import { useAppContext } from "@/contexts/app";
import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";

export default function CreationsClient() {
  const t = useTranslations("creations");
  const { openSignModal } = useAppContext();

  return (
    <div className="flex flex-1 items-center justify-center p-4 md:p-8 min-h-[calc(100vh-200px)]">
      <div className="flex flex-col items-center text-center space-y-6 md:space-y-8 max-w-md w-full">
        {/* Music Icon */}
        <div className="w-20 h-20 md:w-28 md:h-28 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-2xl">
          <Music className="w-10 h-10 md:w-14 md:h-14 text-white" />
        </div>

        {/* Title */}
        <h1 className="text-2xl md:text-3xl font-bold text-white">
          {t("title")}
        </h1>

        {/* Description */}
        <p className="text-sm md:text-base text-white/80">
          {t("login_required_description")}
        </p>

        {/* Sign In Button */}
        <Button
          onClick={() => openSignModal("creations_sign_in")}
          size="lg"
          className="bg-lime-500 hover:bg-lime-600 text-white font-semibold px-8 py-6 text-lg shadow-lg hover:shadow-xl transition-all"
        >
          <LogIn className="w-5 h-5 mr-2" />
          <span>{t("login_button")}</span>
        </Button>
      </div>
    </div>
  );
}
