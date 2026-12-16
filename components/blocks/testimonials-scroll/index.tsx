"use client";

import { Star } from "lucide-react";
import { useScrollAnimation } from "@/components/hooks/useScrollAnimation";
import { useTranslations } from "next-intl";

export default function TestimonialsScroll() {
  const { ref: animationRef, isVisible } = useScrollAnimation();
  const t = useTranslations('testimonials');

  const rawTestimonials = t.raw('reviews');
  const testimonials = (Array.isArray(rawTestimonials) ? rawTestimonials : []).map((review: any) => ({
    ...review,
    rating: 5
  }));

  // 将评论分成两行
  const midPoint = Math.ceil(testimonials.length / 2);
  const firstRow = testimonials.slice(0, midPoint);
  const secondRow = testimonials.slice(midPoint);

  // 复制数组以创建无限滚动效果
  const duplicatedFirstRow = [...firstRow, ...firstRow, ...firstRow];
  const duplicatedSecondRow = [...secondRow, ...secondRow, ...secondRow];

  return (
    <section 
      ref={animationRef}
      className={`relative overflow-hidden bg-slate-50 py-14 transition-all duration-1000 md:py-20 ${
        isVisible 
          ? 'opacity-100 translate-y-0' 
          : 'opacity-0 translate-y-10'
      }`}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_10%,rgba(20,184,166,0.10),transparent_24%)]" />
      <div className="relative z-10 mx-auto w-full max-w-[1600px] px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="mb-3 inline-flex rounded-full border border-teal-200 bg-white px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-teal-700 shadow-sm">
            {t("badge")}
          </div>
          <h2 className="mb-4 break-words text-2xl font-black text-slate-950 sm:text-3xl md:text-4xl lg:text-5xl">
            {t('title')}
          </h2>
          <p className="mx-auto max-w-2xl text-base font-medium leading-relaxed text-slate-600 md:text-lg">
            {t('description')}
          </p>
        </div>
        
        {/* First Row - Scroll Left */}
        <div className="relative overflow-hidden mb-6 -mx-4">
          <div className="flex gap-6 animate-infinite-scroll-left hover:[animation-play-state:paused] px-4">
            {duplicatedFirstRow.map((testimonial, index) => (
              <div 
                key={`first-${index}`}
                className="flex-shrink-0 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-teal-300 hover:shadow-[0_18px_45px_rgba(15,23,42,0.10)]"
                style={{ width: '480px' }}
              >
                {/* Rating stars */}
                <div className="flex gap-1 mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <Star key={i} className="h-5 w-5 fill-current text-teal-500" />
                  ))}
                </div>
                
                {/* Quote */}
                <blockquote className="mb-6 leading-relaxed text-slate-700">
                  "{testimonial.quote}"
                </blockquote>
                
                {/* Author info */}
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-950 font-bold text-white">
                    {testimonial.name.charAt(0)}
                  </div>
                  <div>
                    <div className="font-bold text-slate-950">{testimonial.name}</div>
                    <div className="text-sm font-medium text-slate-500">{testimonial.location}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Second Row - Scroll Right */}
        <div className="relative overflow-hidden -mx-4">
          <div className="flex gap-6 animate-infinite-scroll-right hover:[animation-play-state:paused] px-4">
            {duplicatedSecondRow.map((testimonial, index) => (
              <div 
                key={`second-${index}`}
                className="flex-shrink-0 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-teal-300 hover:shadow-[0_18px_45px_rgba(15,23,42,0.10)]"
                style={{ width: '480px' }}
              >
                {/* Rating stars */}
                <div className="flex gap-1 mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <Star key={i} className="h-5 w-5 fill-current text-teal-500" />
                  ))}
                </div>
                
                {/* Quote */}
                <blockquote className="mb-6 leading-relaxed text-slate-700">
                  "{testimonial.quote}"
                </blockquote>
                
                {/* Author info */}
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-600 font-bold text-white">
                    {testimonial.name.charAt(0)}
                  </div>
                  <div>
                    <div className="font-bold text-slate-950">{testimonial.name}</div>
                    <div className="text-sm font-medium text-slate-500">{testimonial.location}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
