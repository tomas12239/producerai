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

  if (isDesktop) {
    return (
      <Dialog open={showSignModal} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-[700px] p-8 bg-gradient-to-b from-slate-900 to-slate-800 border-slate-700">
          <div className="flex flex-col items-center text-center space-y-6">
            {/* Music Icon */}
            <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center shadow-2xl">
              <Music className="w-12 h-12 text-white" />
            </div>

            {/* Title */}
            <div className="space-y-2">
              <h2 className="text-4xl font-bold text-white">
                {t("sign_modal.welcome_title")}
              </h2>
              <p className="text-lg text-slate-300">
                {t("sign_modal.welcome_subtitle")}
              </p>
            </div>

            {/* Free Credits Card */}
            <div className="w-full max-w-md bg-gradient-to-r from-lime-500/20 to-lime-600/20 border-2 border-lime-500/40 rounded-2xl p-4 backdrop-blur-sm">
              <div className="flex items-center justify-center gap-2">
                <Sparkles className="w-5 h-5 text-lime-400" />
                <span className="text-white font-semibold text-base">
                  {t("sign_modal.bonus_credits")}
                </span>
              </div>
            </div>

            {/* Features Box */}
            <div className="w-full max-w-md bg-slate-800/80 rounded-2xl p-6 space-y-4 backdrop-blur-sm border border-slate-700">
              <h3 className="text-white font-semibold text-left">
                {t("sign_modal.feature_title")}
              </h3>
              
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-green-500/20 flex items-center justify-center shrink-0">
                    <Zap className="w-5 h-5 text-green-400" />
                  </div>
                  <div className="text-left">
                    <p className="text-white font-medium">{t("sign_modal.feature_title")}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-500/20 flex items-center justify-center shrink-0">
                    <Lock className="w-5 h-5 text-purple-400" />
                  </div>
                  <div className="text-left">
                    <p className="text-white font-medium">{t("sign_modal.feature_commercial")}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center shrink-0">
                    <Music className="w-5 h-5 text-blue-400" />
                  </div>
                  <div className="text-left">
                    <p className="text-white font-medium">{t("sign_modal.feature_downloads")}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-pink-500/20 flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5 text-pink-400" />
                  </div>
                  <div className="text-left">
                    <p className="text-white font-medium">{t("sign_modal.feature_tools")}</p>
                  </div>
              </div>
              </div>
            </div>

            {/* Google Sign In Button */}
            {process.env.NEXT_PUBLIC_AUTH_GOOGLE_ENABLED === "true" && (
              <Button
                variant="default"
                className="w-full max-w-md bg-gradient-to-r from-lime-600 to-lime-700 hover:from-lime-700 hover:to-lime-800 text-white font-semibold py-6 rounded-2xl shadow-xl text-base"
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

            {/* Security Text */}
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <Shield className="w-4 h-4" />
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
    <Drawer open={showSignModal} onOpenChange={handleOpenChange}>
      <DrawerContent className="bg-gradient-to-b from-slate-900 to-slate-800 border-slate-700 pb-8">
        <div className="flex flex-col items-center text-center space-y-4 px-4 pt-6">
          {/* Music Icon */}
          <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center shadow-2xl">
            <Music className="w-10 h-10 text-white" />
          </div>

          {/* Title */}
          <div className="space-y-1">
            <h2 className="text-3xl font-bold text-white">
              {t("sign_modal.welcome_title")}
            </h2>
            <p className="text-base text-slate-300">
              {t("sign_modal.welcome_subtitle")}
            </p>
          </div>

          {/* Free Credits Card */}
          <div className="w-full bg-gradient-to-r from-lime-500/20 to-lime-600/20 border-2 border-lime-500/40 rounded-2xl p-4 backdrop-blur-sm">
            <div className="flex items-center justify-center gap-2">
              <Sparkles className="w-5 h-5 text-lime-400" />
              <span className="text-white font-semibold text-sm">
                {t("sign_modal.bonus_credits")}
              </span>
            </div>
          </div>

          {/* Features Box */}
          <div className="w-full bg-slate-800/80 rounded-2xl p-5 space-y-3 backdrop-blur-sm border border-slate-700">
            <h3 className="text-white font-semibold text-left text-sm">
              {t("sign_modal.feature_title")}
            </h3>
            
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-green-500/20 flex items-center justify-center shrink-0">
                  <Zap className="w-4 h-4 text-green-400" />
                </div>
                <div className="text-left">
                  <p className="text-white text-sm">{t("sign_modal.feature_title")}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-purple-500/20 flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4 text-purple-400" />
                </div>
                <div className="text-left">
                  <p className="text-white text-sm">{t("sign_modal.feature_commercial")}</p>
          </div>
        </div>

              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-500/20 flex items-center justify-center shrink-0">
                  <Music className="w-4 h-4 text-blue-400" />
                </div>
                <div className="text-left">
                  <p className="text-white text-sm">{t("sign_modal.feature_downloads")}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-pink-500/20 flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4 text-pink-400" />
                </div>
                <div className="text-left">
                  <p className="text-white text-sm">{t("sign_modal.feature_tools")}</p>
                </div>
              </div>
      </div>
      </div>

          {/* Google Sign In Button */}
      {process.env.NEXT_PUBLIC_AUTH_GOOGLE_ENABLED === "true" && (
        <Button
          variant="default"
          className="w-full bg-gradient-to-r from-lime-600 to-lime-700 hover:from-lime-700 hover:to-lime-800 text-white font-semibold py-5 rounded-2xl shadow-xl"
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
