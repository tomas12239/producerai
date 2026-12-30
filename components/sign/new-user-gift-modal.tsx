"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { CreditCard, Gift, Sparkles, Star, Wand2, Zap } from "lucide-react";

import { useAppContext } from "@/contexts/app";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  rememberAuthSource,
  trackAnalyticsEvent,
} from "@/lib/analytics";
import { startGoogleOAuthSignIn } from "@/lib/google-oauth-signin";
import { WebViewOAuthGuard } from "@/components/sign/webview-oauth-guard";

type Translator = (key: string, values?: Record<string, unknown>) => string;

const STORAGE_KEY = "producer-ai-new-user-gift-dismissed";
const SHOW_DELAY_MS = 20_000;

const THEME = {
  dialog: "overflow-hidden border-[#ff9f0a]/35 bg-[#0d0b08] px-5 py-6 text-foreground shadow-[0_24px_90px_rgba(255,159,10,0.22)] sm:max-w-[460px] sm:px-7 sm:py-7",
  panel: "bg-[linear-gradient(145deg,rgba(255,159,10,0.16),rgba(251,191,36,0.07)_46%,rgba(0,0,0,0))]",
  topLine: "bg-gradient-to-r from-transparent via-[#ffb02e]/65 to-transparent",
  icon: "border-[#ffb02e]/45 bg-[#ff9f0a]/10 text-[#ffb02e] shadow-[0_0_34px_rgba(255,159,10,0.22)]",
  badge: "border-[#ffb02e]/35 bg-[#ff9f0a]/10 text-[#ffd089]",
  reward: "border-[#ffb02e]/35 bg-[#ff9f0a]/12 text-[#ffd089]",
  star: "text-[#ffb02e]",
  benefit: "text-[#ffb02e]",
  button: "h-12 rounded-xl bg-[#ff9f0a] text-sm font-semibold text-black shadow-[0_14px_36px_rgba(255,159,10,0.24)] hover:bg-[#ffb02e]",
  checkbox: "accent-[#ff9f0a]"
};

const COPY_FALLBACKS = {
  badge: "Limited-time offer",
  title: "New music creator gift!",
  subtitle: "Sign up now and claim free music credits",
  reward: "Free music credits",
  body: "New users receive free music credits instantly. No credit card required. Start creating original AI songs right away.",
  benefit_speed: "Fast music generation",
  benefit_quality: "Studio-ready sound",
  benefit_no_payment: "No payment required",
  dont_remind: "Don't remind me again",
  later: "Maybe later",
};

function translateFirst(t: Translator, keys: string[], fallback: string) {
  for (const key of keys) {
    try {
      const value = t(key);
      if (value && value !== key) {
        return value;
      }
    } catch {
      // Different sites use different sign-in translation key names.
    }
  }

  return fallback;
}

