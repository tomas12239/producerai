"use client";

import * as React from "react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { Link } from "@/i18n/routing";
import { useAppContext } from "@/contexts/app";
import { User } from "@/types/user";
import { signOut } from "next-auth/react";
import { useLocale, useTranslations } from "next-intl";

export default function SignUser({ user }: { user: User }) {
  const locale = useLocale();
  const t = useTranslations();
  const { openSignModal } = useAppContext();
  const homePath = locale === "en" ? "/" : `/${locale}`;
  const isGuest = user.signin_type === "guest";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Avatar className="cursor-pointer">
          <AvatarImage src={user.avatar_url} alt={user.nickname} />
          <AvatarFallback className="bg-amber-400/20 text-xs font-bold text-amber-100">
            {(user.nickname || "G").trim().slice(0, 1).toUpperCase()}
          </AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="mx-4">
        {isGuest ? (
          <DropdownMenuItem
            className="flex justify-center cursor-pointer font-semibold text-amber-400 focus:text-amber-300"
            onClick={() => openSignModal("guest_avatar_menu")}
          >
            <span>{t("user.sign_in")}</span>
          </DropdownMenuItem>
        ) : (
          <DropdownMenuLabel className="text-center truncate">
            <span>{user.nickname}</span>
          </DropdownMenuLabel>
        )}
        <DropdownMenuSeparator />

        <DropdownMenuItem asChild className="flex justify-center cursor-pointer">
          <Link href={"/pricing" as any}><span>{t("footer.pricing")}</span></Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />

        <DropdownMenuItem asChild className="flex justify-center cursor-pointer">
          <Link href={"/my-orders" as any}><span>{t("user.user_center")}</span></Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />

        <DropdownMenuItem
          className="flex justify-center cursor-pointer"
          onClick={() => signOut({ callbackUrl: homePath })}
        >
          <span>{t("user.sign_out")}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
