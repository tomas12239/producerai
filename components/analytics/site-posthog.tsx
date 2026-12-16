"use client";
import {configureMusicDiagnostics} from '@/lib/music-observability';
import {useEffect} from 'react';
import {usePathname} from 'next/navigation';
import {useSession} from 'next-auth/react';
import {configureSitePostHog} from '@/lib/posthog-analytics';
import {configureRuntimeDiagnostics,recordRuntime} from '@/lib/site-runtime-diagnostics';
export function SitePostHog({enabled}:{enabled:boolean}){
 const {data:session,status}=useSession();const path=usePathname();
 useEffect(()=>{if(status==='loading')return;const user=session?.user?.uuid;configureMusicDiagnostics(user);configureRuntimeDiagnostics(enabled,user);void configureSitePostHog(enabled,user,path||'/');
 
 },[enabled,session?.user?.uuid,status,path]);
 useEffect(()=>{if(!enabled)return;const error=(e:ErrorEvent)=>recordRuntime(e.error,'window_error');const rejection=(e:PromiseRejectionEvent)=>recordRuntime(e.reason,'unhandled_rejection');window.addEventListener('error',error);window.addEventListener('unhandledrejection',rejection);return()=>{window.removeEventListener('error',error);window.removeEventListener('unhandledrejection',rejection);};},[enabled]);return null;
}
