"use client";

import { useTranslations } from "next-intl";
import { coreItems, featuredItems, type FeaturedItem } from "./items";

function FeaturedCard({ item }: { item: FeaturedItem }) {
  return (
    <a
      href={item.href}
      target="_blank"
      rel="noopener noreferrer"
      title={item.title || item.label}
      className="flex h-[18px] min-w-max items-center gap-2 rounded-md border border-border/60 bg-card/70 px-2.5 text-[11px] leading-none text-muted-foreground shadow-sm transition-colors hover:text-foreground"
    >
      {item.imageSrc ? (
        <img
          src={item.imageSrc}
          alt={item.imageAlt || item.label}
          className={item.imageClassName || "h-[18px] w-auto"}
          loading="lazy"
        />
      ) : null}
      <span className="whitespace-nowrap">{item.label}</span>
    </a>
  );
}

export default function FeaturedIn() {
  const t = useTranslations("featured_in");
  const showPartners = process.env.NEXT_PUBLIC_SHOW_PARTNER_LINKS === "true";
  const items = showPartners ? featuredItems : coreItems;
  const marqueeItems = [...items, ...items, ...items];

  return (
    <section className="py-12">
      <div className="w-full mx-auto px-3 sm:px-4 md:px-6 lg:px-8 max-w-[1600px]">
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-bold text-white sm:text-3xl">{t("title")}</h2>
          <p className="mx-auto mt-3 max-w-3xl text-sm leading-6 text-muted-foreground sm:text-base">
            {t("description")}
          </p>
        </div>

        <div className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-background to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-background to-transparent" />

          <div className="flex gap-3 animate-infinite-scroll-left hover:[animation-play-state:paused] py-1">
            {marqueeItems.map((item, index) => (
              <FeaturedCard key={`${item.href}-${index}`} item={item} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
