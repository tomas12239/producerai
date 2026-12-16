import { getCountryFromCloudflare } from "@/lib/cloudflare-country";
import { DAILY_MUSIC_FREE_SONGS, isDailyMusicAllowanceCountryAllowed } from "@/lib/daily-music-allowance-policy";
import { respData, respErr } from "@/lib/resp";
import { findUserByUuid } from "@/models/user";
import { getFirstPaidOrderByUserUuid } from "@/models/order";
import { getUserUuid } from "@/services/user";

function utcDate(value: Date) {
  return value.toISOString().slice(0, 10);
}

export async function GET() {
  if (DAILY_MUSIC_FREE_SONGS <= 0) {
    return respData({ eligible: false, reason: "disabled", dailyFreeSongs: 0 });
  }

  try {
    const userUuid = await getUserUuid();
    const user = userUuid ? await findUserByUuid(userUuid) : undefined;
    const cloudflareCountry = await getCountryFromCloudflare();
    const countryCode = user?.country_code || cloudflareCountry?.country_code;
    const countryAllowed = isDailyMusicAllowanceCountryAllowed(countryCode);

    if (!countryAllowed) {
      return respData({ eligible: false, reason: "country_ineligible" });
    }

    if (!userUuid || !user) {
      return respData({ eligible: true, authenticated: false, usedToday: false });
    }

    const paidOrder = await getFirstPaidOrderByUserUuid(userUuid);
    if (paidOrder) {
      return respData({ eligible: false, reason: "paid_user", authenticated: true });
    }

    const today = utcDate(new Date());
    const signupDate = user.created_at ? utcDate(new Date(user.created_at)) : today;
    const usedToday = user.daily_music_used_date === today;

    return respData({
      eligible: today > signupDate,
      authenticated: true,
      usedToday,
      signupDay: today === signupDate,
    });
  } catch (error) {
    console.error("daily music allowance status failed", error);
    return respErr("daily music allowance status failed");
  }
}
