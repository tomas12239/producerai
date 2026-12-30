"use client";

import * as React from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { SiGithub, SiGmail, SiGoogle } from "react-icons/si";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { signIn } from "next-auth/react";
import { useAppContext } from "@/contexts/app";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useTranslations } from "next-intl";
import { Music, Zap, Lock, Download, Sparkles, Shield } from "lucide-react";
import Link from "next/link";
import {
  rememberAuthSource,
  trackAnalyticsEvent,
} from "@/lib/analytics";
import { startGoogleOAuthSignIn } from "@/lib/google-oauth-signin";
import { WebViewOAuthGuard } from "@/components/sign/webview-oauth-guard";

export default function SignModal() {
  const t = useTranslations();
  const {
    showSignModal,
    setShowSignModal,
    signModalSource,
    setSignModalSource,
  } = useAppContext();

  const [signingProvider, setSigningProvider] = React.useState<string | null>(
    null
  );
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const viewedRef = React.useRef(false);

  React.useEffect(() => {
    const reset = () => setSigningProvider(null);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  React.useEffect(() => {
    if (!signingProvider) return;
    const timer = window.setTimeout(() => setSigningProvider(null), 15_000);
    return () => window.clearTimeout(timer);
  }, [signingProvider]);

  React.useEffect(() => {
    if (showSignModal && !viewedRef.current) {
      viewedRef.current = true;
      trackAnalyticsEvent("SignModalViewed", { source: signModalSource });
    }
    if (!showSignModal) viewedRef.current = false;
  }, [showSignModal, signModalSource]);

  const handleOpenChange = (open: boolean) => {
    if (!open && showSignModal) {
      trackAnalyticsEvent("SignModalClosed", { source: signModalSource });
      setSignModalSource("unknown");
    }
    setShowSignModal(open);
  };

  const handleSignIn = (provider: string) => {
    if (signingProvider) {
      return;
    }

    const signInAttempt =
      provider === "google" ? startGoogleOAuthSignIn() : signIn(provider);
    if (!signInAttempt) return;

    setSigningProvider(provider);
    rememberAuthSource(signModalSource);
    trackAnalyticsEvent("AuthProviderClicked", {
      source: signModalSource,
      provider,
    });
    void signInAttempt.catch(() => {
      setSigningProvider(null);
    });
  };

  const googleAuthEnabled = process.env.NEXT_PUBLIC_AUTH_GOOGLE_ENABLED === "true";

  if (isDesktop) {
    return (
      <Dialog open={showSignModal} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-[560px] max-h-[90vh] overflow-y-auto p-6 bg-gradient-to-b from-slate-900 to-slate-800 border-slate-700">
          <div className="flex flex-col items-center text-center space-y-4">
            {/* Music Icon */}
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center shadow-xl">
              <Music className="w-7 h-7 text-white" />
            </div>

            {/* Title */}
            <div className="space-y-1">
              <DialogTitle className="text-2xl sm:text-3xl font-bold text-white text-center">
                {t("sign_modal.welcome_title")}
              </DialogTitle>
              <DialogDescription className="text-sm sm:text-base text-slate-300 text-center">
                {t("sign_modal.welcome_subtitle")}
              </DialogDescription>
            </div>

            {/* Bonus Credits Pill (clickable trigger when Google OAuth is enabled, avoiding dead clicks) */}
            {googleAuthEnabled ? (
              <button
                type="button"
                onClick={() => handleSignIn("google")}
                disabled={Boolean(signingProvider)}
                className="w-full max-w-md bg-gradient-to-r from-lime-500/20 to-lime-600/20 hover:from-lime-500/30 hover:to-lime-600/30 border border-lime-500/45 rounded-xl px-4 py-2.5 backdrop-blur-sm transition-colors cursor-pointer disabled:opacity-60"
              >
                <span className="flex items-center justify-center gap-2">
                  <Sparkles className="w-4 h-4 text-lime-400 shrink-0" />
                  <span className="text-white font-semibold text-sm">
                    {t("sign_modal.bonus_credits")}
                  </span>
                </span>
              </button>
            ) : (
              <div className="w-full max-w-md bg-gradient-to-r from-lime-500/20 to-lime-600/20 border border-lime-500/40 rounded-xl px-4 py-2.5 backdrop-blur-sm">
                <div className="flex items-center justify-center gap-2">
                  <Sparkles className="w-4 h-4 text-lime-400 shrink-0" />
                  <span className="text-white font-semibold text-sm">
                    {t("sign_modal.bonus_credits")}
                  </span>
                </div>
              </div>
            )}

            {/* In-app WebView OAuth Guard (Google App / FB / IG / TikTok / LINE / WeChat) */}
            {googleAuthEnabled && <WebViewOAuthGuard className="max-w-md" />}

            {/* Primary Google Sign In Button promoted above features */}
            {googleAuthEnabled && (
              <Button
                variant="default"
                className="w-full max-w-md bg-gradient-to-r from-lime-600 to-lime-700 hover:from-lime-700 hover:to-lime-800 text-white font-semibold py-5 rounded-xl shadow-xl text-base"
                onClick={() => {
                  handleSignIn("google");
                }}
                disabled={Boolean(signingProvider)}
              >
                <SiGoogle className="w-5 h-5 mr-2" />
                <span>
                  {signingProvider === "google"
                    ? t("sign_modal.signing_in")
                    : t("sign_modal.google_button")}
                </span>
              </Button>
            )}

            {/* Features Box (deduplicated: removed duplicate feature_title bullet) */}
            <div className="w-full max-w-md bg-slate-800/80 rounded-xl p-4 space-y-2.5 backdrop-blur-sm border border-slate-700">
              <h3 className="text-white font-semibold text-left text-sm">
                {t("sign_modal.feature_title")}
              </h3>
              
              <div className="space-y-2.5">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center shrink-0">
                    <Lock className="w-4 h-4 text-purple-400" />
                  </div>
                  <div className="text-left">
                    <p className="text-white text-sm font-medium">{t("sign_modal.feature_commercial")}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center shrink-0">
                    <Music className="w-4 h-4 text-blue-400" />
                  </div>
                  <div className="text-left">
                    <p className="text-white text-sm font-medium">{t("sign_modal.feature_downloads")}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-pink-500/20 flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4 text-pink-400" />
                  </div>
                  <div className="text-left">
                    <p className="text-white text-sm font-medium">{t("sign_modal.feature_tools")}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Security Text */}
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Shield className="w-3.5 h-3.5" />
              <span>{t("sign_modal.secure_login")}</span>
            </div>

            {/* Terms */}
            <p className="text-xs text-slate-400 max-w-md">
              {t("sign_modal.terms_prefix")}{" "}
              <Link href="/terms-of-service" className="text-purple-400 hover:text-purple-300 underline">
                {t("footer.terms_of_service")}
              </Link>
              {" "}{t("sign_modal.terms_and")}{" "}
              <Link href="/privacy-policy" className="text-purple-400 hover:text-purple-300 underline">
                {t("footer.privacy_policy")}
              </Link>
            </p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer open={showSignModal} onOpenChange={handleOpenChange} repositionInputs={false}>
      <DrawerContent className="bg-gradient-to-b from-slate-900 to-slate-800 border-slate-700 pb-6">
        <div
          data-vaul-no-drag=""
          className="flex flex-col items-center text-center space-y-3 px-4 pt-4 touch-manipulation"
        >
          {/* Music Icon */}
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center shadow-xl">
            <Music className="w-7 h-7 text-white" />
          </div>

          {/* Title */}
          <div className="space-y-1">
            <DrawerTitle className="text-2xl font-bold text-white text-center">
              {t("sign_modal.welcome_title")}
            </DrawerTitle>
            <DrawerDescription className="text-sm text-slate-300 text-center">
              {t("sign_modal.welcome_subtitle")}
            </DrawerDescription>
          </div>

          {/* Bonus Credits Pill (clickable when Google OAuth is enabled) */}
          {googleAuthEnabled ? (
            <button
              type="button"
              onClick={() => handleSignIn("google")}
              disabled={Boolean(signingProvider)}
              className="w-full bg-gradient-to-r from-lime-500/20 to-lime-600/20 hover:from-lime-500/30 hover:to-lime-600/30 border border-lime-500/45 rounded-xl px-4 py-2.5 backdrop-blur-sm transition-colors disabled:opacity-60"
            >
              <span className="flex items-center justify-center gap-2">
                <Sparkles className="w-4 h-4 text-lime-400 shrink-0" />
                <span className="text-white font-semibold text-sm">
                  {t("sign_modal.bonus_credits")}
                </span>
              </span>
            </button>
          ) : (
            <div className="w-full bg-gradient-to-r from-lime-500/20 to-lime-600/20 border border-lime-500/40 rounded-xl px-4 py-2.5 backdrop-blur-sm">
              <div className="flex items-center justify-center gap-2">
                <Sparkles className="w-4 h-4 text-lime-400 shrink-0" />
                <span className="text-white font-semibold text-sm">
                  {t("sign_modal.bonus_credits")}
                </span>
              </div>
            </div>
          )}

          {/* In-app WebView OAuth Guard (Google App / FB / IG / TikTok / LINE / WeChat) */}
          {googleAuthEnabled && <WebViewOAuthGuard />}

          {/* Primary Google Sign In Button promoted above features */}
          {googleAuthEnabled && (
            <Button
              variant="default"
              data-vaul-no-drag=""
              className="w-full bg-gradient-to-r from-lime-600 to-lime-700 hover:from-lime-700 hover:to-lime-800 text-white font-semibold py-5 rounded-xl shadow-xl touch-manipulation"
              onClick={() => {
                handleSignIn("google");
              }}
              disabled={Boolean(signingProvider)}
            >
              <SiGoogle className="w-5 h-5 mr-2" />
              <span>
                {signingProvider === "google"
                  ? t("sign_modal.signing_in")
                  : t("sign_modal.google_button")}
              </span>
            </Button>
          )}

          {/* Features Box (deduplicated) */}
          <div className="w-full bg-slate-800/80 rounded-xl p-4 space-y-2.5 backdrop-blur-sm border border-slate-700">
            <h3 className="text-white font-semibold text-left text-sm">
              {t("sign_modal.feature_title")}
            </h3>
            
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4 text-purple-400" />
                </div>
                <div className="text-left">
                  <p className="text-white text-sm">{t("sign_modal.feature_commercial")}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center shrink-0">
                  <Music className="w-4 h-4 text-blue-400" />
                </div>
                <div className="text-left">
                  <p className="text-white text-sm">{t("sign_modal.feature_downloads")}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-pink-500/20 flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4 text-pink-400" />
                </div>
                <div className="text-left">
                  <p className="text-white text-sm">{t("sign_modal.feature_tools")}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Security Text */}
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Shield className="w-3 h-3" />
            <span>{t("sign_modal.secure_login")}</span>
          </div>

          {/* Terms */}
          <p className="text-xs text-slate-400">
            {t("sign_modal.terms_prefix")}{" "}
            <Link href="/terms-of-service" className="text-purple-400 hover:text-purple-300 underline">
              {t("footer.terms_of_service")}
            </Link>
            {" "}{t("sign_modal.terms_and")}{" "}
            <Link href="/privacy-policy" className="text-purple-400 hover:text-purple-300 underline">
              {t("footer.privacy_policy")}
            </Link>
          </p>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
