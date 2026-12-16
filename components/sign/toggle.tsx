"use client";

import SignIn from "./sign_in";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import User from "./user";
import { useAppContext } from "@/contexts/app";
import { useTranslations } from "next-intl";

export default function SignToggle() {
  const t = useTranslations();
  const th = useTranslations('header');
  const { user } = useAppContext();

  return (
    <div className="flex items-center gap-x-2 px-2">
      {user ? (
        <User user={user} />
      ) : (
        <TooltipProvider>
          <Tooltip delayDuration={300}>
            <TooltipTrigger asChild>
              <div>
                <SignIn />
              </div>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="bg-lime-50 text-black border-lime-100">
              <div className="max-w-[260px]">
                <div className="text-sm font-semibold mb-1">{th("get_more_credits_title", { default: 'Get more credits' })}</div>
                <div className="text-xs text-gray-700">{th("get_more_credits_desc", { default: 'Go to Pricing to add more credits' })}</div>
              </div>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )}
    </div>
  );
}
