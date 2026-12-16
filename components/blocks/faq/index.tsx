"use client";

import { useScrollAnimation } from "@/components/hooks/useScrollAnimation";
import { useTranslations } from "next-intl";

interface FAQItem {
  question: string;
  answer: string;
}

export default function FAQ() {
  const { ref, isVisible } = useScrollAnimation();
  const t = useTranslations('faq');

  const getOptionalFaqText = (key: string, fallback: string) => {
    try {
      return t(key);
    } catch {
      return fallback;
    }
  };

  const rawFaqs = t.raw('questions');
  const faqs: FAQItem[] = Array.isArray(rawFaqs) ? rawFaqs : [];

  // Pre-build FAQ structured data for SEO
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": faqs.map(faq => ({
      "@type": "Question",
      "name": faq.question,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": faq.answer
      }
    }))
  };

  return (
    <section 
      ref={ref}
      className={`relative overflow-hidden bg-white py-14 transition-all duration-1000 md:py-20 ${
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-20'
      }`}
    >
      {/* FAQ JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(20,184,166,0.10),transparent_28%)]"></div>
      
      <div className="relative z-10 mx-auto w-full max-w-[1500px] px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8 md:mb-16 relative z-10">
          <div className="mb-3 inline-flex rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-teal-700">
            FAQ
          </div>
          <h2 className="mb-4 break-words text-2xl font-black text-slate-950 sm:text-3xl md:text-4xl lg:text-5xl">
            {t('title')}
          </h2>
          <p className="mx-auto max-w-3xl text-base font-medium leading-relaxed text-slate-600 sm:text-lg md:text-xl">
            {t('description')}
          </p>
        </div>
        
        <div className="w-full">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            {faqs.map((faq: FAQItem, index) => (
              <div 
                key={index} 
                className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-[0_18px_45px_rgba(15,23,42,0.08)] sm:p-6"
              >
                <div className="flex items-start gap-3 sm:gap-4 min-w-0">
                  {/* Number badge */}
                  <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl border border-teal-200 bg-teal-50 sm:h-10 sm:w-10">
                    <span className="text-sm font-black text-teal-700 sm:text-base">{index + 1}</span>
                  </div>
                  
                  {/* Question and Answer */}
                  <div className="flex-1 min-w-0">
                    <h3 className="mb-2 break-words text-base font-black text-slate-950 sm:mb-3 sm:text-lg">
                      {faq.question}
                    </h3>
                    <p className="text-sm font-medium leading-relaxed text-slate-600">
                      {faq.answer}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
        
        {/* Call to action */}
        <div className={`text-center mt-20 transition-all duration-700 delay-300 ${
          isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'
        }`}>
          <div className="relative mx-auto max-w-5xl">
            {/* Large ambient glow */}
            <div className="absolute -inset-10 rounded-3xl bg-gradient-to-br from-teal-500/20 via-white/10 to-transparent blur-3xl" />

            <div className="relative overflow-hidden rounded-[1.75rem] border border-white/10 bg-slate-950 p-8 shadow-[0_24px_80px_rgba(15,23,42,0.20)] md:p-12">
              {/* Top edge glow */}
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_0%,rgba(45,212,191,0.20),transparent_30%)]" />

              <div className="relative">
                <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-4 leading-tight">
                  {t('cta_title')}
                </h2>
                <p className="text-base md:text-lg text-white/70 max-w-xl mx-auto mb-10 leading-relaxed">
                  {t('cta_description')}
                </p>

                {/* Stats */}
                <div className="flex flex-wrap justify-center items-center gap-x-8 gap-y-4 mb-10">
                  <div className="text-center">
                    <div className="bg-gradient-to-r from-teal-200 to-white bg-clip-text text-2xl font-black text-transparent md:text-3xl">10K+</div>
                    <div className="text-sm text-white/50 mt-1">{t('stats.gardens_designed')}</div>
                  </div>
                  <div className="hidden h-10 w-px bg-white/15 sm:block" />
                  <div className="text-center">
                    <div className="bg-gradient-to-r from-teal-200 to-white bg-clip-text text-2xl font-black text-transparent md:text-3xl">50+</div>
                    <div className="text-sm text-white/50 mt-1">{t('stats.cities_served')}</div>
                  </div>
                  <div className="hidden h-10 w-px bg-white/15 sm:block" />
                  <div className="text-center">
                    <div className="bg-gradient-to-r from-teal-200 to-white bg-clip-text text-2xl font-black text-transparent md:text-3xl">{getOptionalFaqText("stats.design_value", "2")}</div>
                    <div className="text-sm text-white/50 mt-1">{t('stats.design_time')}</div>
                  </div>
                </div>

                {/* CTA Button */}
                <button
                  className="group relative inline-flex cursor-pointer items-center gap-2.5 rounded-2xl border-0 bg-white px-9 py-4 text-base font-black text-slate-950 shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:bg-teal-200"
                  onClick={() => {
                    const uploadSection = document.getElementById('upload-section');
                    if (uploadSection) {
                      uploadSection.scrollIntoView({ behavior: 'smooth' });
                    }
                  }}
                >
                  <span>{t('cta_button')}</span>
                  <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 group-hover:translate-x-1 transition-transform duration-200">
                    <path fillRule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
