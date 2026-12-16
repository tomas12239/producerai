"use client";

import { useState } from "react";
import { ArrowUpRight, Check } from "lucide-react";

export function PromptUseButton({
  prompt,
  instrumental,
  style,
  label = "Use Prompt in Studio",
}: {
  prompt: string;
  instrumental?: boolean;
  style?: string;
  label?: string;
}) {
  const [applied, setApplied] = useState(false);

  const handleClick = () => {
    window.dispatchEvent(
      new CustomEvent("producerai:prefill-prompt", {
        detail: { prompt, instrumental, style },
      })
    );
    setApplied(true);
    window.setTimeout(() => setApplied(false), 1800);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-[#7fff19]/40 bg-[#7fff19]/10 px-4 py-2 text-sm font-semibold text-[#bef264] transition hover:bg-[#7fff19]/20"
    >
      {applied ? (
        <>
          <Check className="h-4 w-4 shrink-0" />
          <span>Loaded into Generator ↑</span>
        </>
      ) : (
        <>
          <span>{label}</span>
          <ArrowUpRight className="h-4 w-4 shrink-0" />
        </>
      )}
    </button>
  );
}
