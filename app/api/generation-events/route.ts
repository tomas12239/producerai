import { diagnosticBrowser } from '@/lib/generation-observability/device';
import { getUserUuid } from '@/services/user';
import { sanitizeEvent } from '@/lib/generation-observability/schema';
import { writeEvents } from '@/lib/generation-observability/server';
export const runtime = 'nodejs';
const windows = new Map<string, { until: number; count: number }>();
export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin || origin !== new URL(request.url).origin) return new Response(null, {status:403});
  if (!request.headers.get('content-type')?.startsWith('application/json')) return new Response(null,{status:415});
  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  const now = Date.now();
  if (windows.size > 5000) for (const [key, v] of windows) if (v.until < now) windows.delete(key);
  if (windows.size > 5000 && !windows.has(ip)) return new Response(null,{status:429});
  const bucket = windows.get(ip);
  if (bucket && bucket.until > now && bucket.count >= 120) return new Response(null,{status:429});
  windows.set(ip, bucket && bucket.until > now ? {...bucket,count:bucket.count+1} : {until:now+60000,count:1});
  try {
    if (Number(request.headers.get('content-length')) > 24000) return new Response(null,{status:413});
    const reader = request.body?.getReader();
    if (!reader) return new Response(null,{status:400});
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 24000) { await reader.cancel(); return new Response(null,{status:413}); }
      chunks.push(value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk,offset); offset += chunk.byteLength; }
    let input;
    try { input = JSON.parse(new TextDecoder().decode(bytes)); }
    catch { return new Response(null,{status:400}); }
    if (!input || !Array.isArray(input.events) || !input.events.length || input.events.length > 20) return new Response(null,{status:400});
    const events = input.events.map((event: unknown) => sanitizeEvent(event,now));
    if (events.some((event: unknown) => !event)) return new Response(null,{status:400});
    const user = await getUserUuid();
    const ua = request.headers.get('user-agent') || '';
    const browser = diagnosticBrowser(ua);
    await writeEvents(events.map((event: object) => ({...event,site:'producerai.art',source:'client',user_uuid:user || null,browser})));
    return new Response(null,{status:204,headers:{'Cache-Control':'no-store'}});
  } catch { return new Response(null,{status:503,headers:{'Cache-Control':'no-store'}}); }
}
