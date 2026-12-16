"use client";

import { useState } from "react";
import NextLink from "next/link";
import { CheckCircle2, AlertTriangle, ShieldCheck } from "lucide-react";

type PlanId = "free" | "lite" | "pro" | "pack";
type UseCaseId = "youtube" | "client" | "podcast" | "copyright" | "clone";

const PLANS: { id: PlanId; label: string }[] = [
  { id: "free", label: "Free Tier (10 Credits)" },
  { id: "lite", label: "Lite Plan ($9.90/mo+)" },
  { id: "pro", label: "Pro Plan ($23.90–$29.90/mo)" },
  { id: "pack", label: "One-Time Credit Pack ($20+)" },
];

const CASES: { id: UseCaseId; label: string }[] = [
  { id: "youtube", label: "Monetized YouTube & Shorts" },
  { id: "podcast", label: "Podcast Intros & Sponsorships" },
  { id: "client", label: "Paid Client Video / Ads" },
  { id: "copyright", label: "Statutory Copyright Registration" },
  { id: "clone", label: "Artist Voice Clone / Sampling" },
];

function evaluate(plan: PlanId, useCase: UseCaseId) {
  if (useCase === "clone") {
    return {
      status: "restricted" as const,
      headline: "Not Permitted on Any Tier",
      detail:
        "Unauthorized voice cloning of real artists or uploading copyrighted third-party recordings without rights is strictly prohibited under Producer AI Terms of Service.",
    };
  }
  if (useCase === "copyright") {
    return {
      status: "caution" as const,
      headline: "Commercial License Yes — Copyright Registration Depends on Human Authorship",
      detail:
        plan === "free"
          ? "Upgrade to Lite, Pro, or a Credit Pack for commercial usage rights first. Even on paid tiers, statutory copyright registration under U.S. Copyright Office guidance requires meaningful human authorship (such as human-written lyrics or arrangement)."
          : "Your paid tier grants royalty-free commercial usage rights. However, statutory copyright registration depends on local law—U.S. guidance requires substantial human creative authorship beyond entering a text prompt.",
    };
  }
  if (plan === "free") {
    return {
      status: "restricted" as const,
      headline: "Personal Evaluation Only — Upgrade Before Publishing",
      detail:
        "Tracks created on the Free tier (10 starter credits) are public and limited to non-commercial testing. Switch to Lite, Pro, or a non-expiring Credit Pack before monetizing or delivering client work.",
    };
  }
  return {
    status: "cleared" as const,
    headline: "Cleared for Royalty-Free Commercial Use",
    detail:
      "Tracks generated while on an active Lite, Pro, or Credit Pack tier include a royalty-free commercial license, private mode, and MP3 download—and those rights remain valid even if you cancel later.",
  };
}

export function LicenseCheckerWidget() {
  const [plan, setPlan] = useState<PlanId>("lite");
  const [useCase, setUseCase] = useState<UseCaseId>("youtube");
  const verdict = evaluate(plan, useCase);

  return (
    <div className="rounded-2xl border border-[#334128] bg-[#151411] p-5 shadow-[0_24px_70px_rgba(0,0,0,0.45)] sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
        <div className="flex items-center gap-2 text-sm font-bold text-[#7fff19]">
          <ShieldCheck className="h-5 w-5 shrink-0" />
          <span>Interactive Commercial Rights Checker</span>
        </div>
        <span className="text-xs text-stone-400">Instant Plan × Use-Case Verdict</span>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-stone-400">
            1. Select Your Producer AI Plan
          </p>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {PLANS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPlan(p.id)}
                className={`min-h-[44px] rounded-xl border px-3.5 py-2.5 text-left text-sm font-semibold transition ${
                  plan === p.id
                    ? "border-[#7fff19] bg-[#7fff19]/15 text-[#f4efe7]"
                    : "border-white/10 bg-black/30 text-stone-300 hover:border-white/25"
                }`}
              >
                <span>{p.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-stone-400">
            2. Select Your Publishing Scenario
          </p>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {CASES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setUseCase(c.id)}
                className={`min-h-[44px] rounded-xl border px-3.5 py-2.5 text-left text-sm font-semibold transition ${
                  useCase === c.id
                    ? "border-amber-400 bg-amber-400/15 text-[#f4efe7]"
                    : "border-white/10 bg-black/30 text-stone-300 hover:border-white/25"
                }`}
              >
                <span>{c.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div
        className={`mt-6 rounded-xl border p-4 sm:p-5 ${
          verdict.status === "cleared"
            ? "border-emerald-400/40 bg-emerald-950/35"
            : verdict.status === "caution"
            ? "border-amber-400/40 bg-amber-950/30"
            : "border-rose-400/40 bg-rose-950/30"
        }`}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            {verdict.status === "cleared" ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
            ) : (
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
            )}
            <div>
              <p className="text-base font-bold text-stone-100">{verdict.headline}</p>
              <p className="mt-1 text-sm leading-relaxed text-stone-300">{verdict.detail}</p>
            </div>
          </div>
          <NextLink
            href="/pricing"
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl bg-[#7fff19] px-5 py-2.5 text-sm font-black text-stone-950 transition hover:bg-[#94ff3b]"
          >
            <span>Compare Plans →</span>
          </NextLink>
        </div>
      </div>
    </div>
  );
}
