-- KIE task records for AI Lyrics Generator.
CREATE TABLE IF NOT EXISTS public.producerai_kie_tasks (
  id SERIAL PRIMARY KEY,
  uuid VARCHAR(255) UNIQUE NOT NULL,
  user_uuid VARCHAR(255) NOT NULL,
  tool_type VARCHAR(100) NOT NULL,
  input_params JSONB,
  result JSONB,
  status VARCHAR(50) NOT NULL DEFAULT 'processing',
  task_id VARCHAR(255),
  credits_used INTEGER DEFAULT 0,
  error_message TEXT,
  cost_time INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_producerai_kie_tasks_uuid ON public.producerai_kie_tasks(uuid);
CREATE INDEX IF NOT EXISTS idx_producerai_kie_tasks_user_uuid ON public.producerai_kie_tasks(user_uuid);
CREATE INDEX IF NOT EXISTS idx_producerai_kie_tasks_task_id ON public.producerai_kie_tasks(task_id);
CREATE INDEX IF NOT EXISTS idx_producerai_kie_tasks_status ON public.producerai_kie_tasks(status);
CREATE INDEX IF NOT EXISTS idx_producerai_kie_tasks_tool_type ON public.producerai_kie_tasks(tool_type);
CREATE INDEX IF NOT EXISTS idx_producerai_kie_tasks_created_at ON public.producerai_kie_tasks(created_at DESC);

ALTER TABLE public.producerai_kie_tasks ENABLE ROW LEVEL SECURITY;

-- Server-side API routes use SUPABASE_SERVICE_ROLE_KEY to create, poll, and
-- update KIE task rows. Do not grant anon/authenticated direct table access.
GRANT USAGE ON SCHEMA public TO service_role;
GRANT ALL ON TABLE public.producerai_kie_tasks TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.producerai_kie_tasks_id_seq TO service_role;

NOTIFY pgrst, 'reload schema';
