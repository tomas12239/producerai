
import { respData, respErr, respJson } from "@/lib/resp";
import { getUserInfo } from "@/services/user";
import { updateUserAttribution, updateUserDeviceInfo } from "@/models/user";
import { sanitizeDeviceInfo } from "@/lib/device-info";
import {
  getFirstTouchAttributionFromCookieHeader,
  getLegacyUtmAttributionFromCookieHeader,
  mergeFirstTouchAttribution,
  sanitizeFirstTouchAttribution,
} from "@/lib/first-touch-attribution";
import type { UserAttribution } from "@/types/user";

const ATTRIBUTION_FIELDS = [
  "acquisition_source",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "gclid",
  "first_landing_page",
  "first_landing_path",
  "first_referrer",
  "first_referrer_domain",
  "first_seen_at",
] as const;

export async function POST(req: Request) {
  try {
    const user = await getUserInfo();
    if (!user || !user.uuid) {
      return respJson(-2, "no auth");
    }

    const body = await req.json().catch(() => ({}));

    let attributionUpdated = false;
    let deviceUpdated = false;
    const cookie = req.headers.get("cookie") || "";
    const bodyValue =
      body && typeof body === "object"
        ? (body as Record<string, unknown>)
        : {};
    const attribution = mergeFirstTouchAttribution(
      sanitizeFirstTouchAttribution(bodyValue.attribution || bodyValue),
      getFirstTouchAttributionFromCookieHeader(cookie),
      getLegacyUtmAttributionFromCookieHeader(cookie)
    );
    const missingAttribution: UserAttribution = {};
    for (const field of ATTRIBUTION_FIELDS) {
      if (!user[field] && attribution[field]) {
        missingAttribution[field] = attribution[field];
      }
    }
    if (Object.keys(missingAttribution).length > 0) {
      await updateUserAttribution(user.uuid, missingAttribution);
      attributionUpdated = true;
    }

    const deviceInfo = sanitizeDeviceInfo(
      bodyValue.device_info || bodyValue.device || bodyValue
    );
    const deviceResult = await updateUserDeviceInfo(user.uuid, deviceInfo, user);
    deviceUpdated = Boolean(deviceResult);

    return respData({
      updated: attributionUpdated || deviceUpdated,
      attribution_updated: attributionUpdated,
      device_updated: deviceUpdated,
    });
  } catch (e) {
    console.log("update user source failed: ", e);
    return respErr("update user source failed");
  }
}
