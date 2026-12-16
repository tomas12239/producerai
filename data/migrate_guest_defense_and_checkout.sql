
-- Dola AI + VideoAny DAW-1413 Dual-Defense Guest Trial & Guest Checkout (producerai.art)
ALTER TABLE public.producerai_users ADD COLUMN IF NOT EXISTS signup_device_hash text;
CREATE INDEX IF NOT EXISTS idx_producerai_users_signup_device_hash
  ON public.producerai_users (signup_device_hash) WHERE signup_device_hash IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_producerai_users_signin_type_guest
  ON public.producerai_users (signin_type) WHERE signin_type = 'guest';

CREATE TABLE IF NOT EXISTS public.producerai_guest_sessions (
  token_hash text PRIMARY KEY,
  user_uuid character varying NOT NULL UNIQUE REFERENCES public.producerai_users(uuid) ON DELETE CASCADE,
  device_key text NOT NULL,
  browser_key text,
  network_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '90 days')
);
CREATE INDEX IF NOT EXISTS idx_producerai_guest_sessions_network_created ON public.producerai_guest_sessions (network_key, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_producerai_guest_sessions_device ON public.producerai_guest_sessions (device_key);
CREATE INDEX IF NOT EXISTS idx_producerai_guest_sessions_expires ON public.producerai_guest_sessions (expires_at);

CREATE TABLE IF NOT EXISTS public.producerai_trial_claims (
  device_key text PRIMARY KEY,
  user_uuid character varying NOT NULL UNIQUE REFERENCES public.producerai_users(uuid) ON DELETE CASCADE,
  network_key text NOT NULL,
  browser_key text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_producerai_trial_claims_network_created ON public.producerai_trial_claims (network_key, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_producerai_trial_claims_browser ON public.producerai_trial_claims (browser_key) WHERE browser_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_producerai_trial_claims_created ON public.producerai_trial_claims (created_at DESC);

CREATE TABLE IF NOT EXISTS public.producerai_registered_devices (
  device_key text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.producerai_identity_tombstones (
  signal_type text NOT NULL,
  signal_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '180 days'),
  PRIMARY KEY (signal_type, signal_key)
);
CREATE INDEX IF NOT EXISTS idx_producerai_identity_tombstones_expires ON public.producerai_identity_tombstones (expires_at);

CREATE TABLE IF NOT EXISTS public.producerai_guest_checkout_recovery_tokens (
  token_hash text PRIMARY KEY,
  user_uuid character varying NOT NULL REFERENCES public.producerai_users(uuid) ON DELETE CASCADE,
  order_no character varying NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '7 days'),
  redeemed_at timestamptz
);
CREATE INDEX IF NOT EXISTS idx_producerai_guest_checkout_recovery_tokens_order_no ON public.producerai_guest_checkout_recovery_tokens (order_no);
CREATE INDEX IF NOT EXISTS idx_producerai_guest_checkout_recovery_tokens_user_uuid ON public.producerai_guest_checkout_recovery_tokens (user_uuid);

CREATE TABLE IF NOT EXISTS public.producerai_guest_rate_limits (
  bucket_key text PRIMARY KEY,
  hits integer NOT NULL DEFAULT 1,
  window_start timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_producerai_guest_rate_limits_window ON public.producerai_guest_rate_limits (window_start);

ALTER TABLE public.producerai_guest_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.producerai_trial_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.producerai_registered_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.producerai_identity_tombstones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.producerai_guest_checkout_recovery_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.producerai_guest_rate_limits ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.producerai_guest_sessions, public.producerai_trial_claims, public.producerai_registered_devices, public.producerai_identity_tombstones, public.producerai_guest_checkout_recovery_tokens, public.producerai_guest_rate_limits FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.producerai_guest_sessions, public.producerai_trial_claims, public.producerai_registered_devices, public.producerai_identity_tombstones, public.producerai_guest_checkout_recovery_tokens, public.producerai_guest_rate_limits TO service_role;

CREATE OR REPLACE FUNCTION public.producerai_check_rate_limit(p_bucket_key text, p_window_seconds integer, p_max_hits integer)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_hits integer; v_window_start timestamptz;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('producerai_rl:' || p_bucket_key, 0));
  SELECT hits, window_start INTO v_hits, v_window_start FROM public.producerai_guest_rate_limits WHERE bucket_key = p_bucket_key FOR UPDATE;
  IF NOT FOUND OR v_window_start + make_interval(secs => p_window_seconds) <= now() THEN
    INSERT INTO public.producerai_guest_rate_limits (bucket_key, hits, window_start) VALUES (p_bucket_key, 1, now())
    ON CONFLICT (bucket_key) DO UPDATE SET hits = 1, window_start = now();
    RETURN true;
  END IF;
  IF v_hits >= p_max_hits THEN RETURN false; END IF;
  UPDATE public.producerai_guest_rate_limits SET hits = hits + 1 WHERE bucket_key = p_bucket_key;
  RETURN true;
END $$;

CREATE OR REPLACE FUNCTION public.producerai_open_guest(
  p_token text, p_user text, p_device text, p_browser text, p_network text,
  p_country_code text DEFAULT NULL, p_signin_ip text DEFAULT NULL
) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('producerai_guest-open:' || p_network, 0));
  IF (SELECT count(*) FROM public.producerai_guest_sessions WHERE network_key = p_network AND created_at > now() - interval '1 hour') >= 25 THEN
    RETURN false;
  END IF;
  INSERT INTO public.producerai_users (
    uuid, email, nickname, avatar_url, locale, signin_type, signin_provider, signin_ip,
    invite_code, invited_by, is_affiliate, signup_device_hash, created_at, updated_at
  ) VALUES (
    p_user, 'g_' || replace(p_user, '-', '') || '@guest.producerai.art', 'Guest', '', 'en', 'guest', 'guest',
    coalesce(p_signin_ip, ''), '', '', false, p_device, now(), now()
  );
  INSERT INTO public.producerai_guest_sessions (token_hash, user_uuid, device_key, browser_key, network_key)
  VALUES (p_token, p_user, p_device, NULLIF(p_browser, ''), p_network);
  RETURN true;
END $$;

CREATE OR REPLACE FUNCTION public.producerai_claim_guest_trial(
  p_token text, p_daily_global_limit integer DEFAULT 300,
  p_daily_network_limit integer DEFAULT 3, p_credits integer DEFAULT 10
) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE s public.producerai_guest_sessions%ROWTYPE; day_start timestamptz := date_trunc('day', now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC';
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('producerai_trial-budget', 0));
  SELECT * INTO s FROM public.producerai_guest_sessions WHERE token_hash = p_token AND expires_at > now() FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.producerai_users WHERE uuid = s.user_uuid AND signin_type = 'guest') THEN RETURN false; END IF;
  IF EXISTS (SELECT 1 FROM public.producerai_credits WHERE user_uuid = s.user_uuid AND trans_type = 'new_user')
     OR EXISTS (SELECT 1 FROM public.producerai_trial_claims WHERE user_uuid = s.user_uuid)
     OR EXISTS (SELECT 1 FROM public.producerai_trial_claims WHERE device_key = s.device_key OR (s.browser_key IS NOT NULL AND browser_key = s.browser_key))
     OR EXISTS (SELECT 1 FROM public.producerai_registered_devices WHERE device_key = s.device_key)
     OR EXISTS (SELECT 1 FROM public.producerai_identity_tombstones WHERE expires_at > now() AND (
       (signal_type = 'device' AND signal_key = s.device_key)
       OR (signal_type = 'browser' AND s.browser_key IS NOT NULL AND signal_key = s.browser_key)
     ))
  THEN RETURN false; END IF;
  IF p_daily_global_limit IS NOT NULL AND (SELECT count(*) FROM public.producerai_trial_claims WHERE created_at >= day_start) >= p_daily_global_limit THEN RETURN false; END IF;
  IF p_daily_network_limit IS NOT NULL AND (SELECT count(*) FROM public.producerai_trial_claims WHERE network_key = s.network_key AND created_at >= day_start) >= p_daily_network_limit THEN RETURN false; END IF;
  INSERT INTO public.producerai_trial_claims (device_key, user_uuid, network_key, browser_key) VALUES (s.device_key, s.user_uuid, s.network_key, s.browser_key);
  INSERT INTO public.producerai_credits (trans_no, user_uuid, trans_type, credits, order_no, created_at, expired_at)
  VALUES ('producerai_guest-trial:' || s.user_uuid, s.user_uuid, 'new_user', p_credits, '', now(), now() + interval '1 year');
  INSERT INTO public.producerai_identity_tombstones (signal_type, signal_key, expires_at) VALUES ('device', s.device_key, now() + interval '180 days')
  ON CONFLICT (signal_type, signal_key) DO UPDATE SET expires_at = greatest(public.producerai_identity_tombstones.expires_at, excluded.expires_at);
  IF s.browser_key IS NOT NULL THEN
    INSERT INTO public.producerai_identity_tombstones (signal_type, signal_key, expires_at) VALUES ('browser', s.browser_key, now() + interval '180 days')
    ON CONFLICT (signal_type, signal_key) DO UPDATE SET expires_at = greatest(public.producerai_identity_tombstones.expires_at, excluded.expires_at);
  END IF;
  RETURN true;
