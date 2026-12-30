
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

function buildExpiredOAuthCookieHeaders(hostname: string, isSecure: boolean): string[] {
  const cookieNames = [
    "__Secure-authjs.pkce.code_verifier",
    "authjs.pkce.code_verifier",
    "__Secure-authjs.state",
    "authjs.state",
    "__Secure-authjs.nonce",
    "authjs.nonce",
  ];
  const headers: string[] = [];
  const lowerHost = hostname.toLowerCase();
  const includeParentDomain =
    lowerHost === "producerai.art" || lowerHost.endsWith(".producerai.art");

  for (const name of cookieNames) {
    const secureAttr = isSecure || name.startsWith("__Secure-") ? "; Secure" : "";
    headers.push(
      `${name}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT${secureAttr}`,
    );
    if (includeParentDomain) {
      headers.push(
        `${name}=; Path=/; Domain=.producerai.art; HttpOnly; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT${secureAttr}`,
      );
    }
  }
  return headers;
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
          // Self-heal stale or dual-domain PKCE/state cookies so manual retry succeeds cleanly.
          const healedHeaders = new Headers(response.headers);
          for (const cookieHeader of buildExpiredOAuthCookieHeaders(
            url.hostname,
            url.protocol === "https:",
          )) {
            healedHeaders.append("Set-Cookie", cookieHeader);
          }
          return new Response(response.body, {
            status: response.status,
            statusText: response.statusText,
            headers: healedHeaders,
          });
        }
      } catch {
        // Keep original Auth.js redirect response.
      }
    }
  }

  return response;
}

export const { POST } = handlers;
