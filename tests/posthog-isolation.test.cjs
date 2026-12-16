const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const ts=require('typescript');
const {webcrypto}=require('node:crypto');
function harness({failInit=false,failCapture=false,hostname='producerai.art',fetchImpl}={}) {
 const events=[], calls=[], cache=new Map(); let config;
 const sdk={init(token,c){if(failInit)throw Error('offline');config=c;calls.push('init')},capture(name,props){if(failCapture)throw Error('storage denied');events.push({name,props})},identify(id){calls.push(['identify',id])},reset(){calls.push('reset')},opt_in_capturing(){},opt_out_capturing(){calls.push('out')},stopSessionRecording(){calls.push('stop')},getFeatureFlag(){return true},captureException(){}};
 const ctx=vm.createContext({window:{},location:{hostname,origin:'https://'+hostname},process:{env:{}},crypto:webcrypto,TextEncoder,URL,FormData,File,Response,AbortController,DOMException,Error,TypeError,Date,console:{warn(){}},setTimeout,clearTimeout,fetch:fetchImpl});
 function load(file){file=path.resolve(file);if(cache.has(file))return cache.get(file).exports;const m={exports:{}};cache.set(file,m);const src=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const fn=vm.runInContext('(function(require,module,exports){'+src+'\n})',ctx);fn(id=>id==='posthog-js'?{default:sdk}:id.startsWith('.')?load(path.resolve(path.dirname(file),id)+'.ts'):require(id),m,m.exports);return m.exports;}
 return {load,events,calls,get config(){return config}};
}
test('no consent and non-production hosts never initialize or capture',async()=>{
 for(const hostname of ['producerai.art','localhost']){const h=harness({hostname}),m=h.load('lib/posthog-analytics.ts');await m.configureSitePostHog(hostname==='localhost');m.captureSiteEvent('test');assert.equal(h.calls.length,0);assert.equal(h.events.length,0)}
});
test('pageviews dedupe, privacy strips sensitive values, identity hashes and logout resets',async()=>{
 const h=harness(),m=h.load('lib/posthog-analytics.ts');await m.configureSitePostHog(true,'private-user','/pricing?email=secret');await m.configureSitePostHog(true,'private-user','/pricing?email=secret');
 assert.equal(h.events.filter(e=>e.name==='$pageview').length,1);
 assert.equal(h.events.filter(e=>e.name==='pricing_viewed').length,1);
 assert.match(h.calls.find(Array.isArray)[1],/^[a-f0-9]{64}$/);
 m.captureSiteEvent('GenerationStarted',{model:'veo3',prompt:'secret',email:'secret',error:'secret',reference_count:2});
 const p=h.events.at(-1).props;assert.equal(p.model,'veo3');assert.equal(p.referenceCount,2);assert.equal(p.prompt,undefined);assert.equal(p.email,undefined);assert.equal(p.error,undefined);
 const event={properties:{$current_url:'https://producerai.art/pay-success/private?token=abc',$title:'secret'}};h.config.before_send(event);assert.equal(event.properties.$current_url,'https://producerai.art/pay-success/[redacted]');assert.equal(event.properties.$title,undefined);
 assert.equal(h.config.session_recording.maskAllInputs,true);assert.equal(h.config.session_recording.maskNetworkRequestFn({}),null);assert.equal(h.config.session_recording.maskAttributeFn('href','secret'),'');
 await m.configureSitePostHog(true,undefined,'/');assert.ok(h.calls.includes('reset'));
 await m.configureSitePostHog(false);const count=h.events.length;m.captureSiteEvent('test');assert.equal(h.events.length,count);assert.equal(h.config.before_send({properties:{}}),null);assert.ok(h.calls.includes('stop'));
});
test('SDK init and capture failures never escape into the application',async()=>{
 for(const opts of [{failInit:true},{failCapture:true}]){const h=harness(opts),m=h.load('lib/posthog-analytics.ts');await assert.doesNotReject(m.configureSitePostHog(true));assert.doesNotThrow(()=>m.captureSiteEvent('test'));assert.doesNotThrow(()=>m.captureSiteException(new Error('private'),'error'));}
});
