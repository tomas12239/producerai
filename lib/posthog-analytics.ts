'use client';
import type { PostHog } from 'posthog-js';
import { analyticsPath, safePostHogProperties, sanitizePostHogUrls } from './posthog-properties';

// Public write-only project token. This cannot read analytics or administer the project.
const TOKEN = 'phc_pKtPno8APj7caRLGeQ33AeDAd9G5jTqbwNFyhyqdLHge';
let sdk: PostHog | undefined;
let loading: Promise<void> | undefined;
let allowed = false;
let revision = 0;
let currentUser: string | undefined;
let lastPage = '';
let diagnosticPending:Array<{name:string;properties:Record<string,unknown>}>=[];
let pending: Array<{name: string; props: Record<string, unknown>}> = [];

export function captureSiteEvent(name: string, properties: Record<string, unknown> = {}) {
  try {
    if (!allowed) return;
    const event = name.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase();
    if (!/^[a-z][a-z0-9_]{0,100}$/.test(event)) return;
    const props = safePostHogProperties(properties);
    if (!sdk) { pending.push({name: event, props}); pending = pending.slice(-100); return; }
    sdk.capture(event, {...props, site: 'producerai.art', ...(props.eventId ? {$insert_id: props.eventId} : {})});
  } catch { /* Analytics must never block a user action. */ }
}

export async function configureSitePostHog(consent: boolean, userUuid?: string, path = '/') {
  if (typeof window === 'undefined') return;
  const version = ++revision;
  allowed = Boolean(TOKEN) && consent && ['producerai.art','www.producerai.art'].includes(location.hostname)
    && process.env.NEXT_PUBLIC_POSTHOG_DISABLED !== 'true';
  if (!allowed) {
    pending = []; diagnosticPending=[]; lastPage = ''; currentUser = undefined;
    try { sdk?.stopSessionRecording(); sdk?.opt_out_capturing(); sdk?.reset(); } catch {}
    return;
  }
  try {
    if (!sdk) {
      if (!loading) loading = import('posthog-js').then(({default: ph}) => {
        if (!allowed) return;
        ph.init(TOKEN, {
          api_host: 'https://posthog.upscayl.app', ui_host: 'https://posthog.upscayl.app',
          autocapture: {dom_event_allowlist: ['click','submit','change']},
          capture_pageview: false, capture_pageleave: true, capture_exceptions: false,
          disable_surveys: true, advanced_disable_feature_flags: false,
          person_profiles: 'identified_only', persistence: 'localStorage',
          mask_all_text: true, mask_all_element_attributes: true,
          enable_recording_console_log: false,
          session_recording: {
            maskAllInputs: true,
            maskTextSelector: '*',
            maskAttributeFn: (key, value) => ['class', 'id', 'type', 'role'].includes(key) ? value : '',
            blockSelector: 'img,video,audio,canvas,iframe,input[type="file"],[style*="background-image"]',
            recordHeaders: false, recordBody: false, recordCrossOriginIframes: false,
            maskNetworkRequestFn: () => null,
          },
          before_send: event => {
            if (!allowed || !event) return null;
            sanitizePostHogUrls(event.properties);
            event.properties.site = 'producerai.art';
            return event;
          },
        });
        sdk = ph;
      }).finally(() => { loading = undefined; });
      await loading;
    }
    if (!allowed || version !== revision || !sdk) return;
    sdk.opt_in_capturing({captureEventName: false});
    if (currentUser && currentUser !== userUuid) { pending = []; diagnosticPending=[]; sdk.reset(); lastPage = ''; }
    if (userUuid && currentUser !== userUuid) {
      const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(userUuid));
      if (!allowed || version !== revision) return;
      sdk.identify([...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2,'0')).join(''));
      captureSiteEvent('user_identified');
    }
    currentUser = userUuid;
    try { sdk.startSessionRecording(); } catch { /* Recorder failure must not block events. */ }
    const cleanPath = analyticsPath(path);
    if (cleanPath !== lastPage) {
      lastPage = cleanPath;
      sdk.capture('$pageview', {$current_url: location.origin + cleanPath, site: 'producerai.art'});
      if (/(^|\/)pricing\/?$/.test(cleanPath)) captureSiteEvent('pricing_viewed', {surface: 'page'});
    }
    const diagnostics=diagnosticPending;diagnosticPending=[];for(const e of diagnostics)captureSiteDiagnostic(e.name,e.properties);
    const events = pending; pending = [];
    for (const event of events) captureSiteEvent(event.name, event.props);
  } catch { pending = []; /* SDK, storage or network failure is isolated from business logic. */ }
}

export function captureSiteException(error: unknown, kind: string) {
  try {
    // Raw error messages/stacks can contain prompts, signed URLs or account data.
    captureSiteEvent('frontend_exception', {errorCode: error instanceof Error ? error.name : kind, stage: kind});
    if (allowed && sdk) sdk.captureException(new Error(error instanceof Error ? error.name : kind), {site:'producerai.art', stage:kind});
  } catch {}
}

// Flags are supported for future explicit experiments; current business flows do not depend on them.
export function getSiteFeatureFlag(key: string) {
  try { return allowed ? sdk?.getFeatureFlag(key) : undefined; } catch { return undefined; }
}

export function captureSiteDiagnostic(name:string,properties:Record<string,unknown>){
 try{if(!allowed)return;if(!sdk){diagnosticPending.push({name,properties});diagnosticPending=diagnosticPending.slice(-100);return;}if(name!=='$exception'&&!name.startsWith('producer_generation_'))return;
 sdk.capture(name,{...properties,site:'producerai.art',posthog_session_id:sdk.get_session_id()});}catch{}
}
