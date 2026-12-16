-- Guest & free-trial anti-false-positive migration for producerai (videoany.ai 5-point standard)
-- Note: producerai_identity_tombstones uses created_at (not claimed_at).
BEGIN;

-- 1) Replace global PRIMARY KEY on device_key with PRIMARY KEY (user_uuid),
--    and drop any standalone single-column UNIQUE constraints/indexes on device_key or browser_key.
DO $$
DECLARE
  pk_cols text;
  r record;
BEGIN
  SELECT string_agg(a.attname, ',' ORDER BY u.ord) INTO pk_cols
  FROM pg_constraint c
  JOIN unnest(c.conkey) WITH ORDINALITY AS u(attnum, ord) ON true
  JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = u.attnum
  WHERE c.conrelid = 'public.producerai_trial_claims'::regclass AND c.contype = 'p';

  IF pk_cols IS DISTINCT FROM 'user_uuid' THEN
    FOR r IN
      SELECT conname FROM pg_constraint
      WHERE conrelid = 'public.producerai_trial_claims'::regclass AND contype = 'p'
    LOOP
      EXECUTE format('ALTER TABLE public.producerai_trial_claims DROP CONSTRAINT %I', r.conname);
    END LOOP;
    ALTER TABLE public.producerai_trial_claims ADD CONSTRAINT producerai_trial_claims_pkey PRIMARY KEY (user_uuid);
  END IF;

  FOR r IN
    SELECT conname, pg_get_constraintdef(oid) AS def
    FROM pg_constraint
    WHERE conrelid = 'public.producerai_trial_claims'::regclass AND contype = 'u'
  LOOP
    IF ((r.def ~ '(device_key|device_hash|hardware_key)' AND r.def !~ '(network_key|ip_hash)')
        OR (r.def ~ '(browser_key|browser_hash)' AND r.def !~ '(user_uuid|user_id)')
        OR r.def ~ 'UNIQUE \(user_uuid\)') THEN
      EXECUTE format('ALTER TABLE public.producerai_trial_claims DROP CONSTRAINT %I', r.conname);
    END IF;
  END LOOP;

  FOR r IN
    SELECT i.indexname, i.indexdef
    FROM pg_indexes i
    WHERE i.schemaname = 'public'
      AND i.tablename = 'producerai_trial_claims'
      AND i.indexdef ILIKE 'CREATE UNIQUE INDEX%'
      AND NOT EXISTS (
        SELECT 1 FROM pg_constraint c
        WHERE c.conrelid = 'public.producerai_trial_claims'::regclass AND c.conname = i.indexname
      )
  LOOP
    IF ((r.indexdef ~ '(device_key|device_hash|hardware_key)' AND r.indexdef !~ '(network_key|ip_hash)')
        OR (r.indexdef ~ '(browser_key|browser_hash)' AND r.indexdef !~ '(user_uuid|user_id)')) THEN
      EXECUTE format('DROP INDEX IF EXISTS public.%I', r.indexname);
    END IF;
  END LOOP;
END $$;

CREATE INDEX IF NOT EXISTS producerai_trial_claims_device_network_created_idx
  ON public.producerai_trial_claims (device_key, network_key, created_at DESC);

CREATE INDEX IF NOT EXISTS producerai_trial_claims_browser_created_idx
  ON public.producerai_trial_claims (browser_key, created_at DESC)
  WHERE browser_key IS NOT NULL;

-- 2) Purge global 'device' tombstones FIRST, dynamically drop CHECK constraints on signal_type/kind,
--    and enforce 30-day rolling TTL.
ALTER TABLE public.producerai_identity_tombstones
  ALTER COLUMN expires_at SET DEFAULT (now() + interval '30 days');

DELETE FROM public.producerai_identity_tombstones WHERE signal_type = 'device';

DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT conname, pg_get_constraintdef(oid) AS def
    FROM pg_constraint
    WHERE conrelid = 'public.producerai_identity_tombstones'::regclass AND contype = 'c'
  LOOP
    IF r.def ~ '(signal_type|kind)' THEN
      EXECUTE format('ALTER TABLE public.producerai_identity_tombstones DROP CONSTRAINT %I', r.conname);
    END IF;
  END LOOP;
END $$;

