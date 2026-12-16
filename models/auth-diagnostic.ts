import { getIsoTimestr } from "@/lib/time";
import { getSupabaseClient, getTableName } from "@/models/db";

export type AuthDiagnosticEventType =
  | "auth_callback_error"
  | "auth_logger_error"
  | "save_user_failed"
  | "duplicate_recovered"
  | "metadata_failed"
  | "auth_error_page_view"
  | "session_missing_uuid";

export interface AuthDiagnosticInput {
  event_type: AuthDiagnosticEventType;
  provider?: string;
  error_type?: string;
  error_code?: string;
  error_message?: string;
  error_cause?: string;
  email_hash?: string;
  user_uuid?: string;
  request_path?: string;
  referer?: string;
  user_agent?: string;
  country?: string;
  metadata?: Record<string, unknown>;
}

const MAX_TEXT_LENGTH = 500;
const MAX_JSON_LENGTH = 2000;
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

export function normalizeAuthError(error: unknown) {
  const anyError = error as any;
  const cause = anyError?.cause?.err || anyError?.cause || anyError;

  return {
    error_type: truncate(anyError?.type || anyError?.name || cause?.name),
    error_code: truncate(anyError?.code || cause?.code),
    error_message: truncate(anyError?.message || cause?.message || error),
    error_cause: truncate(cause?.stack || cause?.message || cause, 1000),
  };
}

export async function recordAuthDiagnostic(input: AuthDiagnosticInput) {
  if (diagnosticsDisabled) {
    return;
  }

  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from(getTableName("auth_diagnostics")).insert({
      event_type: input.event_type,
      provider: truncate(input.provider, 80),
      error_type: truncate(input.error_type, 120),
      error_code: truncate(input.error_code, 80),
      error_message: truncate(input.error_message),
      error_cause: truncate(input.error_cause, 1000),
      email_hash: truncate(input.email_hash, 128),
      user_uuid: truncate(input.user_uuid, 128),
      request_path: truncate(input.request_path, 500),
      referer: truncate(input.referer, 500),
      user_agent: truncate(input.user_agent, 500),
      country: truncate(input.country, 20),
      metadata: safeJson(input.metadata),
      created_at: getIsoTimestr(),
    });

    if (error) {
      if (error.code === "PGRST205" || error.code === "42P01") {
        diagnosticsDisabled = true;
      }
      console.error("[AUTH_DIAG_WRITE_FAILED]", error);
    }
  } catch (error) {
    if ((error as any)?.code === "PGRST205" || (error as any)?.code === "42P01") {
      diagnosticsDisabled = true;
    }
    console.error("[AUTH_DIAG_WRITE_FAILED]", error);
  }
}
