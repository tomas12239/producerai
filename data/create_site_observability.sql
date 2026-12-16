BEGIN;
CREATE TABLE IF NOT EXISTS public.producerai_generation_attempt_events (
  event_id uuid PRIMARY KEY,
  attempt_id uuid NOT NULL,
  site text NOT NULL DEFAULT 'producerai.art' CHECK (site = 'producerai.art'),
  source text NOT NULL CHECK (source IN ('client','server')),
  kind text NOT NULL CHECK (kind IN ('image','video','music')),
  stage text NOT NULL,
  user_uuid text,
  task_id text,
  page_path text,
  error_code text,
  http_status integer CHECK (http_status BETWEEN 100 AND 599),
  elapsed_ms integer CHECK (elapsed_ms BETWEEN 0 AND 604800000),
  browser text,
  context jsonb NOT NULL DEFAULT '{}'::jsonb,
  occurred_at timestamptz NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS producerai_attempt_events_attempt_idx ON public.producerai_generation_attempt_events(attempt_id,received_at);
CREATE INDEX IF NOT EXISTS producerai_attempt_events_date_idx ON public.producerai_generation_attempt_events(received_at);
CREATE INDEX IF NOT EXISTS producerai_attempt_events_task_idx ON public.producerai_generation_attempt_events(task_id) WHERE task_id IS NOT NULL;
ALTER TABLE public.producerai_generation_attempt_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.producerai_generation_attempt_events FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.producerai_generation_attempt_events TO service_role;
COMMENT ON TABLE public.producerai_generation_attempt_events IS 'Append-only diagnostic events; no prompts, media URLs or raw error messages. Client claims must be reconciled with owned backend tasks.';
CREATE TABLE IF NOT EXISTS public.producerai_client_script_errors (
 event_id uuid PRIMARY KEY, user_uuid text, kind text NOT NULL, error_name text NOT NULL,
 page_path text, browser_family text, device_type text, source_file text, line integer, column_number integer,
 release_sha text, fingerprint text, context jsonb NOT NULL DEFAULT '{}'::jsonb, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS producerai_script_errors_date_idx ON public.producerai_client_script_errors(created_at);
ALTER TABLE public.producerai_client_script_errors ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.producerai_client_script_errors FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.producerai_client_script_errors TO service_role;
NOTIFY pgrst, 'reload schema';
COMMIT;