END $$;

CREATE OR REPLACE FUNCTION public.producerai_note_registered_device(p_user_uuid text, p_device_key text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF p_device_key IS NULL OR p_device_key = '' THEN RETURN; END IF;
  IF EXISTS (SELECT 1 FROM public.producerai_credits WHERE user_uuid = p_user_uuid AND trans_type = 'new_user')
     OR EXISTS (SELECT 1 FROM public.producerai_orders WHERE user_uuid = p_user_uuid AND status = 'paid') THEN
    INSERT INTO public.producerai_registered_devices (device_key) VALUES (p_device_key) ON CONFLICT DO NOTHING;
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.producerai_merge_guest_into_user(p_token text, p_target_uuid text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE s public.producerai_guest_sessions%ROWTYPE; v_orders integer := 0; v_credits integer := 0;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('producerai_merge:' || p_target_uuid, 0));
  SELECT * INTO s FROM public.producerai_guest_sessions WHERE token_hash = p_token FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('merged', false, 'reason', 'session_not_found'); END IF;
  IF s.user_uuid = p_target_uuid THEN DELETE FROM public.producerai_guest_sessions WHERE token_hash = p_token; RETURN jsonb_build_object('merged', false, 'reason', 'same_user'); END IF;
  IF NOT EXISTS (SELECT 1 FROM public.producerai_users WHERE uuid = s.user_uuid AND signin_type = 'guest') THEN RETURN jsonb_build_object('merged', false, 'reason', 'not_guest'); END IF;
  INSERT INTO public.producerai_registered_devices (device_key) VALUES (s.device_key) ON CONFLICT DO NOTHING;
  UPDATE public.producerai_orders SET user_uuid = p_target_uuid WHERE user_uuid = s.user_uuid;
  GET DIAGNOSTICS v_orders = ROW_COUNT;
  UPDATE public.producerai_credits SET user_uuid = p_target_uuid WHERE user_uuid = s.user_uuid AND trans_type <> 'new_user';
  GET DIAGNOSTICS v_credits = ROW_COUNT;

  DELETE FROM public.producerai_guest_sessions WHERE user_uuid = s.user_uuid;
  RETURN jsonb_build_object('merged', true, 'guest_uuid', s.user_uuid, 'moved_orders', v_orders, 'moved_credits', v_credits);
END $$;

REVOKE ALL ON FUNCTION public.producerai_check_rate_limit(text,integer,integer), public.producerai_open_guest(text,text,text,text,text,text,text),
  public.producerai_claim_guest_trial(text,integer,integer,integer), public.producerai_note_registered_device(text,text), public.producerai_merge_guest_into_user(text,text)
FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.producerai_check_rate_limit(text,integer,integer), public.producerai_open_guest(text,text,text,text,text,text,text),
  public.producerai_claim_guest_trial(text,integer,integer,integer), public.producerai_note_registered_device(text,text), public.producerai_merge_guest_into_user(text,text)
TO service_role;
