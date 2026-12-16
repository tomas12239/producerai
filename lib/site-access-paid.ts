import { getToken } from "next-auth/jwt";
import type { NextRequest } from "next/server";
import { getSupabaseClient, getTableName } from "@/models/db";
import { PAID_ACCESS_CUTOFF, paidBeforeRestriction } from "./site-access-paid-policy";

const sessionCookieNames = [
  "__Secure-authjs.session-token",
  "authjs.session-token",
  "__Secure-next-auth.session-token",
  "next-auth.session-token",
];

export async function hasLegacyPaidAccess(request: NextRequest): Promise<boolean> {
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret) return false;
  const cookieName = sessionCookieNames.find((name) =>
    request.cookies.getAll().some((cookie) => cookie.name === name || cookie.name.startsWith(`${name}.`))
  );
  if (!cookieName) return false;

  const token = await getToken({ req: request, secret, cookieName });
  const userUuid = (token?.user as { uuid?: unknown } | undefined)?.uuid;
  if (typeof userUuid !== "string" || !userUuid) return false;

  const { data, error } = await getSupabaseClient()
    .from(getTableName("orders"))
    .select("created_at,paid_at")
    .eq("user_uuid", userUuid)
    .eq("status", "paid")
    .lte("created_at", PAID_ACCESS_CUTOFF)
    .order("created_at", { ascending: true })
    .limit(50);
  if (error) throw error;
  return Boolean(data?.some(paidBeforeRestriction));
}