ALTER TABLE public.producerai_identity_tombstones
  ADD CONSTRAINT producerai_identity_tombstones_signal_type_check
  CHECK (signal_type IN ('device_ip', 'browser'));

UPDATE public.producerai_identity_tombstones
  SET expires_at = LEAST(expires_at, created_at + interval '30 days')
  WHERE signal_type = 'browser' AND expires_at > created_at + interval '30 days';

-- 3) Guest trial claim RPC:
--    - Same-IP + 30d device check (0% cross-IP collisions)
--    - 30d rolling browser cooldown
--    - 3/24h + 10/30d NAT slots (paid users excluded)
--    - Strict lock hierarchy: brw -> net -> user (deadlock-free, no global budget lock, no site-wide daily cap)
CREATE OR REPLACE FUNCTION public.producerai_claim_guest_trial(
  p_token text,
  p_daily_global_limit integer DEFAULT NULL,
  p_daily_network_limit integer DEFAULT 3,
  p_credits integer DEFAULT 10
)
 RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp' AS $function$
DECLARE
  s public.producerai_guest_sessions%ROWTYPE;
  scoped_device_sig text;
BEGIN
  SELECT * INTO s FROM public.producerai_guest_sessions WHERE token_hash = p_token AND expires_at > now();
  IF NOT FOUND THEN RETURN false; END IF;

  IF s.browser_key IS NOT NULL AND s.browser_key <> '' THEN
    PERFORM pg_advisory_xact_lock(hashtextextended('producerai-trial:brw:' || s.browser_key, 0));
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('producerai-trial:net:' || s.network_key, 0));
  PERFORM pg_advisory_xact_lock(hashtextextended('producerai-trial:user:' || s.user_uuid, 0));

  SELECT * INTO s FROM public.producerai_guest_sessions WHERE token_hash = p_token AND expires_at > now() FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;

  IF NOT EXISTS (SELECT 1 FROM public.producerai_users WHERE uuid = s.user_uuid AND signin_type = 'guest') THEN
    RETURN false;
  END IF;

  scoped_device_sig := s.network_key || ':' || s.device_key;

  IF EXISTS (SELECT 1 FROM public.producerai_credits WHERE user_uuid = s.user_uuid AND trans_type = 'new_user')
     OR EXISTS (SELECT 1 FROM public.producerai_trial_claims WHERE user_uuid = s.user_uuid)
  THEN
    RETURN false;
  END IF;

  -- Same device on SAME IP within 30 days
  IF EXISTS (
       SELECT 1 FROM public.producerai_trial_claims c
       WHERE c.network_key = s.network_key
         AND c.created_at > now() - interval '30 days'
         AND c.device_key = s.device_key
     )
     OR EXISTS (
       SELECT 1 FROM public.producerai_identity_tombstones t
       WHERE t.expires_at > now()
         AND t.signal_type = 'device_ip'
         AND t.signal_key = scoped_device_sig
     )
  THEN
    RETURN false;
  END IF;

  -- Same browser within 30-day rolling cooldown
  IF s.browser_key IS NOT NULL AND s.browser_key <> '' AND (
       EXISTS (SELECT 1 FROM public.producerai_trial_claims c WHERE c.browser_key = s.browser_key AND c.created_at > now() - interval '30 days')
       OR EXISTS (SELECT 1 FROM public.producerai_identity_tombstones t WHERE t.expires_at > now() AND t.signal_type = 'browser' AND t.signal_key = s.browser_key)
     )
  THEN
    RETURN false;
  END IF;

  -- NAT slots: 3/24h + 10/30d (paid users excluded)
  IF (SELECT count(*) FROM public.producerai_trial_claims c
      WHERE c.network_key = s.network_key AND c.created_at > now() - interval '24 hours'
        AND c.user_uuid <> s.user_uuid
        AND NOT EXISTS (SELECT 1 FROM public.producerai_orders o WHERE o.user_uuid = c.user_uuid AND o.status = 'paid')) >= 3
     OR (SELECT count(*) FROM public.producerai_trial_claims c
         WHERE c.network_key = s.network_key AND c.created_at > now() - interval '30 days'
           AND c.user_uuid <> s.user_uuid
           AND NOT EXISTS (SELECT 1 FROM public.producerai_orders o WHERE o.user_uuid = c.user_uuid AND o.status = 'paid')) >= 10
  THEN
    RETURN false;
  END IF;

  INSERT INTO public.producerai_trial_claims (device_key, user_uuid, network_key, browser_key)
    VALUES (s.device_key, s.user_uuid, s.network_key, NULLIF(s.browser_key, ''))
    ON CONFLICT (user_uuid) DO NOTHING;

  INSERT INTO public.producerai_credits (trans_no, user_uuid, trans_type, credits, order_no, created_at, expired_at)
    VALUES ('producerai_guest-trial:' || s.user_uuid, s.user_uuid, 'new_user', p_credits, '', now(), now() + interval '1 year')
    ON CONFLICT (trans_no) DO NOTHING;

  INSERT INTO public.producerai_identity_tombstones (signal_type, signal_key, created_at, expires_at)
    VALUES ('device_ip', scoped_device_sig, now(), now() + interval '30 days')
    ON CONFLICT (signal_type, signal_key) DO UPDATE
      SET created_at = now(), expires_at = greatest(public.producerai_identity_tombstones.expires_at, now() + interval '30 days');

  IF s.browser_key IS NOT NULL AND s.browser_key <> '' THEN
    INSERT INTO public.producerai_identity_tombstones (signal_type, signal_key, created_at, expires_at)
      VALUES ('browser', s.browser_key, now(), now() + interval '30 days')
      ON CONFLICT (signal_type, signal_key) DO UPDATE
        SET created_at = now(), expires_at = greatest(public.producerai_identity_tombstones.expires_at, now() + interval '30 days');
  END IF;

  RETURN true;
