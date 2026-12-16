-- Persist validated ISO-2 country_code on guest user rows created via producerai_open_guest
-- so country analytics and country-based generation dwell policies apply accurately to guests.

CREATE OR REPLACE FUNCTION public.producerai_open_guest(
  p_token text,
  p_user text,
  p_device text,
  p_browser text,
  p_network text,
  p_country_code text DEFAULT NULL::text,
  p_signin_ip text DEFAULT NULL::text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_country text := CASE
    WHEN upper(trim(coalesce(p_country_code, ''))) ~ '^[A-Z]{2}$'
      AND upper(trim(coalesce(p_country_code, ''))) NOT IN ('XX', 'T1')
    THEN upper(trim(p_country_code))
    ELSE NULL
  END;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('producerai_guest-open:' || p_network, 0));
  IF (
    SELECT count(*)
    FROM public.producerai_guest_sessions
    WHERE network_key = p_network
      AND created_at > now() - interval '1 hour'
  ) >= 25 THEN
    RETURN false;
  END IF;

  INSERT INTO public.producerai_users (
    uuid, email, nickname, avatar_url, locale, signin_type, signin_provider, signin_ip,
    country_code, invite_code, invited_by, is_affiliate, signup_device_hash, created_at, updated_at
  ) VALUES (
    p_user, 'g_' || replace(p_user, '-', '') || '@guest.producerai.art', 'Guest', '', 'en', 'guest', 'guest',
    coalesce(p_signin_ip, ''), v_country, '', '', false, p_device, now(), now()
  );

  INSERT INTO public.producerai_guest_sessions (token_hash, user_uuid, device_key, browser_key, network_key)
  VALUES (p_token, p_user, p_device, NULLIF(p_browser, ''), p_network);

  RETURN true;
END $function$;

REVOKE ALL ON FUNCTION public.producerai_open_guest(text, text, text, text, text, text, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.producerai_open_guest(text, text, text, text, text, text, text)
  TO service_role;
