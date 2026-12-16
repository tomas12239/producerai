import { NextRequest, NextResponse } from "next/server";
import {
  attachGuestCookies,
  checkEdgeRateLimit,
  extractClientIpFromHeaders,
  redeemGuestCheckoutRecoveryToken,
} from "@/lib/guest-session";

export async function POST(request: NextRequest) {
  try {
    const clientIp = extractClientIpFromHeaders(request.headers);
    const allowed = await checkEdgeRateLimit(`guest-recover:${clientIp}`, 300, 20);
    if (!allowed) {
      return NextResponse.json({ code: -1, message: "Too many recovery attempts" }, { status: 429 });
    }

    const body = (await request.json().catch(() => ({}))) as { token?: string };
    const token = String(body?.token || "").trim();
    if (!token) {
      return NextResponse.json({ code: -1, message: "missing token" }, { status: 400 });
    }

    const recovered = await redeemGuestCheckoutRecoveryToken(token, request.headers);
    if (!recovered) {
      return NextResponse.json(
        { code: -1, message: "Recovery link expired or already redeemed" },
        { status: 404 },
      );
    }

    const response = NextResponse.json({
      code: 0,
      message: "ok",
      data: {
        user_uuid: recovered.userUuid,
        email: recovered.email,
        order_no: recovered.orderNo,
      },
    });
    attachGuestCookies(response, recovered.cookiesToSet);
    return response;
  } catch (error) {
    console.error("[API][/api/guest/recover] failed:", error);
    return NextResponse.json(
      { code: -1, message: "Failed to recover guest checkout session" },
      { status: 500 },
    );
  }
}
