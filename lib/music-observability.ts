"use client";
import {captureSiteDiagnostic} from './posthog-analytics';
import {sanitizeEvent,UUID} from './generation-observability/schema';
let queue:any[]=[],timer:ReturnType<typeof setTimeout>|undefined,busy=false;
let identity:string|undefined;
export function configureMusicDiagnostics(user?:string){if(identity!==user){queue=[];media.clear();}identity=user;}
const media=new Map<string,{attempt:string;task:string}>();
export function recordMusicEvent(attempt:string|null,stage:string,fields:Record<string,unknown>={}){
 try{if(!attempt||!UUID.test(attempt))return;const event=sanitizeEvent({event_id:crypto.randomUUID(),attempt_id:attempt,kind:'music',stage,page_path:location.pathname,occurred_at:new Date().toISOString(),...fields});if(!event)return;queue.push(event);queue=queue.slice(-100);captureSiteDiagnostic('producer_generation_'+stage,{...event,...event.context,$insert_id:event.event_id,telemetry_source:'browser'});if(!timer)timer=setTimeout(flush,1000);}catch{}
}
async function flush(){timer=undefined;if(busy||!queue.length)return;busy=true;const batch=queue.splice(0,20);try{await fetch('/api/generation-events',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({events:batch}),keepalive:true,signal:AbortSignal.timeout(5000)});}catch{}finally{busy=false;if(queue.length)timer=setTimeout(flush,1500);}}
export function bindMusicMedia(url:string,task:string){try{if(!url||!UUID.test(task))return;media.set(url,{task,attempt:task});if(media.size>200)media.delete(media.keys().next().value!);}catch{}}
export function recordMusicPlayback(url:string,success:boolean){try{const m=media.get(url);if(m)recordMusicEvent(m.attempt,success?'display_succeeded':'display_failed',{task_id:m.task,error_code:success?undefined:'audio_load_failed'});}catch{}}

export function recordTaskPlayback(task:string,success:boolean){recordMusicEvent(task,success?'display_succeeded':'display_failed',{task_id:task,error_code:success?undefined:'audio_load_failed'});}
