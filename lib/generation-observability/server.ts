import { getTableName } from '@/models/db';
export async function writeDiagnosticRows(table: 'generation_attempt_events' | 'client_script_errors', rows: Record<string, unknown>[]) {
 const key=process.env.SUPABASE_SERVICE_ROLE_KEY, base=process.env.SUPABASE_URL;
 if (!key || !base) throw Error('diagnostics_not_configured');
 const response=await fetch(`${base}/rest/v1/${getTableName(table)}?on_conflict=event_id`, {
  method:'POST', headers:{apikey:key,Authorization:`Bearer ${key}`,'Content-Type':'application/json',Prefer:'resolution=ignore-duplicates,return=minimal'},
  body:JSON.stringify(rows),signal:AbortSignal.timeout(2000)
 });
 if(!response.ok)throw Error('diagnostics_write_failed');
}
export const writeEvents=(rows: Record<string,unknown>[])=>writeDiagnosticRows('generation_attempt_events',rows);
