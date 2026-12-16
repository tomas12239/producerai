"use client";

import { useEffect } from "react";
import { useLocale } from "next-intl";

import {
  consumeAuthRetryPendingDetails,
  trackAuthRetryEvent,
} from "@/lib/auth-retry-analytics";

export default function AuthRetrySuccess() {
  const locale = useLocale();

  useEffect(() => {
    const pendingRetry = consumeAuthRetryPendingDetails();
    if (pendingRetry.pending) {
      trackAuthRetryEvent(
        pendingRetry.mode === "auto"
          ? "AuthAutoRetrySucceeded"
          : "AuthRetrySucceeded",
        { provider: "google" },
      );
    }

    const redirectTimer = window.setTimeout(() => {
      window.location.replace(locale === "en" ? "/" : `/${locale}`);
    }, 500);

    return () => window.clearTimeout(redirectTimer);
  }, [locale]);

  return (
    <main className="flex min-h-svh items-center justify-center bg-muted">
      <div
        aria-hidden="true"
        className="h-7 w-7 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-foreground"
      />
    </main>
  );
}
