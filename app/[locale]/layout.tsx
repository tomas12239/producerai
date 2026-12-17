import { siteAccessRestrictionEnabled } from "@/lib/site-access-enabled";
import "@/app/globals.css";

import { getMessages, getTranslations } from "next-intl/server";

import { AppContextProvider } from "@/contexts/app";
import { Inter as FontSans } from "next/font/google";
import type { Metadata, Viewport } from "next";
import { NextAuthSessionProvider } from "@/auth/session";
import { NextIntlClientProvider } from "next-intl";
import { ThemeProvider } from "@/providers/theme";
import { cn } from "@/lib/utils";
import { locales, localeNames } from "@/i18n/locale";
import Script from "next/script";
import {
  buildCanonical,
  buildHreflang,
  getOpenGraphLocale,
} from "@/lib/seo";
import ClientLayout from "@/components/layout/client-layout";
import { getCountryFromCloudflare } from "@/lib/cloudflare-country";
import { isEuropeanCountry } from "@/lib/eu-country-check";
import { PREHYDRATION_INLINE_BOOTSTRAP_SCRIPT } from "@/lib/prehydration-checkout";


const fontSans = FontSans({
  subsets: ["latin"],
  variable: "--font-sans",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  let locale = 'en';
  try {
    const p = await params;
    locale = p?.locale || 'en';
  } catch {}
  const t = await getTranslations({ locale });

  // Construct canonical URL
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://www.producerai.art';
  const canonicalUrl = buildCanonical(locale);

  return {
    title: {
      template: `%s`,
      default: t("metadata.title") || "",
    },
    description: t("metadata.description") || "",
    metadataBase: new URL(baseUrl),
    alternates: {
      canonical: canonicalUrl,
      languages: buildHreflang(""),
    },
    openGraph: {
      title: t("metadata.title") || "",
      description: t("metadata.description") || "",
      url: canonicalUrl,
      siteName: 'Producer AI',
      locale: getOpenGraphLocale(locale),
      type: 'website',
      images: [
        {
          url: `${baseUrl}/og-image.jpg`,
          width: 1200,
          height: 630,
          alt: t("metadata.title") || "Producer AI",
        },
      ],
    },
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "any" },
        { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
        { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" }
      ],
      apple: { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
      other: [
        { url: "/android-chrome-192x192.png", sizes: "192x192", type: "image/png" },
        { url: "/android-chrome-512x512.png", sizes: "512x512", type: "image/png" }
      ]
    },
    twitter: {
      card: "summary_large_image",
      title: t("metadata.title") || "",
      description: t("metadata.description") || "",
      images: [`${baseUrl}/og-image.jpg`],
    },
  };
}

export default async function RootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  let locale = 'en';
  try {
    const p = await params;
    locale = p?.locale || 'en';
  } catch {}
  const messages = await getMessages();
  const countryInfo = await getCountryFromCloudflare();
  const shouldShowCookieConsent =
    !countryInfo?.country_code || isEuropeanCountry(countryInfo.country_code);

  // Base URL for structured data
  const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL || 'https://www.producerai.art').replace(/\/+$/, "");
  const oneTapEnabled = process.env.NEXT_PUBLIC_AUTH_GOOGLE_ONE_TAP_ENABLED === "true";

  // Structured data for the website
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": "Producer AI",
    "description": "Create songs effortlessly with Producer AI. Compose lyrics, generate AI songs, and enjoy royalty-free music creation with ease.",
    "url": `${baseUrl}/`,
    "inLanguage": locales.map(lang => ({
      "@type": "Language",
      "name": localeNames[lang] || lang,
      "alternateName": lang
    }))
  };

  const organizationData = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "Producer AI",
    "description": "Independent AI-powered music and song generation platform",
    "url": `${baseUrl}/`,
    "logo": `${baseUrl}/logo.svg`,
    "image": `${baseUrl}/og-image.jpg`,
    "contactPoint": {
      "@type": "ContactPoint",
      "contactType": "customer service",
      "email": "support@producerai.art"
    },
    "address": {
      "@type": "PostalAddress",
      "addressCountry": "US"
    }
  };

  const serviceData = {
    "@context": "https://schema.org",
    "@type": "Service",
            "name": "Producer AI Service",
    "description": "AI-powered music and song generation from lyrics and text prompts",
    "provider": {
      "@type": "Organization",
              "name": "Producer AI"
    },
    "serviceType": "AI Music Generation",
    "areaServed": "Worldwide",
    "availableLanguage": locales
  };

  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} suppressHydrationWarning>
      <head>
        {siteAccessRestrictionEnabled && <script src="/site-access-signals.js" />}
        <script
          id="theme-bootstrap"
          dangerouslySetInnerHTML={{
            __html: `
              (function () {
                try {
                  var cacheKey = "THEME";
                  var cachedValue = localStorage.getItem(cacheKey);
                  var separatorIndex = cachedValue ? cachedValue.indexOf(":") : -1;
                  var expiresAt = separatorIndex > -1 ? Number(cachedValue.slice(0, separatorIndex)) : NaN;
                  var cachedTheme = separatorIndex > -1 ? cachedValue.slice(separatorIndex + 1) : "";
                  var isExpired = Number.isFinite(expiresAt) && expiresAt !== -1 && expiresAt < Math.floor(Date.now() / 1000);

                  if (isExpired) {
                    localStorage.removeItem(cacheKey);
                  }

                  var theme = !isExpired && (cachedTheme === "light" || cachedTheme === "dark")
                    ? cachedTheme
                    : "light";
                  var root = document.documentElement;
                  root.classList.remove("light", "dark");
                  root.classList.add(theme);
                  root.style.colorScheme = theme;
                } catch (error) {}
              })();
            `,
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function () {
                if (typeof window === "undefined" || !window.Node || window.__producerAiTranslateDomGuard) {
                  return;
                }

                window.__producerAiTranslateDomGuard = true;

                var nodePrototype = window.Node.prototype;
                var originalRemoveChild = nodePrototype.removeChild;
                var originalInsertBefore = nodePrototype.insertBefore;

                nodePrototype.removeChild = function (child) {
                  try {
                    return originalRemoveChild.call(this, child);
                  } catch (error) {
                    if (
                      error &&
                      error.name === "NotFoundError" &&
                      child &&
                      child.parentNode
                    ) {
                      return originalRemoveChild.call(child.parentNode, child);
                    }

                    throw error;
                  }
                };

                nodePrototype.insertBefore = function (newNode, referenceNode) {
                  try {
                    return originalInsertBefore.call(this, newNode, referenceNode);
                  } catch (error) {
                    if (
                      error &&
                      error.name === "NotFoundError" &&
                      referenceNode &&
                      referenceNode.parentNode !== this
                    ) {
                      return this.appendChild(newNode);
                    }

                    throw error;
                  }
                };
              })();
            `,
          }}
        />
        <script
          id="prehydration-checkout-guard"
          dangerouslySetInnerHTML={{
            __html: PREHYDRATION_INLINE_BOOTSTRAP_SCRIPT,
          }}
        />
        {/* Google tag (gtag.js) */}
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=AW-17710711082"
          strategy="afterInteractive"
        />
        <Script id="google-ads-init" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'AW-17710711082');
          `}
        </Script>

        {/* Favicon */}
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
        <link rel="manifest" href="/site.webmanifest" />
        
        {/* Google Identity Services for One Tap - only load when explicitly enabled */}
        {oneTapEnabled && (
          <Script
            src="https://accounts.google.com/gsi/client"
            strategy="afterInteractive"
          />
        )}
        
        {/* DNS Prefetch and Preconnect for performance optimization */}
        <link rel="dns-prefetch" href="//www.googletagmanager.com" />
        <link rel="dns-prefetch" href="//stats.upscayl.app" />
        <link rel="dns-prefetch" href="//fonts.googleapis.com" />
        <link rel="dns-prefetch" href="//fonts.gstatic.com" />
        
        <link rel="preconnect" href="https://www.googletagmanager.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://stats.upscayl.app" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://fonts.googleapis.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />

        {/* Analytics scripts moved to ConditionalAnalytics component */}
        {/* Only loaded after user consent */}
        
        {/* Structured Data */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredData)
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organizationData)
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(serviceData)
          }}
        />
      </head>
      <body
        className={cn(
          "min-h-screen bg-background font-sans antialiased",
          fontSans.variable
        )}
      >
        <NextIntlClientProvider messages={messages}>
          <NextAuthSessionProvider>
            <AppContextProvider>
              <ThemeProvider>
                <ClientLayout isEuropeanCountry={shouldShowCookieConsent}>
                  {children}
                </ClientLayout>
              </ThemeProvider>
            </AppContextProvider>
          </NextAuthSessionProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
