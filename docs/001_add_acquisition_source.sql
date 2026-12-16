-- Add normalized Google/Bing acquisition source attribution.
-- Safe to run repeatedly.

ALTER TABLE public.producerai_users
ADD COLUMN IF NOT EXISTS acquisition_source VARCHAR(50);

ALTER TABLE public.producerai_orders
ADD COLUMN IF NOT EXISTS acquisition_source VARCHAR(50);

CREATE INDEX IF NOT EXISTS idx_producerai_users_acquisition_source
ON public.producerai_users (acquisition_source);

CREATE INDEX IF NOT EXISTS idx_producerai_orders_acquisition_source
ON public.producerai_orders (acquisition_source);

DO $$
DECLARE
  users_has_utm boolean;
  users_has_gclid boolean;
  users_has_referrer_domain boolean;
  orders_has_utm boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'producerai_users' AND column_name = 'utm_source'
  ) INTO users_has_utm;

  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'producerai_users' AND column_name = 'gclid'
  ) INTO users_has_gclid;

  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'producerai_users' AND column_name = 'first_referrer_domain'
  ) INTO users_has_referrer_domain;

  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'producerai_orders' AND column_name = 'utm_source'
  ) INTO orders_has_utm;

  IF users_has_utm AND users_has_gclid AND users_has_referrer_domain THEN
    EXECUTE $sql$
      UPDATE public.producerai_users
      SET acquisition_source = CASE
        WHEN gclid IS NOT NULL AND gclid <> '' THEN 'google'
        WHEN lower(regexp_replace(coalesce(utm_source, ''), '[^a-z0-9]+', '', 'g')) LIKE '%google%' THEN 'google'
        WHEN lower(regexp_replace(coalesce(utm_source, ''), '[^a-z0-9]+', '', 'g')) LIKE '%adwords%' THEN 'google'
        WHEN lower(regexp_replace(coalesce(utm_source, ''), '[^a-z0-9]+', '', 'g')) LIKE '%bing%' THEN 'bing'
        WHEN lower(regexp_replace(coalesce(utm_source, ''), '[^a-z0-9]+', '', 'g')) LIKE '%microsoft%' THEN 'bing'
        WHEN lower(regexp_replace(coalesce(utm_source, ''), '[^a-z0-9]+', '', 'g')) LIKE '%msads%' THEN 'bing'
        WHEN lower(coalesce(first_referrer_domain, '')) = 'google.com'
          OR lower(coalesce(first_referrer_domain, '')) ~ '(^|[.])google[.][a-z.]+$' THEN 'google'
        WHEN lower(coalesce(first_referrer_domain, '')) = 'bing.com'
          OR lower(coalesce(first_referrer_domain, '')) LIKE '%.bing.com' THEN 'bing'
        WHEN coalesce(first_referrer_domain, '') <> '' THEN 'referral'
        WHEN coalesce(utm_source, '') <> '' THEN 'utm'
        ELSE acquisition_source
      END
      WHERE acquisition_source IS NULL
    $sql$;
  ELSIF users_has_utm THEN
    EXECUTE $sql$
      UPDATE public.producerai_users
      SET acquisition_source = CASE
        WHEN lower(regexp_replace(coalesce(utm_source, ''), '[^a-z0-9]+', '', 'g')) LIKE '%google%' THEN 'google'
        WHEN lower(regexp_replace(coalesce(utm_source, ''), '[^a-z0-9]+', '', 'g')) LIKE '%adwords%' THEN 'google'
        WHEN lower(regexp_replace(coalesce(utm_source, ''), '[^a-z0-9]+', '', 'g')) LIKE '%bing%' THEN 'bing'
        WHEN lower(regexp_replace(coalesce(utm_source, ''), '[^a-z0-9]+', '', 'g')) LIKE '%microsoft%' THEN 'bing'
        WHEN lower(regexp_replace(coalesce(utm_source, ''), '[^a-z0-9]+', '', 'g')) LIKE '%msads%' THEN 'bing'
        WHEN coalesce(utm_source, '') <> '' THEN 'utm'
        ELSE acquisition_source
      END
      WHERE acquisition_source IS NULL
    $sql$;
  END IF;

  IF orders_has_utm THEN
    EXECUTE $sql$
      UPDATE public.producerai_orders AS orders
      SET acquisition_source = CASE
        WHEN lower(regexp_replace(coalesce(orders.utm_source, ''), '[^a-z0-9]+', '', 'g')) LIKE '%google%' THEN 'google'
        WHEN lower(regexp_replace(coalesce(orders.utm_source, ''), '[^a-z0-9]+', '', 'g')) LIKE '%adwords%' THEN 'google'
        WHEN lower(regexp_replace(coalesce(orders.utm_source, ''), '[^a-z0-9]+', '', 'g')) LIKE '%bing%' THEN 'bing'
        WHEN lower(regexp_replace(coalesce(orders.utm_source, ''), '[^a-z0-9]+', '', 'g')) LIKE '%microsoft%' THEN 'bing'
        WHEN lower(regexp_replace(coalesce(orders.utm_source, ''), '[^a-z0-9]+', '', 'g')) LIKE '%msads%' THEN 'bing'
        WHEN coalesce(orders.utm_source, '') <> '' THEN 'utm'
        ELSE users.acquisition_source
      END
      FROM public.producerai_users AS users
      WHERE orders.acquisition_source IS NULL
        AND orders.user_uuid = users.uuid
        AND (
          coalesce(orders.utm_source, '') <> ''
          OR users.acquisition_source IS NOT NULL
        )
    $sql$;
  ELSE
    EXECUTE $sql$
      UPDATE public.producerai_orders AS orders
      SET acquisition_source = users.acquisition_source
      FROM public.producerai_users AS users
      WHERE orders.acquisition_source IS NULL
        AND orders.user_uuid = users.uuid
        AND users.acquisition_source IS NOT NULL
    $sql$;
  END IF;
END $$;
