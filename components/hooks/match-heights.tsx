"use client";

import { useEffect } from "react";

type MatchHeightsProps = {
  leftId: string;
  rightId: string;
};

export function MatchHeights({ leftId, rightId }: MatchHeightsProps) {
  useEffect(() => {
    const leftEl = document.getElementById(leftId);
    const rightEl = document.getElementById(rightId);
    if (!leftEl || !rightEl) return;

    const apply = () => {
      rightEl.style.height = `${leftEl.clientHeight}px`;
    };

    apply();

    const ro = new ResizeObserver(apply);
    ro.observe(leftEl);
    window.addEventListener("resize", apply);

    return () => {
      ro.disconnect();
      window.removeEventListener("resize", apply);
    };
  }, [leftId, rightId]);

  return null;
}


