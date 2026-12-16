-- Atomic cost and idempotency guards for ProducerAI music generation.
-- Run this in Supabase SQL editor before deploying the matching application code.

BEGIN;

ALTER TABLE public.producerai_image_generations
  ADD COLUMN IF NOT EXISTS client_request_id VARCHAR(128);

ALTER TABLE public.producerai_image_generations
  ADD COLUMN IF NOT EXISTS credit_source VARCHAR(32);

ALTER TABLE public.producerai_users
  ADD COLUMN IF NOT EXISTS daily_music_used_date DATE;

CREATE UNIQUE INDEX IF NOT EXISTS uq_producerai_music_client_request
ON public.producerai_image_generations(user_uuid, client_request_id)
WHERE provider = 'suno' AND client_request_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_producerai_music_kie_task
ON public.producerai_image_generations(kie_task_id)
WHERE provider = 'suno' AND kie_task_id IS NOT NULL AND kie_task_id <> '';

CREATE OR REPLACE FUNCTION public.producerai_reserve_music_generation(
  p_user_uuid TEXT,
  p_client_request_id TEXT,
  p_generation_uuid TEXT,
  p_required_credits INTEGER,
  p_max_concurrent INTEGER,
  p_prompt TEXT,
  p_tags TEXT,
  p_title TEXT,
  p_model TEXT,
  p_instrumental BOOLEAN
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$
DECLARE
  v_existing public.producerai_image_generations%ROWTYPE;
  v_balance BIGINT;
  v_active_count INTEGER;
  v_order_no TEXT := '';
  v_expired_at TIMESTAMPTZ;
  v_theme TEXT;
  v_today DATE := (pg_catalog.now() AT TIME ZONE 'UTC')::date;
  v_signup_date DATE;
  v_daily_used_date DATE;
  v_country_code TEXT;
  v_is_paid BOOLEAN := FALSE;
  v_use_daily_free BOOLEAN := FALSE;
  -- 0 disables daily gifts; set to 1 to restore. Sync with DAILY_MUSIC_FREE_SONGS.
  v_daily_free_songs CONSTANT INTEGER := 0;
  v_credit_source TEXT := 'paid_credit';
BEGIN
  IF COALESCE(p_user_uuid, '') = ''
    OR COALESCE(p_client_request_id, '') = ''
    OR COALESCE(p_generation_uuid, '') = '' THEN
    RAISE EXCEPTION 'music generation identifiers are required';
  END IF;
  IF length(p_client_request_id) > 128 THEN
    RAISE EXCEPTION 'client request id is too long';
  END IF;
  IF p_required_credits <= 0 OR p_max_concurrent <= 0 THEN
    RAISE EXCEPTION 'invalid music generation limits';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('music-user:' || p_user_uuid, 0)
  );

  SELECT (u.created_at AT TIME ZONE 'UTC')::date, u.daily_music_used_date, u.country_code
  INTO v_signup_date, v_daily_used_date, v_country_code
  FROM public.producerai_users AS u
  WHERE u.uuid = p_user_uuid
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'music generation user not found';
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.producerai_orders AS o
    WHERE o.user_uuid = p_user_uuid
      AND o.status = 'paid'
  ) INTO v_is_paid;

  v_use_daily_free := v_daily_free_songs > 0
    AND NOT v_is_paid
    AND v_signup_date IS NOT NULL
    AND v_today > v_signup_date
    AND v_daily_used_date IS DISTINCT FROM v_today
    AND COALESCE(pg_catalog.upper(pg_catalog.btrim(v_country_code)), '') NOT IN (
      'BN', 'KH', 'LA', 'MM', 'PH', 'TH', 'TL', 'VN',
      'BW', 'SZ', 'LS', 'NA',
      'IN', 'SD', 'NG', 'BD', 'PK', 'DO', 'EG'
    );

  SELECT * INTO v_existing
  FROM public.producerai_image_generations
  WHERE user_uuid = p_user_uuid
    AND client_request_id = p_client_request_id
    AND provider = 'suno'
  LIMIT 1;

  IF FOUND THEN
    RETURN pg_catalog.jsonb_build_object(
      'result', 'duplicate',
      'generation_id', v_existing.uuid,
      'status', v_existing.status,
      'task_id', NULLIF(v_existing.kie_task_id, '')
    );
  END IF;

  IF v_use_daily_free THEN
    v_credit_source := 'daily_free';
  ELSE
    SELECT COALESCE(SUM(credits), 0) INTO v_balance
    FROM public.producerai_credits
    WHERE user_uuid = p_user_uuid
      AND expired_at >= pg_catalog.now();

    IF v_balance < p_required_credits THEN
      RETURN pg_catalog.jsonb_build_object('result', 'insufficient_credits');
    END IF;
  END IF;

  SELECT COUNT(*) INTO v_active_count
  FROM public.producerai_image_generations
  WHERE user_uuid = p_user_uuid
    AND provider = 'suno'
    AND status IN ('pending_submission', 'submission_unknown', 'processing', 'finalizing');

  IF v_active_count >= p_max_concurrent THEN
    RETURN pg_catalog.jsonb_build_object('result', 'concurrency_limited');
  END IF;

  IF v_use_daily_free THEN
    UPDATE public.producerai_users
    SET daily_music_used_date = v_today,
        updated_at = pg_catalog.now()
    WHERE uuid = p_user_uuid;
  END IF;

  IF NOT v_use_daily_free THEN
    SELECT ledger.order_no, ledger.expired_at
    INTO v_order_no, v_expired_at
    FROM (
      SELECT c.order_no, c.expired_at,
        SUM(c.credits) OVER (ORDER BY c.expired_at ASC, c.id ASC) AS running_balance
      FROM public.producerai_credits AS c
      WHERE c.user_uuid = p_user_uuid
        AND c.expired_at >= pg_catalog.now()
    ) AS ledger
    WHERE ledger.running_balance >= p_required_credits
    ORDER BY ledger.expired_at ASC
    LIMIT 1;

    IF v_expired_at IS NULL THEN
      RAISE EXCEPTION 'could not select a credit expiry bucket';
    END IF;
  END IF;

  v_theme := pg_catalog.jsonb_build_object(
    'mv', p_model,
    'tags', p_tags,
    'title', p_title,
    'make_instrumental', p_instrumental
  )::TEXT;

  IF NOT v_use_daily_free THEN
    INSERT INTO public.producerai_credits (
      trans_no, created_at, user_uuid, trans_type, credits, order_no, expired_at
    ) VALUES (
      'music_reserve:' || p_generation_uuid,
      pg_catalog.now(),
      p_user_uuid,
      'generate_music',
      -p_required_credits,
      COALESCE(v_order_no, ''),
      v_expired_at
    );
  END IF;

  INSERT INTO public.producerai_image_generations (
    uuid, user_uuid, original_image_url, generated_image_url, theme, elements,
    status, credits_used, created_at, updated_at, kie_task_id, r2_url,
    provider, model, error_message, cost_time, client_request_id, credit_source
  ) VALUES (
    p_generation_uuid, p_user_uuid, '', '', v_theme, COALESCE(p_prompt, ''),
    'pending_submission', p_required_credits, pg_catalog.now(), pg_catalog.now(), '', '',
    'suno', p_model, '', 0, p_client_request_id, v_credit_source
  );

  RETURN pg_catalog.jsonb_build_object(
    'result', 'reserved',
    'generation_id', p_generation_uuid,
    'status', 'pending_submission',
    'task_id', NULL
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.producerai_refund_music_generation(
  p_generation_uuid TEXT,
  p_user_uuid TEXT,
  p_error_message TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$
DECLARE
  v_generation public.producerai_image_generations%ROWTYPE;
  v_reservation public.producerai_credits%ROWTYPE;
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

  INSERT INTO public.producerai_credits (
    trans_no, created_at, user_uuid, trans_type, credits, order_no, expired_at
  ) VALUES (
    'music_refund:' || p_generation_uuid,
    pg_catalog.now(),
    p_user_uuid,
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
$$;

REVOKE EXECUTE ON FUNCTION public.producerai_reserve_music_generation(
  TEXT, TEXT, TEXT, INTEGER, INTEGER, TEXT, TEXT, TEXT, TEXT, BOOLEAN
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.producerai_reserve_music_generation(
  TEXT, TEXT, TEXT, INTEGER, INTEGER, TEXT, TEXT, TEXT, TEXT, BOOLEAN
) TO service_role;

REVOKE EXECUTE ON FUNCTION public.producerai_refund_music_generation(
  TEXT, TEXT, TEXT
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.producerai_refund_music_generation(
  TEXT, TEXT, TEXT
) TO service_role;

COMMIT;
