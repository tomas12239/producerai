"use client";

import { CopyToClipboard } from "react-copy-to-clipboard";
import { ReactNode } from "react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";

export default function ({
  text,
  children,
}: {
  text: string;
  children: ReactNode;
}) {
  const t = useTranslations("common");

  return (
    <CopyToClipboard text={text} onCopy={() => toast.success(<span>{t("copied")}</span>)}>
      <div className="cursor-pointer">{children}</div>
    </CopyToClipboard>
  );
}
