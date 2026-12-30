"use client";

import { useEffect, useState } from "react";
import { SiGoogle } from "react-icons/si";
import { useLocale, useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import {
  consumeAuthRetryPendingDetails,
  markAuthRetryPending,
  trackAuthRetryEvent,
} from "@/lib/auth-retry-analytics";
import {
  getSavedAuthReturnPath,
  startGoogleOAuthSignIn,
} from "@/lib/google-oauth-signin";
import { WebViewOAuthGuard } from "@/components/sign/webview-oauth-guard";

export default function AuthErrorActions({ errorCode }: { errorCode?: string }) {
  const locale = useLocale();
  const t = useTranslations("auth_error");
  const signT = useTranslations("sign_modal");
  const [signingProvider, setSigningProvider] = useState<string | null>(null);
  const homePath = locale === "en" ? "/" : `/${locale}`;

  useEffect(() => {
    const props = {
      ...(errorCode ? { error_code: errorCode } : {}),
      provider: "google",
    };
    const pendingRetry = consumeAuthRetryPendingDetails();
    if (pendingRetry.pending) {
      trackAuthRetryEvent(
        pendingRetry.mode === "auto" ? "AuthAutoRetryFailed" : "AuthRetryFailed",
        props,
      );
      return;
    }

    trackAuthRetryEvent("AuthErrorViewed", props);
    trackAuthRetryEvent("AuthAutoRetrySkipped", {
      ...props,
      reason: "pkce_safe_manual_retry",
    });
  }, [errorCode]);

  useEffect(() => {
    const reset = () => setSigningProvider(null);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  useEffect(() => {
    if (!signingProvider) return;
    const timer = window.setTimeout(() => setSigningProvider(null), 15_000);
    return () => window.clearTimeout(timer);
  }, [signingProvider]);

  const handleGoogleSignIn = () => {
    if (signingProvider) {
      return;
    }

    const signInAttempt = startGoogleOAuthSignIn(getSavedAuthReturnPath(homePath));
    if (!signInAttempt) return;

    setSigningProvider("google");
    markAuthRetryPending("manual");
    trackAuthRetryEvent("AuthRetryClicked", {
      ...(errorCode ? { error_code: errorCode } : {}),
      provider: "google",
    });
    void signInAttempt.catch(() => {
      setSigningProvider(null);
      trackAuthRetryEvent("AuthRetryFailed", {
        ...(errorCode ? { error_code: errorCode } : {}),
        provider: "google",
        reason: "client_exception",
      });
    });
  };

  return (
    <div className="flex w-full flex-col gap-3">
      {process.env.NEXT_PUBLIC_AUTH_GOOGLE_ENABLED === "true" && (
        <WebViewOAuthGuard />
      )}
      <div className="flex w-full flex-col gap-3 sm:flex-row">
        {process.env.NEXT_PUBLIC_AUTH_GOOGLE_ENABLED === "true" && (
          <Button
            type="button"
            className="h-11 w-full"
            onClick={handleGoogleSignIn}
            disabled={Boolean(signingProvider)}
          >
            <SiGoogle className="h-4 w-4" />
            <span>
              {signingProvider === "google" ? signT("signing_in") : t("retry_google")}
            </span>
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          className="h-11 w-full"
          onClick={() => {
            window.location.href = homePath;
          }}
        >
          <span>{t("back_home")}</span>
        </Button>
      </div>
    </div>
  );
}
