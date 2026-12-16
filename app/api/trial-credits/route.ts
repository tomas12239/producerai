import { getCountryFromCloudflare } from "@/lib/cloudflare-country";
import { getFreeCreditsByCountry } from "@/lib/country-strategy";
import { respData, respErr } from "@/lib/resp";

export async function GET() {
  try {
    const countryInfo = await getCountryFromCloudflare();
    const credits = getFreeCreditsByCountry(countryInfo?.country_code);

    return respData({
      credits,
      country_code: countryInfo?.country_code,
      country_name: countryInfo?.country_name,
    });
  } catch (e) {
    console.log("get trial credits failed: ", e);
    return respErr("get trial credits failed");
  }
}
