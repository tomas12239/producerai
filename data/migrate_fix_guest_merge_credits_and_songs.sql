-- Fix guest-to-formal account merge so:
-- 1. Formal users never inherit orphaned negative music_reserve debits (-10) without
--    the matching guest new_user (+10) grant (which previously left 100% of merged
--    guest users with -10 ledger debt that silently ate 10 credits from future paid orders).
-- 2. New formal users who signed up before spending their guest +10 credits inherit
--    their unused +10 trial credits instead of losing them.
-- 3. Returning formal users who already received a new_user grant cannot double-dip
--    unused guest +10 credits OR extend expiring formal credit lots via FIFO replay,
--    while still receiving all paid guest credits, orders, and generated songs.
-- 4. Guest-generated creations in public.producerai_image_generations (plus kie/video
--    tasks if present) transfer to the formal account so freshly generated songs remain
--    visible in My Creations after Google sign-in.

CREATE OR REPLACE FUNCTION public.producerai_merge_guest_into_user(p_token text, p_target_uuid text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  s public.producerai_guest_sessions%ROWTYPE;
  v_orders integer := 0;
  v_credits integer := 0;
  v_generations integer := 0;
  v_target_has_new_user boolean := false;
  v_guest_has_paid_credits boolean := false;
  v_guest_new_user integer := 0;
  v_guest_non_order_delta integer := 0;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('producerai_merge:' || p_target_uuid, 0));
  SELECT * INTO s FROM public.producerai_guest_sessions WHERE token_hash = p_token FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('merged', false, 'reason', 'session_not_found');
  END IF;
  IF s.user_uuid = p_target_uuid THEN
    DELETE FROM public.producerai_guest_sessions WHERE token_hash = p_token;
    RETURN jsonb_build_object('merged', false, 'reason', 'same_user');
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.producerai_users
    WHERE uuid = s.user_uuid AND signin_type = 'guest'
  ) THEN
    RETURN jsonb_build_object('merged', false, 'reason', 'not_guest');
  END IF;

  IF EXISTS (SELECT 1 FROM public.producerai_trial_claims WHERE user_uuid = s.user_uuid)
     OR EXISTS (SELECT 1 FROM public.producerai_orders WHERE user_uuid = s.user_uuid AND status = 'paid') THEN
    INSERT INTO public.producerai_identity_tombstones (signal_type, signal_key, created_at, expires_at)
      VALUES ('device_ip', s.network_key || ':' || s.device_key, now(), now() + interval '30 days')
      ON CONFLICT (signal_type, signal_key) DO UPDATE
        SET created_at = now(),
            expires_at = greatest(public.producerai_identity_tombstones.expires_at, now() + interval '30 days');
  END IF;

  UPDATE public.producerai_orders
  SET user_uuid = p_target_uuid
  WHERE user_uuid = s.user_uuid;
  GET DIAGNOSTICS v_orders = ROW_COUNT;

  SELECT EXISTS (
    SELECT 1 FROM public.producerai_credits
    WHERE user_uuid = p_target_uuid AND trans_type = 'new_user'
  ) INTO v_target_has_new_user;

  SELECT EXISTS (
    SELECT 1 FROM public.producerai_credits
    WHERE user_uuid = s.user_uuid AND trans_type IN ('order_pay', 'payment_refund')
  ) INTO v_guest_has_paid_credits;

  SELECT COALESCE(SUM(credits), 0)::integer
  INTO v_guest_new_user
  FROM public.producerai_credits
  WHERE user_uuid = s.user_uuid AND trans_type = 'new_user';

  SELECT COALESCE(SUM(credits), 0)::integer
  INTO v_guest_non_order_delta
  FROM public.producerai_credits
  WHERE user_uuid = s.user_uuid
    AND trans_type NOT IN ('new_user', 'order_pay', 'payment_refund');

  IF NOT v_target_has_new_user THEN
    -- New formal user has no new_user grant yet: move full guest ledger so +10/-10
    -- net to 0 (no debt) and unused +10 trial credits carry over cleanly.
    UPDATE public.producerai_credits
    SET user_uuid = p_target_uuid
    WHERE user_uuid = s.user_uuid;
  ELSIF v_guest_has_paid_credits
        AND (v_guest_new_user + v_guest_non_order_delta) < 0 THEN
    -- Returning formal user with a guest that paid AND consumed beyond the guest
    -- trial: move full ledger so exact net paid balance transfers.
    UPDATE public.producerai_credits
    SET user_uuid = p_target_uuid
    WHERE user_uuid = s.user_uuid;
  ELSE
    -- Returning formal user who already has new_user: transfer only paid/refund
    -- credit rows so guest trial rows remain isolated (zero double-dip, zero
    -- negative debt, and zero FIFO expiry extension).
    UPDATE public.producerai_credits
    SET user_uuid = p_target_uuid
    WHERE user_uuid = s.user_uuid
      AND trans_type IN ('order_pay', 'payment_refund');
  END IF;
  GET DIAGNOSTICS v_credits = ROW_COUNT;

  IF to_regclass('public.producerai_image_generations') IS NOT NULL THEN
    UPDATE public.producerai_image_generations
    SET user_uuid = p_target_uuid
    WHERE user_uuid = s.user_uuid;
    GET DIAGNOSTICS v_generations = ROW_COUNT;
  END IF;

  IF to_regclass('public.producerai_kie_tasks') IS NOT NULL THEN
    UPDATE public.producerai_kie_tasks
    SET user_uuid = p_target_uuid
    WHERE user_uuid = s.user_uuid;
  END IF;

  IF to_regclass('public.producerai_video_tasks') IS NOT NULL THEN
    UPDATE public.producerai_video_tasks
    SET user_uuid = p_target_uuid
    WHERE user_uuid = s.user_uuid;
  END IF;

  DELETE FROM public.producerai_guest_sessions WHERE user_uuid = s.user_uuid;
  RETURN jsonb_build_object(
    'merged', true,
    'guest_uuid', s.user_uuid,
    'moved_orders', v_orders,
    'moved_credits', v_credits,
    'moved_generations', v_generations
  );
