export interface InAppWebViewDetection {
  isWebView: boolean;
  appName: string | null;
}

const WEBVIEW_MATCHERS: ReadonlyArray<{ pattern: RegExp; appName: string }> = [
  { pattern: /\bGSA\//i, appName: "Google App" },
  { pattern: /\b(FBAN|FBAV|FB_IAB)\b/i, appName: "Facebook" },
  { pattern: /\bInstagram\b/i, appName: "Instagram" },
  { pattern: /\bLine\//i, appName: "LINE" },
  { pattern: /\bMicroMessenger\b/i, appName: "WeChat" },
  { pattern: /\bPinterest\b/i, appName: "Pinterest" },
  { pattern: /\bWhatsApp\b/i, appName: "WhatsApp" },
  { pattern: /\bTikTok\b|\bBytedanceWebview\b|\bmusical_ly\b/i, appName: "TikTok" },
  { pattern: /\bSnapchat\b/i, appName: "Snapchat" },
  { pattern: /;\s*wv\)/i, appName: "In-app browser" },
];

/**
 * Detects embedded mobile in-app WebViews that trigger Google OAuth 403 disallowed_useragent.
 * Standard iOS Safari, Android Chrome (non-wv), and desktop browsers strictly return isWebView: false.
 */
export function detectInAppWebView(
  userAgent?: string | null,
): InAppWebViewDetection {
  const ua = typeof userAgent === "string" ? userAgent.trim() : "";
  if (!ua) {
    return { isWebView: false, appName: null };
  }

  for (const matcher of WEBVIEW_MATCHERS) {
    if (matcher.pattern.test(ua)) {
      return { isWebView: true, appName: matcher.appName };
    }
  }

  return { isWebView: false, appName: null };
}
