"use client";

import Icon from "@/components/icon";
import { Link } from "@/i18n/routing";
import { NavItem } from "@/types/blocks/base";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";

export default function ({
  className,
  items,
  ...props
}: {
  className?: string;
  items: NavItem[];
}) {
  const pathname = usePathname();
  const t = useTranslations("user");
  const isActive = (url = "") =>
    pathname === url ||
    pathname.endsWith(url) ||
    (url !== "/" && pathname.startsWith(`${url}/`));

  return (
    <nav
      aria-label={t("user_center")}
      className={cn(
        "-mx-1 flex max-w-full gap-1 overflow-x-auto px-1 pb-2 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0 lg:pb-0",
        className
      )}
      {...props}
    >
      {items.map((item, index) => (
        item.url?.startsWith('#') || item.url?.startsWith('http') ? (
          <a
            key={index}
            href={item.url}
            className={cn(
              buttonVariants({ variant: "ghost" }),
              isActive(item.url)
                ? "bg-muted/50 text-primary hover:bg-muted hover:text-primary"
                : "hover:bg-transparent hover:underline",
              "min-h-11 shrink-0 justify-start whitespace-nowrap lg:w-full"
            )}
          >
            {item.icon && <Icon name={item.icon} className="w-4 h-4" />}
            <span>{item.title}</span>
          </a>
        ) : (
          <Link
            key={index}
            href={(item.url || "") as any}
            className={cn(
              buttonVariants({ variant: "ghost" }),
              isActive(item.url)
                ? "bg-muted/50 text-primary hover:bg-muted hover:text-primary"
                : "hover:bg-transparent hover:underline",
              "min-h-11 shrink-0 justify-start whitespace-nowrap lg:w-full"
            )}
            aria-current={isActive(item.url) ? "page" : undefined}
          >
            {item.icon && <Icon name={item.icon} className="w-4 h-4" />}
            <span>{item.title}</span>
          </Link>
        )
      ))}
    </nav>
  );
}