END $function$;

-- 4) Direct Google signup RPC sharing exact same 3/24h + 10/30d NAT slots
CREATE OR REPLACE FUNCTION public.producerai_claim_registered_trial(p_user text, p_network text DEFAULT NULL, p_credits integer DEFAULT 20)
 RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp' AS $function$
BEGIN
  IF p_user IS NULL OR p_user = '' OR p_credits <= 0 THEN RETURN false; END IF;
  IF p_network IS NOT NULL AND p_network <> '' THEN
    PERFORM pg_advisory_xact_lock(hashtextextended('producerai-trial:net:' || p_network, 0));
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('producerai-trial:user:' || p_user, 0));

  IF EXISTS (SELECT 1 FROM public.producerai_credits WHERE user_uuid = p_user AND trans_type = 'new_user')
     OR EXISTS (SELECT 1 FROM public.producerai_trial_claims WHERE user_uuid = p_user)
  THEN
    RETURN false;
  END IF;

  IF p_network IS NOT NULL AND p_network <> '' THEN
    IF (SELECT count(*) FROM public.producerai_trial_claims c
        WHERE c.network_key = p_network AND c.created_at > now() - interval '24 hours'
          AND c.user_uuid <> p_user
          AND NOT EXISTS (SELECT 1 FROM public.producerai_orders o WHERE o.user_uuid = c.user_uuid AND o.status = 'paid')) >= 3
       OR (SELECT count(*) FROM public.producerai_trial_claims c
           WHERE c.network_key = p_network AND c.created_at > now() - interval '30 days'
             AND c.user_uuid <> p_user
             AND NOT EXISTS (SELECT 1 FROM public.producerai_orders o WHERE o.user_uuid = c.user_uuid AND o.status = 'paid')) >= 10
    THEN
      RETURN false;
    END IF;

    INSERT INTO public.producerai_trial_claims (device_key, user_uuid, network_key, browser_key)
      VALUES ('oauth:' || p_user, p_user, p_network, NULL)
      ON CONFLICT (user_uuid) DO NOTHING;
  END IF;

  INSERT INTO public.producerai_credits (trans_no, user_uuid, trans_type, credits, order_no, created_at, expired_at)
    VALUES ('producerai-trial:' || p_user, p_user, 'new_user', p_credits, '', now(), now() + interval '1 year')
    ON CONFLICT (trans_no) DO NOTHING;

  RETURN true;
END $function$;

