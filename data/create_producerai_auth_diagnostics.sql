CREATE TABLE IF NOT EXISTS public.producerai_auth_diagnostics (
  id BIGSERIAL PRIMARY KEY,
  event_type TEXT NOT NULL,
  provider TEXT,
  error_type TEXT,
  error_code TEXT,
  error_message TEXT,
  error_cause TEXT,
  email_hash TEXT,
  user_uuid TEXT,
  request_path TEXT,
  referer TEXT,
  user_agent TEXT,
  country TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.producerai_auth_diagnostics ENABLE ROW LEVEL SECURITY;

GRANT INSERT, SELECT ON public.producerai_auth_diagnostics TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.producerai_auth_diagnostics_id_seq TO service_role;

CREATE INDEX IF NOT EXISTS idx_producerai_auth_diagnostics_created_at
  ON public.producerai_auth_diagnostics (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_producerai_auth_diagnostics_event_type_created_at
  ON public.producerai_auth_diagnostics (event_type, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_producerai_auth_diagnostics_provider_created_at
  ON public.producerai_auth_diagnostics (provider, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_producerai_auth_diagnostics_email_hash_created_at
  ON public.producerai_auth_diagnostics (email_hash, created_at DESC);
