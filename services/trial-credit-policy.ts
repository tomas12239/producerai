import { getFreeCreditsByCountry } from "@/lib/country-strategy";
import { normalizeTrialCreditIp, isTrialCreditBlockedIp } from "@/lib/trial-credit-blocklist";
import { countRecentUsersBySigninIp } from "@/models/user";

const IP_SIGNUP_LOOKBACK_DAYS = 30;
const MAX_TRIAL_CREDIT_SIGNUPS_PER_IP = 2;

export interface NewUserTrialCreditDecision {
  credits: number;
  reason: "eligible" | "blocked_ip" | "ip_signup_limit" | "lookup_failed";
  recentSignupCount?: number;
}

function getSignupLookbackStart(days: number) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

export async function resolveNewUserTrialCredits({
  countryCode,
  signinIp,
}: {
  countryCode?: string | null;
  signinIp?: string | null;
}): Promise<NewUserTrialCreditDecision> {
  const normalizedIp = normalizeTrialCreditIp(signinIp);

  if (isTrialCreditBlockedIp(normalizedIp)) {
    return {
      credits: 0,
      reason: "blocked_ip",
    };
  }

  if (!normalizedIp) {
    return {
      credits: getFreeCreditsByCountry(countryCode),
      reason: "eligible",
    };
  }

  try {
    const recentSignupCount = await countRecentUsersBySigninIp({
      signinIp: normalizedIp,
      since: getSignupLookbackStart(IP_SIGNUP_LOOKBACK_DAYS),
      limit: MAX_TRIAL_CREDIT_SIGNUPS_PER_IP + 1,
    });

    if (recentSignupCount > MAX_TRIAL_CREDIT_SIGNUPS_PER_IP) {
      return {
        credits: 0,
        reason: "ip_signup_limit",
        recentSignupCount,
      };
    }

    return {
      credits: getFreeCreditsByCountry(countryCode),
      reason: "eligible",
      recentSignupCount,
    };
  } catch (error) {
    console.warn("[trial-credit-policy] failed to check signin_ip signup count", {
      signin_ip: normalizedIp,
      error,
    });

    return {
      credits: getFreeCreditsByCountry(countryCode),
      reason: "lookup_failed",
    };
  }
}
