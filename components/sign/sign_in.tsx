"use client";

import { Button } from "@/components/ui/button";
import { useAppContext } from "@/contexts/app";
import { useTranslations } from "next-intl";
// 按钮只负责打开站内登录弹窗；One Tap 由全局自动提示负责

export default function SignIn() {
  const t = useTranslations();
  const { openSignModal } = useAppContext();

  const handleClick = () => {
    openSignModal("sign_in_button");
  };

  return (
    <Button variant="default" onClick={handleClick}>
      <span>{t("user.sign_in")}</span>
    </Button>
  );
}
