export interface User {
  acquisition_source?: string;
  id?: number;
  uuid?: string;
  email: string;
  created_at?: string;
  nickname: string;
  avatar_url: string;
  locale?: string;
  signin_type?: string;
  signin_ip?: string;
  signin_provider?: string;
  signin_openid?: string;
  credits?: UserCredits;
  invite_code?: string;
  invited_by?: string;
  is_affiliate?: boolean;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  gclid?: string;
  first_landing_page?: string;
  first_landing_path?: string;
  first_referrer?: string;
  first_referrer_domain?: string;
  first_seen_at?: string;
  device_type?: string;
  device_os?: string;
  device_browser?: string;
  device_model?: string;
  screen_resolution?: string;
  country_code?: string;
  country_name?: string;
  daily_music_used_date?: string | null;
}

export interface UserCredits {
  one_time_credits?: number;
  monthly_credits?: number;
  total_credits?: number;
  used_credits?: number;
  left_credits: number;
  free_credits?: number;
  is_recharged?: boolean;
  is_pro?: boolean;
}

export type UserAttribution = Pick<
  User,
  | "acquisition_source"
  | "utm_source"
  | "utm_medium"
  | "utm_campaign"
  | "utm_term"
  | "utm_content"
  | "gclid"
  | "first_landing_page"
  | "first_landing_path"
  | "first_referrer"
  | "first_referrer_domain"
  | "first_seen_at"
>;
