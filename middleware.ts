import createMiddleware from "next-intl/middleware";
import { NextRequest, NextResponse } from "next/server";
import { routing } from "./i18n/routing";
import { accessBlockReason, parseBrowserSignals } from "./lib/site-access-policy";
import { siteAccessRestrictionEnabled } from "./lib/site-access-enabled";
import { hasLegacyPaidAccess } from "./lib/site-access-paid";
import { isSignInPath } from "./lib/site-access-paid-policy";

const intlMiddleware = createMiddleware(routing);
const localizedLegalPath = /^\/(?:en|pt-BR|nl|ko|de|th|es|fr|it|ja|ar)\/(privacy-policy|refund-policy|terms-of-service)\/?$/i;
const rootLegalPath = /^\/(privacy-policy|refund-policy|terms-of-service)\/?$/i;
const localizedEnglishOnlyPath =
  /^\/(?:pt-BR|nl|ko|de|th|es|fr|it|ja|ar)\/(commercial-license|tools\/producer-tag-generator|use-cases\/youtube-music|guides\/producer-ai-vs-suno)\/?$/i;
const rootEnglishOnlyPath =
  /^\/(commercial-license|tools\/producer-tag-generator|use-cases\/youtube-music|guides\/producer-ai-vs-suno)\/?$/i;

export default async function middleware(request: NextRequest) {
  const signals = parseBrowserSignals(request.cookies.get("producer_ai_access_signals")?.value);
  if (siteAccessRestrictionEnabled && accessBlockReason(request.headers.get("cf-ipcountry"), signals) && !isSignInPath(request.nextUrl.pathname)) {
    try {
      if (!(await hasLegacyPaidAccess(request))) {
        return new NextResponse("404 Not Found", {
          status: 404,
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "private, no-store",
            "X-Robots-Tag": "noindex, nofollow",
          },
        });
      }
    } catch {
      return new NextResponse("Access check temporarily unavailable", {
        status: 503,
        headers: { "Cache-Control": "private, no-store" },
      });
    }
  }
  const legalMatch = request.nextUrl.pathname.match(localizedLegalPath);
  if (legalMatch) {
    return NextResponse.redirect(new URL(`/${legalMatch[1]}`, request.url), 308);
  }
  const englishOnlyMatch = request.nextUrl.pathname.match(localizedEnglishOnlyPath);
  if (englishOnlyMatch) {
    return NextResponse.redirect(new URL(`/${englishOnlyMatch[1]}`, request.url), 308);
  }
  if (rootLegalPath.test(request.nextUrl.pathname)) {
    return NextResponse.next();
  }

  const response = intlMiddleware(request);
  if (rootEnglishOnlyPath.test(request.nextUrl.pathname)) {
    response.headers.delete("link");
  }
  return response;
}

export const config = {
  matcher: [
    "/",
    "/(en|pt-BR|nl|ko|de|th|es|fr|it|ja|ar)/:path*",
    "/((?!api/|_next|_vercel|.*\\..*).*)",
  ],
};
