"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

import { Header as HeaderType } from "@/types/blocks/header";
import Icon from "@/components/icon";
import { Link } from "@/i18n/routing";
import LocaleToggle from "@/components/locale/toggle";
import { Menu } from "lucide-react";
import SignToggle from "@/components/sign/toggle";
import ThemeToggle from "@/components/theme/toggle";
import { cn } from "@/lib/utils";
import { useAppContext } from "@/contexts/app";
import { useTranslations } from "next-intl";
import CreditsDisplay from "@/components/blocks/credits-display";
import FreeCreditsCta from "@/components/blocks/free-credits-cta";
import TopBannerCta from "@/components/blocks/top-banner-cta";

export default function Header({ header }: { header: HeaderType }) {
  const { user } = useAppContext();
  const t = useTranslations('header');
  const tp = useTranslations('pricing');
  const brandTitle = header.brand?.title || "Producer AI";

  if (header.disabled) {
    return null;
  }


  return (
    <section>
      <TopBannerCta />
      <div className="w-full mx-auto px-3 sm:px-4 md:px-6 lg:px-8 max-w-[1600px] py-2 md:py-3">
        <nav className="hidden justify-between lg:flex">
          <div className="flex items-center gap-6">
            {header.brand?.url?.startsWith('#') || header.brand?.url?.startsWith('http') ? (
              <a
                href={header.brand?.url || ""}
                className="flex items-center gap-2"
              >
                {header.brand?.logo?.src && (
                  <img
                    src={header.brand.logo.src}
                    alt={header.brand.logo.alt || header.brand.title || "Producer AI"}
                    className="w-10"
                  />
                )}
                {header.brand?.title && (
                  <span className="text-xl text-primary font-bold">
                    {header.brand?.title || ""}
                  </span>
                )}
              </a>
            ) : (
              <Link
                href={(header.brand?.url || "/") as any}
                className="flex items-center gap-2"
              >
                {header.brand?.logo?.src && (
                  <img
                    src={header.brand.logo.src}
                    alt={header.brand.logo.alt || header.brand.title || "Producer AI"}
                    className="w-10"
                  />
                )}
                {header.brand?.title && (
                  <span className="text-xl text-primary font-bold">
                    {header.brand?.title || ""}
                  </span>
                )}
              </Link>
            )}
            <div className="flex items-center">
              <NavigationMenu>
                <NavigationMenuList>
                  {/* Home anchor button */}
                  <NavigationMenuItem>
                    <Link
                      href={"#home" as any}
                      className={cn(
                        "text-muted-foreground",
                        navigationMenuTriggerStyle,
                        buttonVariants({ variant: "ghost" })
                      )}
                    >
                      <span>{t('home', { default: 'Home' })}</span>
                    </Link>
                  </NavigationMenuItem>
                  {header.nav?.items?.map((item, i) => {
                    if (item.children && item.children.length > 0) {
                      return (
                        <NavigationMenuItem
                          key={i}
                          className="text-muted-foreground"
                        >
                          <NavigationMenuTrigger>
                            {item.icon && (
                              <Icon
                                name={item.icon}
                                className="size-4 shrink-0 mr-2"
                              />
                            )}
                            <span>{item.title}</span>
                          </NavigationMenuTrigger>
                          <NavigationMenuContent>
                            <ul className="w-80 p-3">
                              <NavigationMenuLink>
                                {item.children.map((iitem, ii) => (
                                  <li key={ii}>
                                    {iitem.url?.startsWith('#') || iitem.url?.startsWith('http') ? (
                                      <a
                                        className={cn(
                                          "flex select-none gap-4 rounded-md p-3 leading-none no-underline outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground"
                                        )}
                                        href={iitem.url}
                                        target={iitem.target}
                                      >
                                        {iitem.icon && (
                                          <Icon
                                            name={iitem.icon}
                                            className="size-5 shrink-0"
                                          />
                                        )}
                                        <div>
                                          <div className="text-sm font-semibold">
                                            {iitem.title}
                                          </div>
                                          <p className="text-sm leading-snug text-muted-foreground">
                                            {iitem.description}
                                          </p>
                                        </div>
                                      </a>
                                    ) : (
                                      <Link
                                        href={(iitem.url || "") as any}
                                        className={cn(
                                          "flex select-none gap-4 rounded-md p-3 leading-none no-underline outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground"
                                        )}
                                      >
                                        {iitem.icon && (
                                          <Icon
                                            name={iitem.icon}
                                            className="size-5 shrink-0"
                                          />
                                        )}
                                        <div>
                                          <div className="text-sm font-semibold">
                                            {iitem.title}
                                          </div>
                                          <p className="text-sm leading-snug text-muted-foreground">
                                            {iitem.description}
                                          </p>
                                        </div>
                                      </Link>
                                    )}
                                  </li>
                                ))}
                              </NavigationMenuLink>
                            </ul>
                          </NavigationMenuContent>
                        </NavigationMenuItem>
                      );
                    }

                    return (
                      <NavigationMenuItem key={i}>
                        {item.url?.startsWith('#') || item.url?.startsWith('http') ? (
                          <a
                            className={cn(
                              "text-muted-foreground",
                              navigationMenuTriggerStyle,
                              buttonVariants({
                                variant: "ghost",
                              })
                            )}
                            href={item.url}
                            target={item.target}
                          >
                            {item.icon && (
                              <Icon
                                name={item.icon}
                                className="size-4 shrink-0 mr-0"
                              />
                            )}
                            <span className="relative inline-flex items-center">
                              {item.title}
                              {(item.url || "") === "/pricing" && (
                                <span className="pointer-events-none absolute -top-3 -right-8 inline-flex items-center rounded-full bg-orange-500/90 px-2 py-0.5 text-[11px] font-semibold text-white ring-2 ring-orange-300/40 animate-pulse">
                                  {tp('save_50', { default: 'Save 20%' })}
                                </span>
                              )}
                            </span>
                          </a>
                        ) : (
                          <Link
                            href={(item.url || "") as any}
                            className={cn(
                              "text-muted-foreground",
                              navigationMenuTriggerStyle,
                              buttonVariants({
                                variant: "ghost",
                              })
                            )}
                          >
                            {item.icon && (
                              <Icon
                                name={item.icon}
                                className="size-4 shrink-0 mr-0"
                              />
                            )}
                            <span className="relative inline-flex items-center">
                              {item.title}
                              {(item.url || "") === "/pricing" && (
                                <span className="pointer-events-none absolute -top-3 -right-8 inline-flex items-center rounded-full bg-orange-500/90 px-2 py-0.5 text-[11px] font-semibold text-white ring-2 ring-orange-300/40 animate-pulse">
                                  {tp('save_50', { default: 'Save 20%' })}
                                </span>
                              )}
                            </span>
                          </Link>
                        )}
                      </NavigationMenuItem>
                    );
                  })}
                  
                  {/* My Creations Navigation Item */}
                  <NavigationMenuItem>
                    <Link
                      href={"/creations" as any}
                      className={cn(
                        "text-muted-foreground",
                        navigationMenuTriggerStyle,
                        buttonVariants({
                          variant: "ghost",
                        })
                      )}
                    >
                      <span>{t('my_creations')}</span>
                    </Link>
                  </NavigationMenuItem>
                </NavigationMenuList>
              </NavigationMenu>
            </div>
          </div>
          <div className="shrink-0 flex gap-2 items-center">
            {header.show_locale && <LocaleToggle />}
            {header.show_theme && <ThemeToggle />}

            {header.buttons?.map((item, i) => {
              return item.url?.startsWith('#') || item.url?.startsWith('http') ? (
                <Button key={i} variant={item.variant}>
                  <a
                    href={item.url || ""}
                    target={item.target || ""}
                    className="flex items-center gap-1"
                  >
                    <span>{item.title}</span>
                    {item.icon && (
                      <Icon name={item.icon} className="size-4 shrink-0" />
                    )}
                  </a>
                </Button>
              ) : (
                <Button key={i} variant={item.variant}>
                  <Link
                    href={(item.url || "") as any}
                    className="flex items-center gap-1"
                  >
                    <span>{item.title}</span>
                    {item.icon && (
                      <Icon name={item.icon} className="size-4 shrink-0" />
                    )}
                  </Link>
                </Button>
              );
            })}
            <CreditsDisplay />
            {header.show_sign && <SignToggle />}
          </div>
        </nav>

        <div className="block lg:hidden">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {header.brand?.logo?.src && (
                <img
                  src={header.brand.logo.src}
                  alt={header.brand.logo.alt || brandTitle}
                  className="w-8 h-8"
                />
              )}
              <span className="text-sm sm:text-base font-bold text-primary leading-none">
                {brandTitle}
              </span>
            </div>
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="default" size="icon">
                  <Menu className="size-2" />
                </Button>
              </SheetTrigger>
              <SheetContent className="overflow-y-auto">
                <SheetHeader>
                  <SheetTitle>
                    <div className="flex items-center gap-2">
                      {header.brand?.logo?.src && (
                        <img
                          src={header.brand.logo.src}
                          alt={header.brand.logo.alt || brandTitle}
                          className="w-8 h-8"
                        />
                      )}
                      <span className="text-base font-bold text-primary leading-none">
                        {brandTitle}
                      </span>
                    </div>
                  </SheetTitle>
                </SheetHeader>
                <div className="mb-8 mt-8 flex flex-col gap-4">
                  <Accordion type="single" collapsible className="w-full">
                    {header.nav?.items?.map((item, i) => {
                      if (item.children && item.children.length > 0) {
                        return (
                          <AccordionItem
                            key={i}
                            value={item.title || ""}
                            className="border-b-0"
                          >
                            <AccordionTrigger className="mb-4 py-0 font-semibold hover:no-underline text-left">
                              {item.title}
                            </AccordionTrigger>
                            <AccordionContent className="mt-2">
                              {item.children.map((iitem, ii) => (
                                iitem.url?.startsWith('#') || iitem.url?.startsWith('http') ? (
                                  <a
                                    key={ii}
                                    className={cn(
                                      "flex select-none gap-4 rounded-md p-3 leading-none outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground"
                                    )}
                                    href={iitem.url}
                                    target={iitem.target}
                                  >
                                    {iitem.icon && (
                                      <Icon
                                        name={iitem.icon}
                                        className="size-4 shrink-0"
                                      />
                                    )}
                                    <div>
                                      <div className="text-sm font-semibold">
                                        {iitem.title}
                                      </div>
                                      <p className="text-sm leading-snug text-muted-foreground">
                                        {iitem.description}
                                      </p>
                                    </div>
                                  </a>
                                ) : (
                                  <Link
                                    key={ii}
                                    href={(iitem.url || "") as any}
                                    className={cn(
                                      "flex select-none gap-4 rounded-md p-3 leading-none outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground"
                                    )}
                                  >
                                    {iitem.icon && (
                                      <Icon
                                        name={iitem.icon}
                                        className="size-4 shrink-0"
                                      />
                                    )}
                                    <div>
                                      <div className="text-sm font-semibold">
                                        {iitem.title}
                                      </div>
                                      <p className="text-sm leading-snug text-muted-foreground">
                                        {iitem.description}
                                      </p>
                                    </div>
                                  </Link>
                                )
                              ))}
                            </AccordionContent>
                          </AccordionItem>
                        );
                      }
                      const isPricing = (item.url || "") === "/pricing";
                      return item.url?.startsWith('#') || item.url?.startsWith('http') ? (
                        <a
                          key={i}
                          href={item.url}
                          target={item.target}
                          className="font-semibold my-4 flex items-center gap-2"
                        >
                          <span className="relative inline-flex items-center">
                            {item.title}
                            {isPricing && (
                              <span className="pointer-events-none absolute -top-3 -right-8 inline-flex items-center rounded-full bg-orange-500/90 px-2 py-0.5 text-[11px] font-semibold text-white ring-2 ring-orange-300/40 animate-pulse">
                                {tp('save_50', { default: 'Save 50%' })}
                              </span>
                            )}
                          </span>
                          {item.icon && (
                            <Icon
                              name={item.icon}
                              className="size-4 shrink-0"
                            />
                          )}
                        </a>
                      ) : (
                        <Link
                          key={i}
                          href={(item.url || "") as any}
                          className="font-semibold my-4 flex items-center gap-2"
                        >
                          <span className="relative inline-flex items-center">
                            {item.title}
                            {isPricing && (
                              <span className="pointer-events-none absolute -top-3 -right-8 inline-flex items-center rounded-full bg-orange-500/90 px-2 py-0.5 text-[11px] font-semibold text-white ring-2 ring-orange-300/40 animate-pulse">
                                {tp('save_50', { default: 'Save 50%' })}
                              </span>
                            )}
                          </span>
                          {item.icon && (
                            <Icon
                              name={item.icon}
                              className="size-4 shrink-0"
                            />
                          )}
                        </Link>
                      );
                    })}
                  </Accordion>
                  
                  {/* My Creations - Mobile Navigation */}
                  <Link
                    href={"/creations" as any}
                    className="font-semibold my-4 flex items-center gap-2"
                  >
                    <span>{t('my_creations')}</span>
                  </Link>
                </div>
                <div className="flex-1"></div>
                <div className="border-t pt-4">
                  <div className="mt-2 flex flex-col gap-3">
                    {header.buttons?.map((item, i) => {
                      return item.url?.startsWith('#') || item.url?.startsWith('http') ? (
                        <Button key={i} variant={item.variant}>
                          <a
                            href={item.url || ""}
                            target={item.target || ""}
                            className="flex items-center gap-1"
                          >
                            <span>{item.title}</span>
                            {item.icon && (
                              <Icon
                                name={item.icon}
                                className="size-4 shrink-0"
                              />
                            )}
                          </a>
                        </Button>
                      ) : (
                        <Button key={i} variant={item.variant}>
                          <Link
                            href={(item.url || "") as any}
                            className="flex items-center gap-1"
                          >
                            <span>{item.title}</span>
                            {item.icon && (
                              <Icon
                                name={item.icon}
                                className="size-4 shrink-0"
                              />
                            )}
                          </Link>
                        </Button>
                      );
                    })}

                    <CreditsDisplay />
                    {header.show_sign && <SignToggle />}
                  </div>

                  <div className="mt-4 flex items-center gap-2">
                    {header.show_locale && <LocaleToggle />}
                    <div className="flex-1"></div>

                    {header.show_theme && <ThemeToggle />}
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </section>
  );
}
