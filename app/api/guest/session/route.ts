import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { getUserCredits } from "@/services/credit";
import { getFreeCreditsByCountry } from "@/lib/country-strategy";
import { normalizeTrustedIsoCountryCode } from "@/lib/music-audio-fallback";
import {
  attachGuestCookies,
  checkEdgeRateLimit,
  claimGuestTrialCredits,
  ensureGuestSession,
  extractClientIpFromHeaders,
  verifyTurnstileIfConfigured,
} from "@/lib/guest-session";

export async function POST(request: NextRequest) {
  try {
    const clientIp = extractClientIpFromHeaders(request.headers);
    const allowed = await checkEdgeRateLimit(`guest-session:${clientIp}`, 300, 30);
    if (!allowed) {
      return NextResponse.json(
        { code: -1, message: "Too many requests. Please wait a moment." },
        { status: 429 },
      );
    }

    const body = (await request.json().catch(() => ({}))) as {
      mode?: "trial" | "checkout";
      browser_fp?: string;
      device_info?: unknown;
      turnstile_token?: string;
    };
    const mode = body?.mode === "trial" ? "trial" : "checkout";

    const formalSession = await auth();
    if (formalSession?.user?.uuid) {
      const credits = await getUserCredits(formalSession.user.uuid);
      return NextResponse.json({
        code: 0,
        message: "ok",
        data: {
          user_uuid: formalSession.user.uuid,
          email: formalSession.user.email || "",
          is_guest: false,
          trial_granted: false,
          remaining_credits: credits.left_credits,
        },
      });
    }

    if (mode === "trial") {
      const tsOk = await verifyTurnstileIfConfigured(body?.turnstile_token, clientIp);
      if (!tsOk) {
        return NextResponse.json(
          { code: -1, message: "Security check failed. Please retry." },
          { status: 403 },
        );
      }
    }

    // Only trust Cloudflare's edge-populated cf-ipcountry header (never client-spoofable headers).
    const countryCode = normalizeTrustedIsoCountryCode(request.headers.get("cf-ipcountry"));

    const { session, cookiesToSet } = await ensureGuestSession({
      reqHeaders: request.headers,
      browserFingerprint: body?.browser_fp,
      deviceInfo: body?.device_info,
    });

    let trialGranted = false;
    if (mode === "trial" && getFreeCreditsByCountry(countryCode) > 0) {
      trialGranted = await claimGuestTrialCredits(session.tokenHash);
    }

    const credits = await getUserCredits(session.userUuid);
    const response = NextResponse.json({
      code: 0,
      message: "ok",
      data: {
        user_uuid: session.userUuid,
        email: session.email,
        is_guest: true,
        trial_granted: trialGranted,
        remaining_credits: credits.left_credits,
      },
    });
    attachGuestCookies(response, cookiesToSet);
    return response;
  } catch (error) {
    console.error("[API][/api/guest/session] error:", error);
    const message =
      error instanceof Error && error.message === "guest_rate_limited"
        ? "Too many guest sessions from this network. Please sign in or try again later."
        : "Unable to initialize guest session";
    return NextResponse.json(
      { code: -1, message },
      { status: message.includes("Too many") ? 429 : 500 },
    );
  }
}
