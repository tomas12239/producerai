export const STAGES = new Set([
  'form_started', 'file_selected', 'upload_request_1_started', 'upload_request_2_started', 'upload_response',
  'form_checked', 'upload_file_checked', 'upload_selection_recovered',
  'upload_request_1_failed', 'upload_request_2_failed', 'upload_request_1_succeeded', 'upload_request_2_succeeded',
  'entry_shown','entry_hidden','entry_clicked','visibility_failed','upload_failed',
  'clicked', 'validation_rejected', 'upload_started', 'upload_completed',
  'submit_started', 'submit_response', 'task_received', 'poll_error',
  'backend_completed', 'backend_failed', 'client_failed', 'display_succeeded',
  'display_failed', 'business_rejected', 'batch_delegated',
]);
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export function errorCode(value: unknown): string {
  if (value instanceof Error) {
    if (value.name === 'AbortError' || value.name === 'TimeoutError') return 'request_timeout_or_aborted';
    if (/failed to fetch|networkerror|network request failed|load failed/i.test(value.message)) return 'network_request_failed';
  }
  const text = value instanceof Error ? value.message : value;
  return typeof text === 'string' && /^[a-z][a-z0-9_]{1,79}$/.test(text) ? text : 'unexpected_client_error';
}
export function isBusinessRejection(code: string) {
  return /insufficient_credits|authentication_required|video_requires_payment|prompt_.*(?:nsfw|adult)|content_.*(?:blocked|rejected)|moderation_.*block/.test(code);
}
export function sanitizeEvent(value: any, now = Date.now()) {
  if (!value || !UUID.test(value.event_id) || !UUID.test(value.attempt_id) ||
      !['image','video','music'].includes(value.kind) || !STAGES.has(value.stage)) return null;
  const occurred = Date.parse(value.occurred_at);
  return {
    context: sanitizeContext(value.context),
    event_id: value.event_id, attempt_id: value.attempt_id, kind: value.kind, stage: value.stage,
    task_id: typeof value.task_id === 'string' && UUID.test(value.task_id) ? value.task_id : null,
    page_path: typeof value.page_path === 'string' && /^\/[\w/.-]*$/.test(value.page_path) ? value.page_path.slice(0,300) : null,
    error_code: value.error_code ? errorCode(value.error_code) : null,
    http_status: Number.isInteger(value.http_status) && value.http_status >= 100 && value.http_status <= 599 ? value.http_status : null,
    elapsed_ms: Number.isInteger(value.elapsed_ms) && value.elapsed_ms >= 0 && value.elapsed_ms <= 604800000 ? value.elapsed_ms : null,
    occurred_at: Number.isFinite(occurred) && occurred <= now + 300000 && occurred >= now - 86400000 ? new Date(occurred).toISOString() : new Date(now).toISOString(),
  };
}

export function sanitizeContext(value: any) {
 const v=value&&typeof value==='object'?value:{},out:Record<string,unknown>={};
 if(['text_to_music','lyrics_to_music','music_extension','text_to_image','image_to_image','text_to_video','image_to_video','image_face_swap','video_face_swap'].includes(v.feature))out.feature=v.feature;
 for(const k of ['model','mime','phase','storage_error','request_id','client_phase','exception_name'])if(typeof v[k]==='string'&&/^[a-zA-Z0-9_./ -]{1,100}$/.test(v[k]))out[k]=v[k];
 for(const k of ['file_bytes','file_index','file_count','prompt_length','submitted_prompt_length','prompt_limit','retry_no','storage_attempts','file_snapshot','browser_online'])if(Number.isInteger(v[k])&&v[k]>=0&&v[k]<=100000000)out[k]=v[k];
 for(const k of ['phase_trace','storage_trace'])if(typeof v[k]==='string'&&/^[a-z0-9_/ -]{1,800}$/.test(v[k]))out[k]=v[k];
 if(typeof v.posthog_session_id==='string'&&UUID.test(v.posthog_session_id))out.posthog_session_id=v.posthog_session_id;
 return out;
}
