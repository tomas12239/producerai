CREATE TABLE IF NOT EXISTS public.producerai_music_generation_diagnostics (
  id BIGSERIAL PRIMARY KEY,
  event_type TEXT NOT NULL,
  request_id TEXT,
  user_uuid TEXT,
  provider TEXT,
  provider_code TEXT,
  http_status INTEGER,
  error_key TEXT,
  error_type TEXT,
  error_message TEXT,
  error_cause TEXT,
  task_id TEXT,
  generation_id TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.producerai_music_generation_diagnostics ENABLE ROW LEVEL SECURITY;

GRANT INSERT, SELECT ON public.producerai_music_generation_diagnostics TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.producerai_music_generation_diagnostics_id_seq TO service_role;

CREATE INDEX IF NOT EXISTS idx_producerai_music_generation_diagnostics_created_at
  ON public.producerai_music_generation_diagnostics (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_producerai_music_generation_diagnostics_event_type_created_at
  ON public.producerai_music_generation_diagnostics (event_type, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_producerai_music_generation_diagnostics_user_uuid_created_at
  ON public.producerai_music_generation_diagnostics (user_uuid, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_producerai_music_generation_diagnostics_error_key_created_at
  ON public.producerai_music_generation_diagnostics (error_key, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_producerai_music_generation_diagnostics_provider_code_created_at
  ON public.producerai_music_generation_diagnostics (provider_code, created_at DESC);
