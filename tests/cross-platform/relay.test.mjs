import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);const{transform}=require('../../apps/pc/node_modules/esbuild');
test('同屏三端复用顶层事件连接，初始化不读取全量业务数据',async()=>{
 const keys=['window','document','location','fetch','EventSource','setTimeout'];const saved=Object.fromEntries(keys.map(k=>[k,globalThis[k]]));
 try{for(const app of ['app','pc','admin']){
  const listeners={};const messages=[];const timers=[];const top={postMessage:(...args)=>messages.push(args)};
  const window={top,parent:top,addEventListener:(name,callback)=>{const previous=listeners[name];listeners[name]=event=>{previous?.(event);callback(event)}},dispatchEvent:()=>{}};
  globalThis.window=window;globalThis.document={activeElement:null};globalThis.location={protocol:'http:',reload:()=>{}};globalThis.setTimeout=fn=>{timers.push(fn);return timers.length};
  window.history={pushState:()=>{},replaceState:()=>{}};
  window.location={href:`http://127.0.0.1:${{app:5181,pc:5182,admin:5183}[app]}/#/home`};
  globalThis.EventSource=class{constructor(){throw Error('嵌入页面不应建立独立 SSE 连接')}};
  globalThis.fetch=async url=>{assert.equal(url,'http://127.0.0.1:5180/api/context');return{ok:true,json:async()=>({context:{tenant:'personal',role:'auto',offset:0},epoch:0})}};
  const source=readFileSync(new URL(`../../apps/${app}/src/unified/shared.ts`,import.meta.url),'utf8');const{code}=await transform(source,{loader:'ts',format:'esm'});const adapter=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));await adapter.initializeShared();
  assert.equal(messages.length,2);assert.equal(messages[0][0].type,'sanvist:location');assert.equal(messages[1][0].type,'sanvist:subscribe');
  window.location.href=window.location.href.replace('/home','/detail?id=42');listeners.hashchange();assert.equal(messages.at(-1)[0].url,window.location.href);
  window.location.href=window.location.href.replace('id=42','id=43');window.history.pushState();assert.equal(messages.at(-1)[0].url,window.location.href);
  window.history.replaceState();assert.equal(messages.at(-1)[0].url,window.location.href);
  const count=messages.length;listeners.message({source:top,origin:'https://untrusted.invalid',data:{type:'sanvist:location-request'}});assert.equal(messages.length,count);
  listeners.message({source:top,origin:'http://127.0.0.1:5180',data:{type:'sanvist:location-request'}});assert.equal(messages.at(-1)[0].url,window.location.href);
  const payload={source:'other',context:{tenant:'personal',role:'auto',offset:0},epoch:0};
  listeners.message({source:top,origin:'https://untrusted.invalid',data:{type:'sanvist:event',payload}});assert.equal(timers.length,0);
  listeners.message({source:top,origin:'http://127.0.0.1:5180',data:{type:'sanvist:event',payload:{...payload,source:'initial'}}});assert.equal(timers.length,0);
  listeners.message({source:top,origin:'http://127.0.0.1:5180',data:{type:'sanvist:event',payload}});assert.equal(timers.length,1);
  if(app==='pc'){
   const redirects=[];const dispatched=[];globalThis.location.hash='#/devices';globalThis.location.replace=hash=>{redirects.push(hash);globalThis.location.hash=hash};window.dispatchEvent=event=>dispatched.push(event.type);
   globalThis.document.activeElement={matches:()=>true};
   const cooling={...payload,cancellation:{user:'demo-user',revision:1,status:'COOLING'}};
   const notify=value=>listeners.message({source:top,origin:'http://127.0.0.1:5180',data:{type:'sanvist:event',payload:value}});
   notify({...cooling,cancellation:{...cooling.cancellation,user:'someone-else'}});assert.equal(redirects.length,0);
   notify(cooling);assert.deepEqual(redirects,['#/login?cancellation=1']);assert.deepEqual(dispatched,['sanvist:cancellation']);
   notify(cooling);assert.equal(dispatched.length,1);
   notify({...cooling,cancellation:{...cooling.cancellation,revision:2,status:'REVOKED'}});
   notify({...cooling,cancellation:{...cooling.cancellation,revision:3}});assert.equal(dispatched.length,2);
   const before=redirects.length;globalThis.location.hash='#/cancellation-email';notify({...cooling,cancellation:{...cooling.cancellation,revision:4}});assert.equal(redirects.length,before);
   globalThis.location.hash='#/cancellation-download?token=test';notify({...cooling,cancellation:{...cooling.cancellation,revision:5}});assert.equal(redirects.length,before);
  }
 }}finally{for(const[k,v]of Object.entries(saved)){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}}
});