-- 5) Companion RPCs (write IP-scoped 'device_ip' + 30d TTL into identity_tombstones; no unscoped registered_devices writes)
CREATE OR REPLACE FUNCTION public.producerai_note_registered_device(p_user_uuid text, p_device_key text)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp' AS $function$
BEGIN
  IF p_user_uuid IS NULL OR p_device_key IS NULL OR p_device_key = '' THEN RETURN; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('producerai-trial:user:' || p_user_uuid, 0));
  IF EXISTS (SELECT 1 FROM public.producerai_credits WHERE user_uuid = p_user_uuid AND trans_type = 'new_user')
     OR EXISTS (SELECT 1 FROM public.producerai_orders WHERE user_uuid = p_user_uuid AND status = 'paid') THEN
    INSERT INTO public.producerai_identity_tombstones (signal_type, signal_key, created_at, expires_at)
      VALUES ('device_ip', p_device_key, now(), now() + interval '30 days')
      ON CONFLICT (signal_type, signal_key) DO UPDATE
        SET created_at = now(), expires_at = greatest(public.producerai_identity_tombstones.expires_at, now() + interval '30 days');
  END IF;
END $function$;

CREATE OR REPLACE FUNCTION public.producerai_merge_guest_into_user(p_token text, p_target_uuid text)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp' AS $function$
DECLARE
  s public.producerai_guest_sessions%ROWTYPE;
  v_orders integer := 0;
  v_credits integer := 0;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('producerai_merge:' || p_target_uuid, 0));
  SELECT * INTO s FROM public.producerai_guest_sessions WHERE token_hash = p_token FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('merged', false, 'reason', 'session_not_found'); END IF;
  IF s.user_uuid = p_target_uuid THEN
    DELETE FROM public.producerai_guest_sessions WHERE token_hash = p_token;
    RETURN jsonb_build_object('merged', false, 'reason', 'same_user');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.producerai_users WHERE uuid = s.user_uuid AND signin_type = 'guest') THEN
    RETURN jsonb_build_object('merged', false, 'reason', 'not_guest');
  END IF;

  IF EXISTS (SELECT 1 FROM public.producerai_trial_claims WHERE user_uuid = s.user_uuid)
     OR EXISTS (SELECT 1 FROM public.producerai_orders WHERE user_uuid = s.user_uuid AND status = 'paid') THEN
    INSERT INTO public.producerai_identity_tombstones (signal_type, signal_key, created_at, expires_at)
      VALUES ('device_ip', s.network_key || ':' || s.device_key, now(), now() + interval '30 days')
      ON CONFLICT (signal_type, signal_key) DO UPDATE
        SET created_at = now(), expires_at = greatest(public.producerai_identity_tombstones.expires_at, now() + interval '30 days');
  END IF;

  UPDATE public.producerai_orders SET user_uuid = p_target_uuid WHERE user_uuid = s.user_uuid;
  GET DIAGNOSTICS v_orders = ROW_COUNT;
  UPDATE public.producerai_credits SET user_uuid = p_target_uuid WHERE user_uuid = s.user_uuid AND trans_type <> 'new_user';
  GET DIAGNOSTICS v_credits = ROW_COUNT;

  DELETE FROM public.producerai_guest_sessions WHERE user_uuid = s.user_uuid;
  RETURN jsonb_build_object('merged', true, 'guest_uuid', s.user_uuid, 'moved_orders', v_orders, 'moved_credits', v_credits);
END $function$;

-- 6) Lock down ALL created/modified/guest RPCs strictly to service_role!
REVOKE ALL ON FUNCTION public.producerai_check_rate_limit(text, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.producerai_check_rate_limit(text, integer, integer) TO service_role;

REVOKE ALL ON FUNCTION public.producerai_open_guest(text, text, text, text, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.producerai_open_guest(text, text, text, text, text, text, text) TO service_role;

REVOKE ALL ON FUNCTION public.producerai_claim_guest_trial(text, integer, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.producerai_claim_guest_trial(text, integer, integer, integer) TO service_role;

REVOKE ALL ON FUNCTION public.producerai_claim_registered_trial(text, text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.producerai_claim_registered_trial(text, text, integer) TO service_role;

REVOKE ALL ON FUNCTION public.producerai_note_registered_device(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.producerai_note_registered_device(text, text) TO service_role;

REVOKE ALL ON FUNCTION public.producerai_merge_guest_into_user(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.producerai_merge_guest_into_user(text, text) TO service_role;

COMMIT;
