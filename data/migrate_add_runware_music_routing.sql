BEGIN;

ALTER TABLE public.producerai_image_generations
  ADD COLUMN IF NOT EXISTS requested_provider VARCHAR(50),
  ADD COLUMN IF NOT EXISTS requested_model VARCHAR(160),
  ADD COLUMN IF NOT EXISTS requested_api_family VARCHAR(80),
  ADD COLUMN IF NOT EXISTS actual_provider VARCHAR(50),
  ADD COLUMN IF NOT EXISTS actual_model VARCHAR(160),
  ADD COLUMN IF NOT EXISTS actual_api_family VARCHAR(80),
  ADD COLUMN IF NOT EXISTS active_external_task_id VARCHAR(255),
  ADD COLUMN IF NOT EXISTS runware_task_uuid VARCHAR(255),
  ADD COLUMN IF NOT EXISTS route_stage INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS stage_attempt INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS fallback_status VARCHAR(40) NOT NULL DEFAULT 'not_used',
  ADD COLUMN IF NOT EXISTS fallback_reason TEXT,
  ADD COLUMN IF NOT EXISTS provider_attempt_history JSONB NOT NULL DEFAULT '[]'::JSONB,
  ADD COLUMN IF NOT EXISTS provider_request_payload JSONB NOT NULL DEFAULT '{}'::JSONB,
  ADD COLUMN IF NOT EXISTS provider_cost_usd NUMERIC(12, 6),
  ADD COLUMN IF NOT EXISTS provider_error_code VARCHAR(100);

-- Existing music records were submitted directly to KIE. Keep provider='suno'
-- because it is the historical music-record discriminator used by current RPCs.
UPDATE public.producerai_image_generations
SET requested_provider = COALESCE(requested_provider, 'kie'),
    requested_model = COALESCE(requested_model, model),
    requested_api_family = COALESCE(requested_api_family, 'kie-suno'),
    actual_provider = COALESCE(actual_provider, 'kie'),
    actual_model = COALESCE(actual_model, model),
    actual_api_family = COALESCE(actual_api_family, 'kie-suno'),
    active_external_task_id = COALESCE(active_external_task_id, NULLIF(kie_task_id, ''))
WHERE provider = 'suno';

CREATE UNIQUE INDEX IF NOT EXISTS producerai_music_runware_task_unique_idx
  ON public.producerai_image_generations (runware_task_uuid)
  WHERE provider = 'suno' AND runware_task_uuid IS NOT NULL AND runware_task_uuid <> '';

CREATE INDEX IF NOT EXISTS producerai_music_active_provider_idx
  ON public.producerai_image_generations (actual_provider, status, updated_at DESC)
  WHERE provider = 'suno';

ALTER TABLE public.producerai_image_generations
  DROP CONSTRAINT IF EXISTS producerai_music_route_stage_check;
ALTER TABLE public.producerai_image_generations
  ADD CONSTRAINT producerai_music_route_stage_check CHECK (route_stage >= 0);
ALTER TABLE public.producerai_image_generations
  DROP CONSTRAINT IF EXISTS producerai_music_stage_attempt_check;
ALTER TABLE public.producerai_image_generations
  ADD CONSTRAINT producerai_music_stage_attempt_check CHECK (stage_attempt >= 1);

COMMIT;
