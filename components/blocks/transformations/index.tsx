"use client";

import { Sparkles, ArrowRight } from "lucide-react";
import { useScrollAnimation } from "@/components/hooks/useScrollAnimation";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { Link } from "@/i18n/routing";

interface TransformationItem {
  style: string;
  title: string;
  description: string;
  image: string;
  cta: string;
}

export default function Transformations() {
  const { ref, isVisible } = useScrollAnimation();
  const t = useTranslations('transformations');
  const rawExamples = t.raw('examples');
  const transformations: TransformationItem[] = (Array.isArray(rawExamples) ? rawExamples : []).map(
    (example: any, index: number) => ({
      ...example,
      image: `/imgs/case/${index + 1}.webp`
    })
  );

  const baseUrl = (
    process.env.NEXT_PUBLIC_BASE_URL || "https://www.producerai.art"
  ).replace(/\/+$/, "");

  // 预先构建图片 JSON-LD（ImageObject 列表），随首屏 HTML 输出
  const imagesLd = {
    "@context": "https://schema.org",
    "@graph": transformations.map((item) => ({
      "@type": "ImageObject",
      "contentUrl": `${baseUrl}${item.image}`,
      "description": item.title,
    }))
  };

  const ctaLinks = transformations.map(() => "/" as const);

  return (
    <section 
      id="feature"
      ref={ref}
      className={`relative overflow-hidden bg-[#11100e] py-14 transition-all duration-1000 md:py-20 ${
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-20'
      }`}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_10%,rgba(120,113,108,0.20),transparent_28%),radial-gradient(circle_at_85%_30%,rgba(245,158,11,0.08),transparent_22%),linear-gradient(180deg,#11100e_0%,#181512_100%)]"></div>
      {/* Gallery Image JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(imagesLd) }}
      />
      <div className="relative z-10 mx-auto w-full max-w-[1500px] px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12 md:mb-20 relative z-10">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-stone-700 bg-stone-900 px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-amber-300 shadow-sm">
            <Sparkles className="w-4 h-4" />
            {t('badge')}
          </div>
          <h2 className="mx-auto mb-4 max-w-4xl text-3xl font-black tracking-tight text-stone-100 sm:text-4xl md:text-5xl">
            {t('title')}
          </h2>
          <p className="mx-auto mb-4 max-w-3xl text-base font-medium leading-relaxed text-stone-400 sm:text-lg">
            {t('description')}
          </p>
        </div>
        
        <div className="w-full space-y-8 md:space-y-10">
          {transformations.map((transformation: TransformationItem, index) => {
            const isEven = index % 2 === 0;
            return (
              <div 
                key={index} 
                className={`grid items-center gap-8 rounded-[1.75rem] border border-stone-700/80 bg-[#1b1814] p-5 shadow-[0_20px_60px_rgba(0,0,0,0.24)] transition-all duration-700 md:p-8 lg:grid-cols-2 lg:gap-12 ${
                  isVisible 
                    ? 'opacity-100 translate-y-0' 
                    : 'opacity-0 translate-y-16'
                }`}
                style={{ 
                  transitionDelay: isVisible ? `${index * 200}ms` : '0ms' 
                }}
              >
                {/* Content Side */}
                <div className={`${isEven ? 'lg:order-1' : 'lg:order-2'} space-y-6`}>
                  <div className="space-y-4">
                    <div className="inline-flex items-center gap-2 rounded-full border border-stone-700 bg-stone-900 px-4 py-2 text-sm font-bold text-amber-300">
                      <Sparkles className="w-4 h-4" />
                      {transformation.style}
                    </div>
                    <h3 className="text-2xl font-black leading-tight text-stone-100 md:text-3xl lg:text-4xl">
                      {transformation.title}
                    </h3>
                    <p className="text-base font-medium leading-relaxed text-stone-400 md:text-lg">
                      {transformation.description}
                    </p>
                    <Link
                      href={ctaLinks[index] ?? "/"}
                      className="group inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-400 px-6 py-3.5 text-sm font-black text-stone-950 transition-all duration-300 hover:-translate-y-0.5 hover:bg-amber-300 hover:shadow-lg sm:w-auto sm:py-3 sm:text-base"
                    >
                      {transformation.cta}
                      <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
                    </Link>
                  </div>
                </div>

                {/* Image Side */}
                <div className={`${isEven ? 'lg:order-2' : 'lg:order-1'}`}>
                  <div className="relative group">
                    <div className="relative overflow-hidden rounded-2xl border border-stone-700 bg-stone-950 shadow-[0_18px_55px_rgba(0,0,0,0.28)]">
                      <div className="mx-auto w-full max-w-md">
                        <Image 
                          src={transformation.image} 
                          alt={t("image_alt", {
                            title: transformation.title,
                            style: transformation.style,
                          })}
                          width={400}
                          height={300}
                          sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 400px"
                          className="w-full h-auto object-contain group-hover:scale-105 transition-transform duration-700"
                          loading="lazy"
                        />
                      </div>
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/20 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100"></div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        
        {/* Call to action */}
        <div className="mt-16 text-center">
          <h2 className="mb-4 text-2xl font-black text-stone-100">
            {t('cta_title')}
          </h2>
          <div className="inline-flex items-center gap-2 rounded-full border border-stone-700 bg-stone-900 px-4 py-2 text-base font-bold text-amber-300 shadow-sm">
            <Sparkles className="w-5 h-5" />
            {t('cta_description')}
            <Sparkles className="w-5 h-5" />
          </div>
        </div>
      </div>
    </section>
  );
}