function hasStoredDismissal(storage: Storage | null) {
  if (!storage) {
    return false;
  }

  try {
    return storage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function storeDismissal(storage: Storage | null) {
  if (!storage) {
    return;
  }

  try {
    storage.setItem(STORAGE_KEY, "1");
  } catch {
    // Ignore storage failures in private browsing or restricted contexts.
  }
}

interface NewUserGiftModalProps {
  className?: string;
}

export function NewUserGiftModal({ className }: NewUserGiftModalProps) {
  const t = useTranslations() as Translator;
  const signT = useTranslations("sign_modal") as Translator;
  const pathname = usePathname();
  const { status } = useSession();
  const appContext = useAppContext();
  const currentUser = appContext?.user;
  const showSignModal = Boolean(appContext?.showSignModal);
  const showPricingModal = Boolean(appContext?.showPricingModal);
  const hasUserEngagedRef = useRef(false);
  const [open, setOpen] = useState(false);
  const [dontRemind, setDontRemind] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);

  const shouldSkipRoute = useMemo(() => {
    if (!pathname) {
      return false;
    }

    return (
      pathname.includes("/auth") ||
      pathname.includes("/login/confirm") ||
      pathname.includes("/pay-success") ||
      pathname.includes("/pricing")
    );
  }, [pathname]);

  const copy = (key: keyof typeof COPY_FALLBACKS) =>
    translateFirst(t, [`new_user_gift_modal.${key}`], COPY_FALLBACKS[key]);

  const signInLabel = isSigningIn
    ? signT("signing_in")
    : translateFirst(
        signT,
        ["google_button", "google_sign_in"],
        "Continue with Google"
      );

  const isCheckingAuth = status === "loading";
  const isAuthenticated = status === "authenticated" || Boolean(currentUser);

  useEffect(() => {
    const markEngaged = () => {
      hasUserEngagedRef.current = true;
    };
    const handleInput = (event: Event) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      const tag = target.tagName;
      if (tag === "TEXTAREA" || tag === "INPUT") {
        markEngaged();
      }
    };
    const handlePointerInteract = (event: Event) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (target.closest("main")) {
        markEngaged();
      }
    };
    window.addEventListener("input", handleInput, true);
    window.addEventListener("pointerdown", handlePointerInteract, true);
    window.addEventListener("producerai:user-engaged", markEngaged);
    return () => {
      window.removeEventListener("input", handleInput, true);
      window.removeEventListener("pointerdown", handlePointerInteract, true);
      window.removeEventListener("producerai:user-engaged", markEngaged);
    };
  }, []);

  useEffect(() => {
    if (isCheckingAuth || isAuthenticated || showSignModal || showPricingModal || shouldSkipRoute) {
      setOpen(false);
      return;
    }

    if (hasStoredDismissal(window.localStorage) || hasStoredDismissal(window.sessionStorage)) {
      return;
    }

    const isVisitorActivelyCreating = () => {
      if (hasUserEngagedRef.current) return true;
      if ((window as unknown as { __produceraiGenerationActive?: boolean }).__produceraiGenerationActive) {
        return true;
      }
      const textareas = document.querySelectorAll("main textarea");
      for (const el of textareas) {
        if ((el as HTMLTextAreaElement).value.trim().length > 0) {
          return true;
        }
      }
      return false;
    };

    if (isVisitorActivelyCreating()) {
      return;
    }

    let cancelled = false;
    let timer: number | undefined;

    fetch("/api/trial-credits")
      .then((res) => (res.ok ? res.json() : null))
      .then((result) => {
        if (cancelled || isVisitorActivelyCreating()) return;
        const eligibleCredits = Number(result?.data?.credits ?? 0);
        if (!Number.isFinite(eligibleCredits) || eligibleCredits <= 0) {
          return;
        }
        timer = window.setTimeout(() => {
          if (!cancelled && !isVisitorActivelyCreating()) {
            setOpen(true);
          }
        }, SHOW_DELAY_MS);
      })
      .catch(() => {
        // Fail closed for popup when eligibility is unknown so 0-credit regions are never misled.
      });

    return () => {
      cancelled = true;
      if (timer !== undefined) {
        window.clearTimeout(timer);
      }
    };
  }, [isAuthenticated, isCheckingAuth, shouldSkipRoute, showPricingModal, showSignModal]);

  useEffect(() => {
    if (!open) return;
    trackAnalyticsEvent("SignModalViewed", {
      source: "new_user_gift_modal",
      modal_variant: "new_user_gift",
    });
  }, [open]);

  const handleClose = () => {
    if (dontRemind) {
      storeDismissal(window.localStorage);
    } else {
      storeDismissal(window.sessionStorage);
    }

    setOpen(false);
  };

  useEffect(() => {
    const reset = () => setIsSigningIn(false);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  useEffect(() => {
    if (!isSigningIn) return;
    const timer = window.setTimeout(() => setIsSigningIn(false), 15_000);
    return () => window.clearTimeout(timer);
  }, [isSigningIn]);

  const handleSignIn = () => {
    const signInAttempt = startGoogleOAuthSignIn();
    if (!signInAttempt) return;

    setIsSigningIn(true);
    rememberAuthSource("new_user_gift_modal");
    trackAnalyticsEvent("AuthProviderClicked", {
      source: "new_user_gift_modal",
      provider: "google",
      modal_variant: "new_user_gift",
    });

    void signInAttempt.catch(() => setIsSigningIn(false));
  };

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => (nextOpen ? setOpen(true) : handleClose())}>
      <DialogContent className={`overflow-hidden border-[#ff9f0a]/35 bg-[#0d0b08] px-5 py-6 text-foreground shadow-[0_24px_90px_rgba(255,159,10,0.22)] sm:max-w-[460px] sm:px-7 sm:py-7 ${className ?? ""}`}>
        <div className={`pointer-events-none absolute inset-0 ${THEME.panel}`} />
        <div className={`pointer-events-none absolute inset-x-8 top-0 h-px ${THEME.topLine}`} />

        <div className="relative z-10 flex flex-col items-center text-center">
          <div className={`mb-4 flex h-16 w-16 items-center justify-center rounded-full border ${THEME.icon}`}>
            <Gift className="h-8 w-8" aria-hidden="true" />
          </div>

          <div className={`mb-3 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold ${THEME.badge}`}>
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{copy("badge")}</span>
          </div>

          <DialogTitle className="text-2xl font-semibold leading-tight tracking-normal text-foreground sm:text-3xl">
            {copy("title")}
          </DialogTitle>
          <DialogDescription className="mt-2 max-w-[360px] text-sm leading-6 text-muted-foreground">
            {copy("subtitle")}
          </DialogDescription>

          <div className={`mt-5 inline-flex max-w-full items-center gap-2 rounded-xl border px-5 py-3 text-xl font-semibold sm:text-2xl ${THEME.reward}`}>
            <Star className={`h-6 w-6 shrink-0 fill-current ${THEME.star}`} aria-hidden="true" />
            <span className="min-w-0 truncate">{copy("reward")}</span>
          </div>

          <p className="mt-5 max-w-[390px] text-sm leading-6 text-muted-foreground">
            {copy("body")}
          </p>

          <div className="mt-5 flex w-full max-w-[390px] flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <Zap className={`h-3.5 w-3.5 ${THEME.benefit}`} aria-hidden="true" />
              {copy("benefit_speed")}
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <Wand2 className={`h-3.5 w-3.5 ${THEME.benefit}`} aria-hidden="true" />
              {copy("benefit_quality")}
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <CreditCard className={`h-3.5 w-3.5 ${THEME.benefit}`} aria-hidden="true" />
              {copy("benefit_no_payment")}
            </span>
          </div>

          <WebViewOAuthGuard className="mt-5 max-w-[390px]" />

          <Button className={`mt-5 w-full max-w-[390px] ${THEME.button}`} disabled={isSigningIn} onClick={handleSignIn}>
            <span>{signInLabel}</span>
          </Button>

          <label className="mt-4 flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
            <input
              type="checkbox"
              checked={dontRemind}
              onChange={(event) => setDontRemind(event.target.checked)}
              className={`h-4 w-4 rounded border-border bg-background ${THEME.checkbox}`}
            />
            <span>{copy("dont_remind")}</span>
          </label>

          <button
            type="button"
            className="mt-3 text-sm font-medium text-muted-foreground transition hover:text-foreground"
            onClick={handleClose}
          >
            <span>{copy("later")}</span>
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
