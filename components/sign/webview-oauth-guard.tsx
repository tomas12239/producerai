"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Check, Copy } from "lucide-react";
import { useTranslations } from "next-intl";

import { detectInAppWebView } from "@/lib/in-app-webview";

async function copyCurrentUrl(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  const url = window.location.href;

  if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
    try {
      await navigator.clipboard.writeText(url);
      return true;
    } catch {
      // Fallback to execCommand below for restricted WebViews.
    }
  }

  try {
    const input = document.createElement("input");
    input.value = url;
    input.setAttribute("readonly", "");
    input.style.position = "fixed";
    input.style.opacity = "0";
    input.style.pointerEvents = "none";
    document.body.appendChild(input);
    input.focus();
    input.select();
    input.setSelectionRange(0, url.length);
    const copied = document.execCommand("copy");
    document.body.removeChild(input);
    return copied;
  } catch {
    return false;
  }
}

export function WebViewOAuthGuard({ className }: { className?: string }) {
  const t = useTranslations("sign_modal");
  const [webViewApp, setWebViewApp] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const resetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const detection = detectInAppWebView(window.navigator?.userAgent);
    if (detection.isWebView && detection.appName) {
      setWebViewApp(detection.appName);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  if (!webViewApp) {
    return null;
  }

  const handleCopy = async () => {
    const ok = await copyCurrentUrl();
    if (!ok) return;
    setCopied(true);
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
    }
    resetTimerRef.current = window.setTimeout(() => {
      setCopied(false);
      resetTimerRef.current = null;
    }, 3000);
  };

  return (
    <div
      data-webview-oauth-guard={webViewApp}
      data-vaul-no-drag=""
      role="alert"
      className={`w-full rounded-xl border border-amber-400/50 bg-amber-500/15 p-3.5 text-start text-amber-100 touch-manipulation ${className ?? ""}`}
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle
          className="mt-0.5 h-4 w-4 shrink-0 text-amber-300"
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-xs font-bold leading-5 text-amber-100 sm:text-sm">
            <span>{t("webview_warning_title")}</span>
          </p>
          <p className="text-xs leading-5 text-amber-100/85">
            <span>{t("webview_warning_description", { app: webViewApp })}</span>
          </p>
        </div>
      </div>

      <button
        type="button"
        data-vaul-no-drag=""
        onClick={() => void handleCopy()}
        className={`mt-3 flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-bold transition-colors touch-manipulation sm:text-sm ${
          copied
            ? "border-emerald-400/60 bg-emerald-500/25 text-emerald-100"
            : "border-amber-300/60 bg-amber-400 text-stone-950 hover:bg-amber-300"
        }`}
      >
        {copied ? (
          <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        <span>
          {copied ? t("webview_link_copied") : t("webview_copy_link")}
        </span>
      </button>
    </div>
  );
}
