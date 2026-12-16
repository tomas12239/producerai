/**
 * 国家策略配置
 * 根据用户的国家代码分配不同的免费积分和处理延迟
 */

// 仅白名单地区的新用户一次性赠送积分，其他及未知地区默认不赠送。
export const DEFAULT_FREE_CREDITS = 0;
const LOW_VALUE_FREE_CREDITS = 0;
const NO_TRIAL_CREDIT_COUNTRIES = new Set([
  "BD", "ID", "IN", "KE", "KH", "MM", "PH", "PK", "SO", "VN",
]);

// 保留低额度分组，当前关闭赠送，后续可通过额度配置恢复。
const LOW_VALUE_FREE_CREDIT_COUNTRIES = new Set([
  "IN",
  "ID",
  "KH",
  "MM",
  "SO",
]);

// 产品赠送白名单：20 积分可生成 2 首歌（每首 10 积分），不是每日赠送。
const HIGH_VALUE_FREE_CREDITS = 20;
const HIGH_VALUE_FREE_CREDIT_COUNTRIES = new Set([
  "AT",
  "AU",
  "BE",
  "BR",
  "CA",
  "CH",
  "CL",
  "DE",
  "DK",
  "ES",
  "FI",
  "FR",
  "GB",
  "HK",
  "IE",
  "IS",
  "IT",
  "JP",
  "KR",
  "LU",
  "MX",
  "NL",
  "NO",
  "NZ",
  "PT",
  "SE",
  "SG",
  "TW",
  "US",
]);

const API_DELAYS = {
  'IN': 2000,    // 印度 - 2秒延迟
  'ID': 3000,    // 印度尼西亚 - 3秒延迟
  'BD': 2000,    // 孟加拉国 - 2秒延迟
  'PK': 2000,    // 巴基斯坦 - 2秒延迟
  'CN': 1000,    // 中国 - 1秒延迟
  'RU': 3000,    // 俄罗斯 - 3秒延迟
  'BR': 2000,    // 巴西 - 2秒延迟
};

// 默认延迟（其他国家：0ms）
const DEFAULT_API_DELAY = 0;

// Low-income countries excluded from the provider-independent pre-generation hold.
const MUSIC_GENERATION_START_DELAY_EXCLUDED_COUNTRIES = new Set([
  "IN",
  "PK",
  "BD",
  "ID",
  "NP",
  "MM",
  "KH",
  "LA",
  "VN",
  "TH",
  "PH",
  "MY",
  "TL",
  "BN",
  "ZA",
]);

// Provider-independent pre-generation hold. Keep this before reservation and
// provider dispatch so Runware, KIE, and future music APIs share the rule.
// Updated from 50s -> 15s per explicit boss instruction (2026-12-14).
const MUSIC_GENERATION_START_DELAY_MS = 15 * 1000;


/**
 * 根据国家代码获取免费积分数量
 * @param countryCode ISO 3166-1 alpha-2 国家代码
 * @returns 免费积分数量
 */
export function getFreeCreditsByCountry(countryCode: string | undefined | null): number {
  if (!countryCode) {
    return DEFAULT_FREE_CREDITS;
  }

  const upperCountryCode = countryCode.trim().toUpperCase();
  if (NO_TRIAL_CREDIT_COUNTRIES.has(upperCountryCode)) {
    return 0;
  }

  if (LOW_VALUE_FREE_CREDIT_COUNTRIES.has(upperCountryCode)) {
    return LOW_VALUE_FREE_CREDITS;
  }

  return HIGH_VALUE_FREE_CREDIT_COUNTRIES.has(upperCountryCode)
    ? HIGH_VALUE_FREE_CREDITS
    : DEFAULT_FREE_CREDITS;
}

/**
 * 根据国家代码获取API处理延迟
 * @param countryCode ISO 3166-1 alpha-2 国家代码
 * @returns 延迟时间（毫秒）
 */
export function getApiDelayByCountry(countryCode: string | undefined | null): number {
  if (!countryCode) {
    return DEFAULT_API_DELAY;
  }

  const upperCountryCode = countryCode.toUpperCase();
  return API_DELAYS[upperCountryCode as keyof typeof API_DELAYS] || DEFAULT_API_DELAY;
}


export function getMusicGenerationStartDelayMsByCountry(countryCode: string | undefined | null): number {
  if (!countryCode) {
    return 0;
  }

  return MUSIC_GENERATION_START_DELAY_EXCLUDED_COUNTRIES.has(countryCode.toUpperCase())
    ? 0
    : MUSIC_GENERATION_START_DELAY_MS;
}

/**
 * 延迟执行函数
 * @param ms 延迟毫秒数
 */
export async function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// isSpecialCreditCountry 和 getCountryCreditInfo 已废弃
