import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);const {transform}=require('../../apps/pc/node_modules/esbuild');
test('APP 与 PC 独立下载页收到打包通知时不刷新、不丢失验证状态',async()=>{
 const keys=['window','location','document','fetch','setTimeout','EventSource'];const saved=Object.fromEntries(keys.map(key=>[key,globalThis[key]]));
 try{for(const [app,path] of [['app','cancellation-data'],['pc','cancellation-download']]){
  const listeners={},timers=[];const top={postMessage(){}};const location={protocol:'http:',hash:`#/${path}?token=example`,href:`http://127.0.0.1:5181/#/${path}?token=example`,reload(){throw Error('独立下载页不应刷新');}};
  globalThis.location=location;globalThis.window={top,location,history:{pushState(){},replaceState(){}},addEventListener:(key,fn)=>{const previous=listeners[key];listeners[key]=event=>{previous?.(event);fn(event);};},dispatchEvent(){}};globalThis.document={activeElement:null};globalThis.setTimeout=fn=>{timers.push(fn);};
  globalThis.EventSource=class {constructor(){globalThis.claimEvents=this;} close(){}};
  globalThis.fetch=async()=>({ok:true,json:async()=>({context:{tenant:'personal',role:'auto',user:'demo-user',offset:0},epoch:0})});
  const source=readFileSync(new URL(`../../apps/${app}/src/unified/shared.ts`,import.meta.url),'utf8');const {code}=await transform(source,{loader:'ts',format:'esm'});const adapter=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64')+'#claim-page');await adapter.initializeShared();
  globalThis.claimEvents.onmessage({data:JSON.stringify({source:'system',context:{tenant:'personal',role:'auto',user:'demo-user',offset:0},epoch:0,cancellation:{user:'demo-user',status:'CANCELLED',revision:3}})});assert.equal(timers.length,0);
 }}finally{for(const [key,value] of Object.entries(saved)){if(value===undefined)delete globalThis[key];else globalThis[key]=value;}}
});
