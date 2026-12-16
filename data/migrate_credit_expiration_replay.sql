-- Rebuild the spendable balance from credit grants and their consumption order.
-- Generation debits historically received a one-year expiry even when they
-- consumed a monthly grant. Summing rows by their own expiry lets those debits
-- survive the grant and offset the next renewal.
CREATE OR REPLACE FUNCTION public.producerai_effective_credit_balance(
  p_user_uuid TEXT,
  p_at TIMESTAMPTZ DEFAULT pg_catalog.now()
) RETURNS NUMERIC
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog
AS $function$
DECLARE
  v_row RECORD;
  v_expiries TIMESTAMPTZ[] := ARRAY[]::TIMESTAMPTZ[];
  v_remaining NUMERIC[] := ARRAY[]::NUMERIC[];
  v_debt NUMERIC := 0;
  v_amount NUMERIC;
  v_pick INTEGER;
  v_take NUMERIC;
  v_balance NUMERIC := 0;
  v_legacy_balance NUMERIC := 0;
  v_i INTEGER;
  v_allocations JSONB := '{}'::JSONB;
  v_parts JSONB;
  v_part JSONB;
  v_index INTEGER;
BEGIN
  SELECT COALESCE(pg_catalog.sum(c.credits), 0) INTO v_legacy_balance
  FROM public.producerai_credits AS c
  WHERE c.user_uuid = p_user_uuid AND c.created_at <= p_at AND c.expired_at >= p_at;
  IF NOT EXISTS (
    SELECT 1 FROM public.producerai_credits AS c
    WHERE c.user_uuid = p_user_uuid AND c.credits > 0 AND c.expired_at < p_at
  ) THEN
    RETURN GREATEST(v_legacy_balance, 0);
  END IF;
  -- Match each refund to the debit lot(s) it reverses. Replaying both at their
  -- actual timestamps preserves allocation when other generations intervened.
  FOR v_row IN
    SELECT c.trans_no, c.created_at, c.credits, c.expired_at,
           CASE WHEN c.trans_no LIKE 'music_refund:%' THEN 'music_reserve:' || pg_catalog.substr(c.trans_no, pg_catalog.length('music_refund:') + 1) WHEN c.trans_no LIKE 'generation_refund:video:%' THEN 'video-reserve:' || pg_catalog.substr(c.trans_no, pg_catalog.length('generation_refund:video:') + 1) END AS refund_debit
    FROM public.producerai_credits AS c
    WHERE c.user_uuid = p_user_uuid
      AND c.created_at <= p_at
      -- Temporary customer restorations keep the legacy SUM-based guard usable
      -- before this migration is installed; replay must never count them twice.
      AND c.trans_type <> 'legacy_balance_bridge'
    ORDER BY c.created_at, c.id
  LOOP
    IF v_row.credits > 0 THEN
      v_amount := v_row.credits;
      IF v_row.refund_debit IS NOT NULL
        AND v_allocations ? v_row.refund_debit THEN
        v_parts := v_allocations -> v_row.refund_debit;
        FOR v_part IN SELECT value FROM pg_catalog.jsonb_array_elements(v_parts) LOOP
          v_index := (v_part ->> 0)::INTEGER;
          v_take := LEAST(v_amount, (v_part ->> 1)::NUMERIC);
          v_remaining[v_index] := v_remaining[v_index] + v_take;
          v_amount := v_amount - v_take;
          EXIT WHEN v_amount <= 0;
        END LOOP;
      END IF;
      IF v_debt > 0 THEN
        v_take := LEAST(v_amount, v_debt);
        v_debt := v_debt - v_take;
        v_amount := v_amount - v_take;
      END IF;
      IF v_amount > 0 AND COALESCE(v_row.expired_at, 'infinity'::TIMESTAMPTZ) >= v_row.created_at THEN
        v_expiries := pg_catalog.array_append(v_expiries, COALESCE(v_row.expired_at, 'infinity'::TIMESTAMPTZ));
        v_remaining := pg_catalog.array_append(v_remaining, v_amount);
      END IF;
    ELSIF v_row.credits < 0 THEN
      v_amount := -v_row.credits;
      v_parts := '[]'::JSONB;
      WHILE v_amount > 0 LOOP
        v_pick := NULL;
        FOR v_i IN 1..COALESCE(pg_catalog.array_length(v_expiries, 1), 0) LOOP
          IF v_remaining[v_i] > 0
            AND v_expiries[v_i] >= v_row.created_at
            AND (v_pick IS NULL OR v_expiries[v_i] < v_expiries[v_pick]) THEN
            v_pick := v_i;
          END IF;
        END LOOP;
        IF v_pick IS NULL THEN
          v_debt := v_debt + v_amount;
          EXIT;
        END IF;
        v_take := LEAST(v_amount, v_remaining[v_pick]);
        v_remaining[v_pick] := v_remaining[v_pick] - v_take;
        v_amount := v_amount - v_take;
        v_parts := v_parts || pg_catalog.jsonb_build_array(
          pg_catalog.jsonb_build_array(v_pick, v_take)
        );
      END LOOP;
      v_allocations := pg_catalog.jsonb_set(
        v_allocations, ARRAY[v_row.trans_no], v_parts, TRUE
      );
    END IF;
  END LOOP;

  FOR v_i IN 1..COALESCE(pg_catalog.array_length(v_expiries, 1), 0) LOOP
    IF v_expiries[v_i] >= p_at THEN
      v_balance := v_balance + v_remaining[v_i];
    END IF;
  END LOOP;
  -- Never reduce the balance already exposed by the legacy ledger. Some
  -- historical refunds have independent expiry and need separate reconciliation.
  RETURN GREATEST(
    v_balance - v_debt,
    v_legacy_balance,
    0
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.producerai_effective_credit_balance(TEXT, TIMESTAMPTZ)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.producerai_effective_credit_balance(TEXT, TIMESTAMPTZ)
  TO service_role;

-- Preserve the deployed music allowance, concurrency and idempotency rules.
CREATE OR REPLACE FUNCTION public.producerai_reserve_music_generation(p_user_uuid text, p_client_request_id text, p_generation_uuid text, p_required_credits integer, p_max_concurrent integer, p_prompt text, p_tags text, p_title text, p_model text, p_instrumental boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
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
    SELECT public.producerai_effective_credit_balance(p_user_uuid) INTO v_balance;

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
      SELECT COALESCE(c.order_no, ''), c.expired_at
      INTO v_order_no, v_expired_at
      FROM public.producerai_credits AS c
      WHERE c.user_uuid = p_user_uuid AND c.credits > 0
        AND c.expired_at >= pg_catalog.now()
      ORDER BY c.expired_at, c.id LIMIT 1;
    END IF;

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
$function$;

-- Keep legacy debits atomic with music reservations and use the same balance.
CREATE OR REPLACE FUNCTION public.producerai_consume_credits(
  p_user_uuid TEXT, p_trans_no TEXT, p_trans_type TEXT, p_credits INTEGER
) RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog
AS $function$
DECLARE v_expired_at TIMESTAMPTZ;
BEGIN
  IF COALESCE(p_user_uuid, '') = '' OR COALESCE(p_trans_no, '') = ''
     OR COALESCE(p_trans_type, '') = '' OR p_credits IS NULL OR p_credits <= 0 THEN
    RAISE EXCEPTION 'invalid_credit_reservation';
  END IF;
  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('music-user:' || p_user_uuid, 0)
  );
  IF EXISTS (SELECT 1 FROM public.producerai_credits WHERE trans_no = p_trans_no) THEN
    RETURN TRUE;
  END IF;
  IF public.producerai_effective_credit_balance(p_user_uuid) < p_credits THEN
    RETURN FALSE;
  END IF;
  SELECT c.expired_at INTO v_expired_at FROM public.producerai_credits AS c
  WHERE c.user_uuid = p_user_uuid AND c.credits > 0 AND c.expired_at >= pg_catalog.now()
  ORDER BY c.expired_at, c.id LIMIT 1;
  INSERT INTO public.producerai_credits
    (trans_no, created_at, user_uuid, trans_type, credits, order_no, expired_at)
  VALUES (p_trans_no, pg_catalog.now(), p_user_uuid, p_trans_type, -p_credits,
          '', COALESCE(v_expired_at, pg_catalog.now() + INTERVAL '1 year'));
  RETURN TRUE;
END;
$function$;
REVOKE ALL ON FUNCTION public.producerai_consume_credits(TEXT, TEXT, TEXT, INTEGER)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.producerai_consume_credits(TEXT, TEXT, TEXT, INTEGER)
  TO service_role;
