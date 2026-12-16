import { getIsoTimestr } from "@/lib/time";
import { getSupabaseClient, getTableName } from "@/models/db";

export type MusicGenerationDiagnosticEventType =
  | "provider_request_failed"
  | "provider_http_error"
  | "provider_business_error"
  | "provider_bad_response"
  | "provider_missing_task"
  | "database_write_failed"
  | "refund_failed";

export interface MusicGenerationDiagnosticInput {
  event_type: MusicGenerationDiagnosticEventType;
  request_id?: string;
  user_uuid?: string;
  provider?: string;
  provider_code?: string | number;
  http_status?: number;
  error_key?: string;
  error_type?: string;
  error_message?: string;
  error_cause?: string;
  task_id?: string;
  generation_id?: string;
  metadata?: Record<string, unknown>;
}

const MAX_TEXT_LENGTH = 500;
const MAX_JSON_LENGTH = 3000;
let diagnosticsDisabled = false;

function truncate(value?: unknown, maxLength = MAX_TEXT_LENGTH) {
  if (value === undefined || value === null) {
    return undefined;
  }

  const text = String(value);
  return text.length > maxLength ? text.slice(0, maxLength) : text;
}

function safeJson(value?: Record<string, unknown>) {
  if (!value) {
    return undefined;
  }

  try {
    const json = JSON.stringify(value);
    return json.length > MAX_JSON_LENGTH ? json.slice(0, MAX_JSON_LENGTH) : json;
  } catch {
    return undefined;
  }
}

export function normalizeMusicGenerationError(error: unknown) {
  const anyError = error as any;
  const cause = anyError?.cause?.err || anyError?.cause || anyError;

  return {
    error_type: truncate(anyError?.type || anyError?.name || cause?.name),
    error_message: truncate(anyError?.message || cause?.message || error),
    error_cause: truncate(cause?.stack || cause?.message || cause, 1000),
  };
}

export async function recordMusicGenerationDiagnostic(input: MusicGenerationDiagnosticInput) {
  if (diagnosticsDisabled) {
    return;
  }

  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from(getTableName("music_generation_diagnostics")).insert({
      event_type: input.event_type,
      request_id: truncate(input.request_id, 128),
      user_uuid: truncate(input.user_uuid, 128),
      provider: truncate(input.provider, 80),
      provider_code: truncate(input.provider_code, 80),
      http_status: input.http_status,
      error_key: truncate(input.error_key, 120),
      error_type: truncate(input.error_type, 120),
      error_message: truncate(input.error_message),
      error_cause: truncate(input.error_cause, 1000),
      task_id: truncate(input.task_id, 160),
      generation_id: truncate(input.generation_id, 128),
      metadata: safeJson(input.metadata),
      created_at: getIsoTimestr(),
    });

    if (error) {
      if (error.code === "PGRST205" || error.code === "42P01") {
        diagnosticsDisabled = true;
      }
      console.error("[MUSIC_GENERATION_DIAG_WRITE_FAILED]", error);
    }
  } catch (error) {
    if ((error as any)?.code === "PGRST205" || (error as any)?.code === "42P01") {
      diagnosticsDisabled = true;
    }
    console.error("[MUSIC_GENERATION_DIAG_WRITE_FAILED]", error);
  }
}
