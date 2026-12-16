"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

export interface InnerFaqItem {
  q: string;
  a: string;
}

export function InnerFaqAccordion({ items }: { items: InnerFaqItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="space-y-3">
      {items.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div
            key={item.q}
            className="overflow-hidden rounded-xl border border-white/10 bg-[#171411]"
          >
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              aria-expanded={isOpen}
              className="flex min-h-[52px] w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-white/[0.03]"
            >
              <h3 className="min-w-0 text-base font-bold leading-snug text-stone-100">
                <span>{item.q}</span>
              </h3>
              <ChevronDown
                className={`h-5 w-5 shrink-0 text-amber-300 transition-transform ${
                  isOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            {isOpen && (
              <div className="border-t border-white/10 px-5 pb-5 pt-3.5 text-sm leading-relaxed text-stone-300">
                <p>{item.a}</p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
