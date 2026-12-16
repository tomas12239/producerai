// Allowlisted metadata only: never send prompts, media, emails or payment URLs.
const KEYS = new Set(['media','model','mode','aspectRatio','referenceCount','outputCount','template','style','action','entrypoint','provider','productId','checkoutAttemptId','surface','errorCode','httpStatus','durationMs','retryNo','operationId','taskId','eventId','outcome','fileSize','fileType','stage']);
export function safePostHogProperties(input: Record<string, unknown>) {
  const result: Record<string, string | number | boolean> = {};
  for (const [rawKey, value] of Object.entries(input)) {
    const key = rawKey.replace(/_([a-z])/g, (_, char: string) => char.toUpperCase());
    if (!KEYS.has(key)) continue;
    if (typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value))) result[key] = value;
    else if (typeof value === 'string' && /^[\w .:/-]{0,160}$/.test(value)) result[key] = value;
  }
  return result;
}
export function analyticsPath(path: string) {
  return path.split(/[?#]/)[0].replace(/(\/pay-success\/)[^/]+/g, '$1[redacted]');
}
export function sanitizePostHogUrls(props: Record<string, any>) {
  for (const key of ['$current_url','$referrer','$initial_current_url','$initial_referrer']) {
    if (typeof props[key] === 'string') {
      try { const u = new URL(props[key]); props[key] = u.origin + analyticsPath(u.pathname); }
      catch { delete props[key]; }
    }
  }
  delete props.$title;
  if (props.$set) sanitizePostHogUrls(props.$set);
  if (props.$set_once) sanitizePostHogUrls(props.$set_once);
}
