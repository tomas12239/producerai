
import { auth, handlers } from "@/auth";
import { sanitizeAuthCallbackPath } from "@/lib/auth-callback-sanitizer";
import type { NextRequest } from "next/server";

export const runtime = "nodejs";

function resolveSafePostAuthRedirect(request: NextRequest, requestUrl: URL): URL {
  const rawCallback =
    request.cookies.get("__Secure-authjs.callback-url")?.value ||
    request.cookies.get("authjs.callback-url")?.value ||
    "";
  const safePath = sanitizeAuthCallbackPath(rawCallback, requestUrl.origin, {
    allowAbsoluteUrl: true,
  });
  if (safePath) {
    const finalUrl = new URL(safePath, requestUrl.origin);
    if (finalUrl.origin === requestUrl.origin) {
      return finalUrl;
    }
  }
  return new URL("/", requestUrl.origin);
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  if (
    url.pathname.endsWith("/api/auth/callback/google") &&
    url.searchParams.get("error") === "access_denied"
  ) {
    return Response.redirect(new URL("/auth/error?error=AccessDenied", url));
  }

  const response = await handlers.GET(request);

  if (
    url.pathname.endsWith("/api/auth/callback/google") &&
    response.status >= 300 &&
    response.status < 400
  ) {
    const location = response.headers.get("location");
    if (location) {
      try {
        const redirectTarget = new URL(location, url.origin);
        if (
          redirectTarget.pathname.endsWith("/auth/error") &&
          redirectTarget.searchParams.get("error") === "Configuration"
        ) {
          const existingSession = await auth().catch(() => null);
          if (existingSession?.user) {
            return Response.redirect(resolveSafePostAuthRedirect(request, url), 302);
          }
        }
      } catch {
        // Keep original Auth.js redirect response.
      }
    }
  }

  return response;
}

export const { POST } = handlers;
