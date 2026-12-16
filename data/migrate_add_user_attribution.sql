-- Add missing first-touch acquisition attribution fields.
-- Existing UTM, country, and device columns are intentionally reused.
-- Safe to run repeatedly.

ALTER TABLE public.producerai_users
  ADD COLUMN IF NOT EXISTS gclid VARCHAR(255),
  ADD COLUMN IF NOT EXISTS first_landing_page TEXT,
  ADD COLUMN IF NOT EXISTS first_landing_path VARCHAR(500),
  ADD COLUMN IF NOT EXISTS first_referrer TEXT,
  ADD COLUMN IF NOT EXISTS first_referrer_domain VARCHAR(255),
  ADD COLUMN IF NOT EXISTS first_seen_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_producerai_users_utm_source
  ON public.producerai_users (utm_source);

CREATE INDEX IF NOT EXISTS idx_producerai_users_utm_campaign
  ON public.producerai_users (utm_campaign);

CREATE INDEX IF NOT EXISTS idx_producerai_users_gclid
  ON public.producerai_users (gclid);

CREATE INDEX IF NOT EXISTS idx_producerai_users_referrer_domain
  ON public.producerai_users (first_referrer_domain);