END
$function$;

REVOKE ALL ON FUNCTION public.producerai_merge_guest_into_user(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.producerai_merge_guest_into_user(text, text) TO service_role;

-- Ensure music generation refunds always credit the exact account that holds the
-- matching music_reserve debit row, preventing an in-flight guest generation that
-- transferred to a returning formal user (whose debit stayed on the retired guest
-- UUID) from printing +10 unbacked refund credits onto the formal account.
CREATE OR REPLACE FUNCTION public.producerai_refund_music_generation(
  p_generation_uuid text,
  p_user_uuid text,
  p_error_message text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
  v_generation public.producerai_image_generations%ROWTYPE;
  v_reservation public.producerai_credits%ROWTYPE;
  v_refund_user_uuid text;
  v_inserted INTEGER := 0;
  v_generation_day DATE;
BEGIN
  IF COALESCE(p_generation_uuid, '') = '' OR COALESCE(p_user_uuid, '') = '' THEN
    RAISE EXCEPTION 'refund identifiers are required';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('music-task:' || p_generation_uuid, 0)
  );

  SELECT * INTO v_generation
  FROM public.producerai_image_generations
  WHERE uuid = p_generation_uuid
    AND user_uuid = p_user_uuid
    AND provider = 'suno'
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN pg_catalog.jsonb_build_object('result', 'not_found');
  END IF;

  IF v_generation.status = 'failed' THEN
    RETURN pg_catalog.jsonb_build_object('result', 'duplicate');
  END IF;

  IF v_generation.status NOT IN (
    'pending_submission', 'submission_unknown', 'processing'
  ) THEN
    RETURN pg_catalog.jsonb_build_object(
      'result', 'not_refundable', 'status', v_generation.status
    );
  END IF;

  IF v_generation.credit_source = 'daily_free' THEN
    v_generation_day := (v_generation.created_at AT TIME ZONE 'UTC')::date;
    UPDATE public.producerai_users
    SET daily_music_used_date = NULL,
        updated_at = pg_catalog.now()
    WHERE uuid = p_user_uuid
      AND daily_music_used_date = v_generation_day;

    UPDATE public.producerai_image_generations
    SET status = 'failed',
        error_message = COALESCE(NULLIF(p_error_message, ''), 'generation_failed'),
        updated_at = pg_catalog.now()
    WHERE id = v_generation.id;

    RETURN pg_catalog.jsonb_build_object('result', 'refunded');
  END IF;

  SELECT * INTO v_reservation
  FROM public.producerai_credits
  WHERE trans_no = 'music_reserve:' || p_generation_uuid
  LIMIT 1;

  v_refund_user_uuid := COALESCE(NULLIF(v_reservation.user_uuid, ''), p_user_uuid);

  INSERT INTO public.producerai_credits (
    trans_no, created_at, user_uuid, trans_type, credits, order_no, expired_at
  ) VALUES (
    'music_refund:' || p_generation_uuid,
    pg_catalog.now(),
    v_refund_user_uuid,
    'refund',
    v_generation.credits_used,
    COALESCE(v_reservation.order_no, ''),
    COALESCE(v_reservation.expired_at, pg_catalog.now() + INTERVAL '1 year')
  )
  ON CONFLICT (trans_no) DO NOTHING;

  GET DIAGNOSTICS v_inserted = ROW_COUNT;

  UPDATE public.producerai_image_generations
  SET status = 'failed',
      error_message = COALESCE(NULLIF(p_error_message, ''), 'generation_failed'),
      updated_at = pg_catalog.now()
  WHERE id = v_generation.id;

  RETURN pg_catalog.jsonb_build_object(
    'result', CASE WHEN v_inserted = 1 THEN 'refunded' ELSE 'duplicate' END
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.producerai_refund_music_generation(text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.producerai_refund_music_generation(text, text, text) TO service_role;
